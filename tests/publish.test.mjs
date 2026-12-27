import assert from 'node:assert/strict';
import {publish} from '../scripts/publish.mjs';
const env={CHROME_TOKEN:'example',EDGE_API_KEY:'example',EDGE_CLIENT_ID:'example'};
const accepted=()=>new Response(null,{status:202,headers:{location:'operation-1'}});
async function simulate(store, responses, methods, fail=false){
  const log=[];
  const task=publish(store,Buffer.from('test'),'3.4.0',env,async(url,options)=>{
    log.push(options.method || 'GET');
    const response=responses.shift();
    assert(response);
    return response instanceof Response ? response : Response.json(response);
  },async()=>{});
  if(fail) await assert.rejects(task); else await task;
  assert.equal(log.join(' '),methods);
  assert.equal(responses.length,0);
}
await simulate('chrome',[{},{uploadState:'IN_PROGRESS'},{lastAsyncUploadState:'SUCCEEDED'},{state:'PENDING_REVIEW'}],'GET POST GET POST');
await simulate('chrome',[{},{uploadState:'FAILED'}],'GET POST',true);
await simulate('chrome',[{submittedItemRevisionStatus:{state:'PENDING_REVIEW'}}],'GET',true);
await simulate('edge',[accepted(),{status:'InProgress'},{status:'Succeeded'},accepted(),{status:'Succeeded'}],'POST GET GET POST GET');
await simulate('edge',[accepted(),{status:'Failed'}],'POST GET',true);
console.log('Mock store tests passed (no network)');
