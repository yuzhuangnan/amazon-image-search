import assert from 'node:assert/strict';
import {candidate,poll} from '../scripts/review-queue.mjs';

const repository={full_name:'yuzhuangnan/amazon-image-search'};
const env={CHROME_ENABLED:'true',EDGE_ENABLED:'true',EDGE_QUEUE_TAG:'v3.5.0',GITHUB_REPOSITORY:repository.full_name,
  GITHUB_EVENT_NAME:'schedule',GITHUB_REF:'refs/heads/main',DRY_RUN:'false'};
const run={id:10,head_branch:'v3.5.0',head_sha:'abc',repository,head_repository:repository,
  event:'push',status:'completed',conclusion:'failure',created_at:new Date().toISOString(),
  run_attempt:1,path:'.github/workflows/release.yml'};
const release={tag_name:run.head_branch,draft:false,prerelease:false};
const queued={run_id:10,head_sha:'abc',conclusion:'failure',
  steps:[{name:'WAITING_FOR_PREVIOUS_REVIEW',conclusion:'failure'}]};
const chrome={...queued,name:'chrome',id:1};
const edge={...queued,name:'edge-submit',id:2};
const base=[{name:'release',conclusion:'success'},{name:'edge-upload',conclusion:'success'}];
const jobs=[...base,chrome,edge];
const pick=(changes={},list=jobs,vars=env)=>candidate({...run,...changes},release,list,vars);
assert.equal(pick(),chrome);
const legacy={...run,head_branch:'v3.4.1-queue'};
const legacyRelease={...release,tag_name:'v3.4.1'};
assert.equal(candidate(legacy,legacyRelease,jobs,env),chrome);
assert.equal(candidate(legacy,legacyRelease,[...base,edge],{...env,EDGE_QUEUE_TAG:'v3.4.1'}),edge);
assert.equal(candidate(legacy,release,jobs,env),undefined);
assert.equal(candidate({...run,head_branch:'v3.5.0-queue'},release,jobs,env),undefined);
assert.equal(pick({run_attempt:2}),edge);
assert.equal(pick({},jobs,{...env,CHROME_ENABLED:'false'}),edge);
assert.equal(pick({},[base[0],edge]),undefined);
assert.equal(pick({},[...base,edge],{...env,EDGE_QUEUE_TAG:'v3.4.1'}),undefined);
for (const changes of [{run_attempt:85},{created_at:'2020-01-01'},{status:'queued'},
  {head_branch:'v3.4.1'},{conclusion:'success'},{event:'pull_request'},{head_sha:'changed'}])
  assert.equal(pick(changes),undefined);
for (const changes of [{name:'edge-upload'},{name:'edge'},{steps:[]},{run_id:11},
  {steps:[{name:'WAITING_FOR_PREVIOUS_REVIEW',conclusion:'skipped'}]}])
  assert.equal(pick({},[...base,{...chrome,...changes}]),undefined);

function simulate(vars={},later=run,sha='abc') {
  const posts=[];
  let reads=0;
  poll({...env,...vars},(path,method)=>{
    if (method==='POST') return posts.push(path);
    if (path.startsWith('actions/workflows/')) return {workflow_runs:[reads++?later:run]};
    if (path==='releases/latest') return release;
    if (path.startsWith('commits/')) return {sha};
    if (path.startsWith('actions/runs/')) return {jobs};
    assert.fail(path);
  });
  return posts;
}
assert.deepEqual(simulate(),['actions/jobs/1/rerun']);
assert.deepEqual(simulate({DRY_RUN:'true'}),[]);
assert.deepEqual(simulate({GITHUB_EVENT_NAME:'workflow_dispatch'}),[]);
assert.deepEqual(simulate({}, {...run,id:11}),[]);
assert.throws(()=>simulate({},run,'changed'),/Tag changed/);
console.log('Queue tests passed (no network)');
