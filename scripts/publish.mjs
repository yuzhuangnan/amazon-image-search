import { appendFileSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { setTimeout as wait } from 'node:timers/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

const item = '/v2/publishers/2d4ed7db-8e2f-4037-8a0b-989680157c16/items/mdblocedlglimbgfngdmoahedmpmhplb';
const edge = 'https://api.addons.microsoftedge.microsoft.com/v1/products/c03155bd-dd1e-4b96-9ce4-96e1d973b15b/submissions';
const google = 'https://chromewebstore.googleapis.com';

function versionNumber(version) {
  assert(/^\d{1,5}(\.\d{1,5}){1,3}$/.test(version),'Cannot verify store version');
  const parts = version.split('.').map(Number);
  assert(parts.every(n => n <= 65535));
  while (parts.length < 4) parts.push(0);
  return parts.reduce((n, part) => n * 65536n + BigInt(part), 0n);
}

export function chromeDecision(status, version) {
  const target = versionNumber(version);
  const live = status.publishedItemRevisionStatus;
  const pending = status.submittedItemRevisionStatus;
  assert.equal(live?.state, 'PUBLISHED', 'Check live Chrome revision');
  const channels = live.distributionChannels;
  assert.equal(channels?.length, 1, 'Check Chrome distribution channels');
  const current = versionNumber(channels[0].crxVersion);
  if (current >= target) return 'already-live-or-newer';
  if (pending) {
    assert.equal(pending.state, 'PENDING_REVIEW', 'Check Chrome submission manually');
    assert.equal(pending.distributionChannels?.length, 1, 'Check pending channels');
    const submitted = versionNumber(pending.distributionChannels[0].crxVersion);
    return submitted >= target ? 'already-submitted-or-newer' : 'waiting';
  }
  assert(!['IN_PROGRESS','UPLOAD_IN_PROGRESS'].includes(status.lastAsyncUploadState),
    'Chrome upload in progress; inspect draft');
  return 'upload';
}

export async function publish(store, zip, version, env, send = fetch, pause = wait) {
  const headers = {};
  async function request(url, body, type='application/zip') {
    const options = {headers:{...headers},redirect:'error',signal:AbortSignal.timeout(60000)};
    if (body) Object.assign(options, {method:'POST',body,headers:{...headers,'Content-Type':type}});
    const response = await send(url,options);
    if (!response.ok) throw Error(store+' returned HTTP '+response.status+'; check dashboard before retry');
    return response;
  }
  if (store === 'chrome') {
    assert(env.CHROME_TOKEN,'Missing Chrome authorization');
    headers.Authorization='Bearer '+env.CHROME_TOKEN;
    const status = async()=> (await request(google+item+':fetchStatus')).json();
    const before = await status();
    const decision = chromeDecision(before, version);
    if (decision !== 'upload') return decision;
    const result = await (await request(google+'/upload'+item+':upload',zip)).json();
    let state = result.uploadState;
    for(let i=0;i<36 && ['IN_PROGRESS','UPLOAD_IN_PROGRESS'].includes(state);i++){
      await pause(5000);
      state=(await status()).lastAsyncUploadState;
    }
    assert.equal(state,'SUCCEEDED','Chrome upload not confirmed');
    if(result.crxVersion) assert.equal(result.crxVersion,version);
    const submission = await (await request(google+item+':publish','{}','application/json')).json();
    assert(['PENDING_REVIEW','PUBLISHED','STAGED'].includes(submission.state),'Check Chrome submission');
    console.log('Chrome:',submission.state);
    return;
  }
  assert(['edge-upload','edge-submit'].includes(store));
  assert(env.EDGE_CLIENT_ID && env.EDGE_API_KEY,'Missing Edge credentials');
  headers.Authorization='ApiKey '+env.EDGE_API_KEY;
  headers['X-ClientID']=env.EDGE_CLIENT_ID;
  async function operation(url, body, type) {
    const response = await request(url,body,type);
    assert.equal(response.status,202);
    const id=response.headers.get('location')?.split('/').pop();
    assert(/^[a-z0-9_-]+$/i.test(id || ''),'Missing operation ID');
    for(let i=0;i<36;i++){
      await pause(5000);
      const check=await request(url+'/operations/'+id);
      const data=await check.json();
      if(data.status==='Succeeded') return 'accepted';
      if(store==='edge-submit' && data.status==='Failed' &&
        data.errorCode==='InProgressSubmission') return 'waiting';
      assert.equal(data.status,'InProgress','Check Edge operation in Partner Center');
    }
    throw Error('Timed out; check Partner Center before retrying');
  }
  if (store==='edge-upload') return operation(edge+'/draft/package',zip);
  return operation(edge,JSON.stringify({notes:'Version '+version+'. Test with a public image via toolbar or context menu. No extension account required.'}),'application/json');
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const {version}=JSON.parse(readFileSync('manifest.json'));
  const legacy = process.env.GITHUB_REF==='refs/tags/v3.4.1-queue';
  if (legacy) assert.equal(version,'3.4.1');
  else assert.equal(process.env.GITHUB_REF,'refs/tags/v'+version);
  assert.equal(process.env.GITHUB_EVENT_NAME,'push');
  const store = process.argv[2];
  if (legacy) assert(['chrome','edge-submit'].includes(store),'Never upload the existing Edge draft');
  const zip = store==='edge-submit' ? null : readFileSync('dist/amazon-image-search-v'+version+'-store.zip');
  if (legacy && zip) assert.equal(createHash('sha256').update(zip).digest('hex'),
    '0857c56101c92ba4cc544b005a9ead4674d713d666f55ff4372d75b5548f7cb7');
  const outcome = await publish(store,zip,version,process.env) || 'accepted';
  console.log(store, outcome);
  if (outcome==='waiting') {
    console.log('::notice::Previous review pending. This version has NOT been submitted.');
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT,'waiting=true\n');
    else process.exitCode = 75;
  }
}
