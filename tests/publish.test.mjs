import assert from 'node:assert/strict';
import {publish, chromeDecision} from '../scripts/publish.mjs';
const revision=(crxVersion,state='PUBLISHED')=>({state,distributionChannels:[{crxVersion}]});
const live={publishedItemRevisionStatus:revision('3.3.0')};
const pending=(v,state='PENDING_REVIEW')=>({...live,submittedItemRevisionStatus:revision(v,state)});
const env={CHROME_TOKEN:'example',EDGE_API_KEY:'example',EDGE_CLIENT_ID:'example'};
const accepted=()=>new Response(null,{status:202,headers:{location:'operation-1'}});
async function simulate(store, responses, methods, fail=false, outcome){
  const log=[];
  const task=publish(store,Buffer.from('test'),'3.4.0',env,async(url,options)=>{
    log.push(options.method || 'GET');
    if(store==='edge-submit') assert(!url.includes('/draft/package'));
    const response=responses.shift();
    assert(response);
    return response instanceof Response ? response : Response.json(response);
  },async()=>{});
  if(fail) await assert.rejects(task); else assert.equal(await task,outcome);
  assert.equal(log.join(' '),methods);
  assert.equal(responses.length,0);
}
await simulate('chrome',[live,{uploadState:'IN_PROGRESS'},{lastAsyncUploadState:'SUCCEEDED'},{state:'PENDING_REVIEW'}],'GET POST GET POST');
await simulate('chrome',[live,{uploadState:'FAILED'}],'GET POST',true);
await simulate('chrome',[pending('3.3.1')],'GET',false,'waiting');
await simulate('chrome',[pending('3.4.0')],'GET',false,'already-submitted-or-newer');
await simulate('chrome',[{publishedItemRevisionStatus:revision('3.4.0')}],'GET',false,'already-live-or-newer');
for(const state of ['REJECTED','STAGED','CANCELLED','UNKNOWN'])
  await simulate('chrome',[pending('3.3.1',state)],'GET',true);
assert.equal(chromeDecision(pending('3.4.9'),'3.4.10'),'waiting');
await simulate('chrome',[{}],'GET',true);
await simulate('edge-upload',[accepted(),{status:'InProgress'},{status:'Succeeded'}],'POST GET GET',false,'accepted');
await simulate('edge-submit',[accepted(),{status:'Succeeded'}],'POST GET',false,'accepted');
const busy={status:'Failed',errorCode:'InProgressSubmission'};
await simulate('edge-submit',[accepted(),busy],'POST GET',false,'waiting');
await simulate('edge-upload',[accepted(),busy],'POST GET',true);
await simulate('edge-submit',[accepted(),{status:'Failed',errorCode:'NoModulesUpdated'}],'POST GET',true);
console.log('Mock store tests passed (no network)');
