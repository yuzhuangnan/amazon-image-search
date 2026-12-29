const vm=require("node:vm"), fs=require("node:fs"), assert=require("node:assert/strict");
const run=(ctx,file)=>vm.runInContext(fs.readFileSync(file,"utf8"),ctx,{filename:file});
const tick=()=>new Promise(r=>setImmediate(r));
const hook={addListener(){}};
const writes=[],tabs=[],injected=[];
let listener;
const chrome={i18n:{getUILanguage:()=>"zh-CN",getMessage:k=>k},runtime:{onInstalled:hook,onStartup:hook,onMessage:{addListener:f=>listener=f},getURL:s=>"ext://"+s},storage:{local:{get:async()=>({preferredAmazonMarketplace:"www.amazon.de"}),set:async obj=>writes.push(obj)}},contextMenus:{onClicked:hook},tabs:{query:async()=>[{id:9,url:"https://www.amazon.co.jp/dp/test"}],create:async t=>tabs.push(t)},scripting:{insertCSS:async()=>{},executeScript:async o=>injected.push(o)}};
const bg=vm.createContext({chrome,URL,crypto,importScripts:f=>run(bg,f)});
run(bg,"background.js");
chrome.runtime.sendMessage=m=>new Promise(r=>listener(m,{url:"ext://popup.html"},r));
async function test(lang){
 chrome.i18n.getUILanguage=()=>lang;
 let closed=0,reads=0;
 const events={},els={};
 const document={documentElement:{},getElementById:id=>els[id]??={opts:[],add(o){this.opts.push(o)},contains:()=>true,classList:{toggle(){},remove(){}}},addEventListener:(e,f)=>events[e]=f};
 const png={type:"image/png"};
 const ctx=vm.createContext({chrome,document,URL,Option:class{constructor(l,v){this.value=v}},window:{close(){closed++;els.site.disabled=false}},navigator:{clipboard:{read:async()=>{reads++;return [{types:[png.type],getType:async()=>png}]}}}});
 for(const f of ["marketplaces.js","image-utils.js","popup.js"]) run(ctx,f);
 await tick();
 assert.equal(els.site.opts.length,8); assert.equal(els.site.value,"www.amazon.co.jp");assert.equal(reads,0);
 assert.equal(document.documentElement.lang,lang);
 await assert.rejects(ctx.normalizeImage({size:26*1024*1024}),/25 MB/);
 ctx.normalizeImage=async()=>"data:image/jpeg;base64,YQ==";
 els.site.value="www.amazon.it";
 const ev=files=>({preventDefault(){},dataTransfer:{files},clipboardData:{files}});
 for(const files of [[],[png,png],[{type:"text/plain"}]]){events.drop(ev(files));await tick();assert.equal(els.status.className,"error");assert.equal(closed,0)}
 const base=tabs.length;
 els.file.files=[png];els.file.onchange(); await tick();
 events.drop(ev([png])); await tick();
 events.paste(ev([png])); await tick();
 await els.clipboard.onclick();await tick();
 assert.equal(reads,1);assert.equal(tabs.length-base,4);
 const item={types:["image/png"],getType:async()=>{throw Error("unexpected read")}};
 ctx.navigator.clipboard.read=async()=>[item,item];
 await els.clipboard.onclick();
 assert.match(els.status.textContent,lang==="en"?/Multiple images/:/多张图片/);
 assert.equal(els.clipboard.disabled,false);
 events.paste(ev([png,png]));await tick();
 assert.equal(tabs.length-base,4);
 assert.equal(closed,4);
 assert(tabs.every(t=>t.url.startsWith("https://www.amazon.it/stylesnap#amazon-image-search-upload=")));
 await els.capture.onclick();await tick();assert.equal(injected.at(-2).args[0],"www.amazon.it");assert.equal(closed,5);
 assert(!writes.some(x=>"lastAmazonMarketplace" in x || "preferredAmazonMarketplace" in x));
 assert.equal(await bg.resolveMarketplace("https://example.org"),"www.amazon.de");
 let disposed=0,encoded;
 ctx.createImageBitmap=async()=>({width:4000,height:2000,close(){disposed++}});
 const ctx2d={drawImage(){},fillRect(){},beginPath(){},rect(){},fill(){},strokeRect(){}};
 Object.assign(els.stage,{style:{},setPointerCapture(){}});
 Object.assign(els.photo,{style:{},getContext:()=>ctx2d,setPointerCapture(){},
   getBoundingClientRect:()=>({left:10,top:20,width:200,height:100})});
 document.createElement=()=>({getContext:()=>({...ctx2d,drawImage:(img,...args)=>encoded=args}),
   toBlob:cb=>cb({size:500})});
 ctx.blobToDataUrl=async()=>"data:image/jpeg;base64,YQ==";
 assert.equal(els.preview.checked,false);
 els.preview.checked=true;els.preview.onchange();
 const prior=tabs.length;
 const pointer=(x,y)=>({pointerId:1,button:0,clientX:x,clientY:y});
 ctx.navigator.clipboard.read=async()=>[{types:[png.type],getType:async()=>png}];
 for(const start of [()=>els.file.onchange(),()=>events.paste(ev([png])),()=>events.drop(ev([png])),()=>els.clipboard.onclick()]){
   await start();await tick();
   assert.equal(els.editor.hidden,false);
   assert.equal(els.size.textContent,"4000 × 2000 px");
   els.stage.onpointerdown(pointer(120,90));els.stage.onpointerup(pointer(-3,-5));
   assert.equal(els.size.textContent,"2200 × 1400 px");
   els.reset.onclick();assert.equal(els.size.textContent,"4000 × 2000 px");
   els.cancel.onclick();assert.equal(els.editor.hidden,true);
   assert.equal(tabs.length,prior);
 }
 assert.equal(disposed,4);
 await els.clipboard.onclick();
 els.stage.onpointerdown(pointer(160,95));els.stage.onpointerup(pointer(60,45));
 assert.equal(els.size.textContent,"2000 × 1000 px");
 const draw=(a,b,c,d)=>{els.stage.onpointerdown(pointer(a,b));els.stage.onpointerup(pointer(c,d))};
 draw(100,70,120,80);
 assert.equal(els.size.textContent,"2000 × 1000 px");
 draw(180,105,190,115);
 assert.equal(els.size.textContent,"2200 × 1200 px");
 draw(-20,35,110,90);
 assert.equal(els.size.textContent,"2000 × 1100 px");
 draw(-20,25,-10,100);
 assert.equal(els.confirm.disabled,true);
 await els.confirm.onclick();assert.equal(tabs.length,prior);
 els.reset.onclick();
 draw(60,45,61,46);
 assert.equal(els.confirm.disabled,true);
 events.paste(ev([png]));await tick();
 assert.equal(disposed,5);assert.equal(els.size.textContent,"4000 × 2000 px");
 assert.equal(els.confirm.disabled,false);
 draw(160,95,60,45);
 await Promise.all([els.confirm.onclick(),els.confirm.onclick()]);
 assert.deepEqual(encoded,[1000,500,2000,1000,0,0,2000,1000]);
 assert.equal(tabs.length,prior+1);
 assert.equal(disposed,6);
 console.log(lang,"preview/crop PASS");
 console.log(lang,"PASS");
}
async function routes(){
 const hosts=vm.runInContext("AMAZON_MARKETPLACES.map(([h])=>h)",bg);
 const allowed="com co.uk de fr it es co.jp in".split(" ").map(s=>"www.amazon."+s);
 assert.equal(hosts.length,23);
 let choice=null, prompts=0;
 chrome.scripting.executeScript=async o=>{
   assert.equal(o.func.name,"showSiteDialog");
   assert.deepEqual(Array.from(o.args[0],s=>s[0]),allowed);
   prompts++;
   return [{result:choice}];
 };
 for(const host of hosts){
   const tab={id:9,url:"https://"+host+"/dp/test"};
   assert.equal(bg.normalizeAmazonMarketplace(tab.url),host);
   const before=tabs.length;
   if(allowed.includes(host)){
     assert.equal(await bg.chooseMarketplace(tab),host);
     assert.equal(bg.stylesnapUrl(host),"https://"+host+"/stylesnap");
     continue;
   }
   choice=null;
   const count=prompts, stored=writes.length;
   await bg.searchAnyImage({srcUrl:"https://m.media-amazon.com/images/I/product.jpg"},tab);
   await bg.openClipboardReader(tab);
   await bg.startCapture(tab);
   assert.equal(prompts-count,3);
   assert.equal(tabs.length,before);
   assert.throws(()=>bg.stylesnapUrl(host));
   await assert.rejects(bg.queueLocalImage("data:image/jpeg;base64,YQ==","popup",undefined,host));
   assert.equal(writes.length,stored);
   choice="www.amazon.es";
   await bg.searchAnyImage({srcUrl:"https://m.media-amazon.com/images/I/product.jpg"},tab);
   assert.equal(new URL(new URL(tabs.at(-1).url).searchParams.get("target")).hostname,choice);
   assert.equal(writes.length,stored);
 }
 chrome.storage.local.get=async()=>({preferredAmazonMarketplace:"www.amazon.ca"});
 choice=null;
 assert.equal(await bg.chooseMarketplace({id:9,url:"https://example.org"}),null);
 console.log("23 sources, 8 targets, 15 cancel/override + legacy preference PASS");
}
async function reader(lang){
 const els={},sent=[],reads=[];
 let retry,items=[];
 const item=(...types)=>({types,getType:async type=>{reads.push(type);return {type}}});
 const png=item("image/png");
 const document={querySelector:()=>({}),getElementById:id=>els[id]={addEventListener:(event,fn)=>{retry=fn}}};
 const ctx=vm.createContext({document,URLSearchParams,location:{search:"?marketplace=www.amazon.it"},
   navigator:{clipboard:{read:async()=>items}},
   chrome:{i18n:{getUILanguage:()=>lang,getMessage:()=>""},runtime:{sendMessage:async m=>{sent.push(m);return {ok:true}}}}});
 run(ctx,"image-utils.js");
 ctx.normalizeImage=async blob=>blob.type;
 run(ctx,"clipboard.js"); await tick();
 const check=(cn,en)=>{
   assert.match(els.message.textContent,lang==="en"?en:cn);
   assert.equal(els.retry.hidden,false);
   assert.equal(sent.length,0);
   assert.equal(reads.length,0);
 };
 check(/没有图片/,/No image/);
 items=[png,item("image/jpeg")];await retry();check(/多张/,/Multiple/);
 items=[item("image/svg+xml")];await retry();check(/PNG/,/PNG/);
 items=[item("text/plain")];await retry();check(/没有图片/,/No image/);
 ctx.navigator.clipboard.read=async()=>{throw Error("denied")};
 await retry();check(/允许访问/,/Allow access/);
 ctx.navigator.clipboard.read=async()=>[item("text/plain"),item("image/svg+xml","image/png","image/jpeg")];
 await retry();
 assert.deepEqual(reads,["image/png"]);
 assert.equal(sent.length,1);
 assert.equal(sent[0].marketplace,"www.amazon.it");
 assert.equal(sent[0].type,"QUEUE_LOCAL_IMAGE");
 console.log(lang,"clipboard rejection and single-image retry PASS");
}
test("zh-CN").then(()=>test("en")).then(()=>reader("zh-CN")).then(()=>reader("en")).then(routes);
