// Run from extension: node ../verification-test.cjs
const vm = require("node:vm");
const assert = require("node:assert/strict");
const src = require("node:fs").readFileSync("amazon-upload.js", "utf8");
async function scenario(pathname, mode, lang, captcha=false) {
  let notice, reads=0;
  const message = {};
  const document = {
    documentElement:{appendChild(el){ notice=el; }},
    querySelector:s=>captcha && s.includes("validateCaptcha") ? {} : null,
    querySelectorAll:()=>[],
    getElementById:()=>notice,
    createElement:()=>({dataset:{}, append(){}, setAttribute(){}, addEventListener(){},querySelector:()=>message})
  };
  const chrome = {i18n:{getUILanguage:()=>lang},storage:{local:{get:async()=>{reads++;return {};}}}};
  const location={pathname,hash:mode==="local"?"#amazon-image-search-upload=test":"",
    search:mode==="online"?"?amazon-image-search-online=test&q=https://m.media-amazon.com/images/I/X.jpg":""};
  vm.runInNewContext(src,{document,chrome,location,URLSearchParams,URL,window:{setTimeout(){},clearTimeout(){}}});
  await new Promise(r=>setImmediate(r));
  if(mode==="idle") return assert.equal(notice,undefined);
  if(pathname==="/stylesnap" && !captcha) return assert.equal(reads,1);
  assert.equal(reads,0);
  assert.match(message.textContent,lang==="en"?/human verification/:/人机验证/);
  assert.doesNotMatch(message.textContent,/20|failed|失败/);
}
(async()=>{
  for(const lang of ["zh-CN","en"]) {
    for(const mode of ["local","online","idle"]) {
      await scenario("/checkpoint/challenge",mode,lang);
      await scenario("/errors/validateCaptcha",mode,lang);
      await scenario("/stylesnap",mode,lang,true);
    }
    await scenario("/stylesnap","local",lang);
  }
  console.log("20 verification scenarios PASS");
})();
