import { readFileSync as read, writeFileSync as write, mkdirSync, copyFileSync, utimesSync, chmodSync } from 'node:fs';
import { execFileSync as run } from 'node:child_process';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const {version} = JSON.parse(read('manifest.json'));
assert(/^\d+\.\d+\.\d+$/.test(version));
const notes = read('CHANGELOG.md','utf8').split('## '+version+'\n')[1]?.split('\n## ')[0].trim();
assert(notes?.includes('### English') && notes.includes('### 简体中文'), 'Missing bilingual notes');
const files = [
  'manifest.json', '_locales/en/messages.json', '_locales/zh_CN/messages.json',
  ...['amazon-upload','background','capture','clipboard','error','image-picker','image-utils','marketplaces','options','page-i18n','popup','redirect'].map(x=>x+'.js'),
  ...['clipboard','error','options','popup','redirect'].map(x=>x+'.html'),
  ...['amazon-upload','capture','image-picker','options','page','popup'].map(x=>x+'.css'),
  ...[16,32,48,128].map(n=>'icons/icon-'+n+'.png'), 'icons/icon.svg'
].sort();
const prefix = 'amazon-image-search-v'+version+'-';
const stable = prefix+'stable.zip', store = prefix+'store.zip';
mkdirSync('dist');
for (const path of files) {
  if (path.endsWith('.js')) run(process.execPath,['--check',path]);
  if (path.endsWith('.json')) JSON.parse(read(path));
  if (path.endsWith('.html')) {
    for(const [,src] of read(path,'utf8').matchAll(/(?:src|href)="([^"]+)"/g))
      assert(files.includes(src), 'Missing dependency: '+src);
  }
  const target = 'dist/package/'+path;
  mkdirSync(target.slice(0,target.lastIndexOf('/')), {recursive:true});
  copyFileSync(path,target);
  chmodSync(target,0o644);
  utimesSync(target,946684800,946684800);
}
run('zip',['-Xq','../'+stable,...files],{cwd:'dist/package',env:{...process.env,TZ:'UTC'}});
copyFileSync('dist/'+stable,'dist/'+store);
const digest = createHash('sha256').update(read('dist/'+store)).digest('hex');
write('dist/'+prefix+'SHA256SUMS.txt',[stable,store].map(f=>digest+'  '+f+'\n').join(''));
write('dist/notes.md',notes+'\n\nSHA-256 (both ZIP files): '+digest+'\n');
console.log(version,files.length,'runtime files',digest);
