import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const hour = 3600000;
const repo = 'yuzhuangnan/amazon-image-search';
export function releaseTag(ref) {
  return ref === 'v3.4.1-queue' ? 'v3.4.1' : ref;
}

export function candidate(run, release, jobs, env, now=Date.now()) {
  if (!run || run.event !== 'push' || run.status !== 'completed' ||
      run.conclusion !== 'failure' || releaseTag(run.head_branch) !== release.tag_name ||
      !/^v\d+\.\d+\.\d+$/.test(release.tag_name) ||
      release.draft || release.prerelease || run.repository?.full_name !== repo ||
      run.head_repository?.full_name !== repo || run.path !== '.github/workflows/release.yml') return;
  const age = now-Date.parse(run.created_at);
  if (!(age >= 0 && age < 21*24*hour && run.run_attempt <= 84)) return;
  if (!jobs.some(j=>j.name==='release' && j.conclusion==='success')) return;
  const allowed = {
    chrome: env.CHROME_ENABLED==='true',
    'edge-submit': env.EDGE_ENABLED==='true' && env.EDGE_QUEUE_TAG===release.tag_name &&
      jobs.some(j=>j.name==='edge-upload' && j.conclusion==='success')
  };
  const eligible = jobs.filter(j=>Object.hasOwn(allowed,j.name) && allowed[j.name] &&
    j.conclusion==='failure' && j.run_id===run.id && j.head_sha===run.head_sha &&
    Number.isSafeInteger(j.id) && j.steps?.some(s=>
      s.name==='WAITING_FOR_PREVIOUS_REVIEW' && s.conclusion==='failure'));
  // A rerun locks the entire workflow. Alternate if both stores are waiting.
  return eligible.length ? eligible[(run.run_attempt-1)%eligible.length] : undefined;
}

function api(path, method='GET') {
  const result=execFileSync('gh',['api','--method',method,'repos/'+repo+'/'+path],{encoding:'utf8'});
  return result.trim() ? JSON.parse(result) : {};
}

export function poll(env, request=api) {
  assert.equal(env.GITHUB_REPOSITORY,repo);
  assert.equal(env.GITHUB_REF,'refs/heads/main');
  const runs=()=>request('actions/workflows/release.yml/runs?event=push&per_page=1').workflow_runs;
  const [run]=runs();
  if (!run || run.conclusion!=='failure') return;
  const release=request('releases/latest');
  const {jobs}=request('actions/runs/'+run.id+'/jobs?filter=latest&per_page=100');
  const job=candidate(run,release,jobs,env);
  if (!job) {
    console.log('No eligible retry for',run.head_branch);
    return;
  }
  const commit=request('commits/'+run.head_branch);
  assert.equal(commit.sha,run.head_sha,'Tag changed; inspect manually');
  console.log(release.tag_name,job.name,'review queue candidate',job.id);
  if (env.DRY_RUN!=='false' || env.GITHUB_EVENT_NAME!=='schedule') return;
  const [current]=runs();
  if (current?.id!==run.id || current.run_attempt!==run.run_attempt || current.status!=='completed') return;
  request('actions/jobs/'+job.id+'/rerun','POST');
  console.log('Retry requested; store acceptance not confirmed');
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) poll(process.env);
