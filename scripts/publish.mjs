import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { setTimeout as wait } from 'node:timers/promises';
import assert from 'node:assert/strict';

const item = '/v2/publishers/2d4ed7db-8e2f-4037-8a0b-989680157c16/items/mdblocedlglimbgfngdmoahedmpmhplb';
const edge = 'https://api.addons.microsoftedge.microsoft.com/v1/products/c03155bd-dd1e-4b96-9ce4-96e1d973b15b/submissions';
const google = 'https://chromewebstore.googleapis.com';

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
    assert(!['PENDING_REVIEW','STAGED'].includes(before.submittedItemRevisionStatus?.state),'Existing submission');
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
  assert.equal(store,'edge');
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
      if(data.status==='Succeeded') return;
      assert.equal(data.status,'InProgress','Check Edge operation in Partner Center');
    }
    throw Error('Timed out; check Partner Center before retrying');
  }
  await operation(edge+'/draft/package',zip);
  await operation(edge,JSON.stringify({notes:'Version '+version+'. Test with a public image via toolbar or context menu. No extension account required.'}),'application/json');
  console.log('Edge submission created; approval not confirmed');
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const {version}=JSON.parse(readFileSync('manifest.json'));
  assert.equal(process.env.GITHUB_REF,'refs/tags/v'+version);
  assert.equal(process.env.GITHUB_EVENT_NAME,'push');
  await publish(process.argv[2],readFileSync('dist/amazon-image-search-v'+version+'-store.zip'),version,process.env);
}
