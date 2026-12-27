const $ = id => document.getElementById(id);
const lang = chrome.i18n.getUILanguage();
const zh = lang.toLowerCase().startsWith("zh");
const bilingual = (cn, en) => zh ? cn : en;
document.documentElement.lang = zh ? "zh-CN" : "en";
const site = $("site"), drop = $("drop"), file = $("file"), statusText = $("status");
const controls = [site, drop, $("capture"), $("clipboard")];
let tabId;
const hint = bilingual("选择图片即发送至 Amazon。单张不超过 25 MB。", "Images go directly to Amazon when selected. Max 25 MB.");
$("title").textContent = chrome.i18n.getMessage("extensionName");
$("settings").textContent = bilingual("设置", "Settings");
$("label").textContent = bilingual("本次搜索站点 · 不更改默认设置", "Marketplace · this search only");
$("choose").textContent = bilingual("点击选择或拖入一张图片", "Choose or drop an image");
$("paste").textContent = bilingual("也可按 Ctrl / ⌘ + V 粘贴", "Or paste with Ctrl / ⌘ + V");
$("capture").textContent = bilingual("框选网页", "Capture area");
$("clipboard").textContent = bilingual("剪贴板搜图", "Clipboard search");
$("settings").onclick = () => chrome.runtime.openOptionsPage();
function report(text, error = false) {
  statusText.className = error ? "error" : "";
  statusText.textContent = text;
}
function lock(value) {
  controls.forEach(control => { control.disabled = value; });
}
async function init() {
  const [tab] = await chrome.tabs.query({active:true, currentWindow:true});
  tabId = tab?.id;
  const stored = await chrome.storage.local.get(["preferredAmazonMarketplace", "lastAmazonMarketplace"]);
  const target = searchCandidate(tab?.url, stored, lang);
  if (!SEARCH_HOSTS.has(target)) {
    const placeholder = new Option(bilingual("请选择搜索站点", "Choose a marketplace"), "");
    placeholder.disabled = true;
    site.add(placeholder);
  }
  for (const [host, name] of SEARCH_SITES) {
    site.add(new Option(name.split(" / ")[zh ? 1 : 0] + "  ·  " + host.slice(4), host));
  }
  site.value = SEARCH_HOSTS.has(target) ? target : "";
  site.onchange = () => {
    const ready = SEARCH_HOSTS.has(site.value);
    lock(!ready);
    site.disabled = false;
    report(ready ? hint : selectionHint(target, zh));
  };
  site.onchange();
}
async function search(getMessage) {
  if (site.disabled) return;
  if (!SEARCH_HOSTS.has(site.value)) {
    site.focus();
    return;
  }
  lock(true);
  report(bilingual("正在准备…", "Preparing…"));
  try {
    const payload = await getMessage();
    const result = await chrome.runtime.sendMessage({...payload, marketplace:site.value});
    if (!result?.ok) throw new Error(result?.error || bilingual("请重试。", "Try again."));
    window.close();
  } catch (error) {
    report(error.message || bilingual("操作失败，请重试。", "Please try again."), true);
    lock(false);
  }
}
async function local(files) {
  if (files.length !== 1 || !/^image\/(png|jpeg|webp|gif)$/i.test(files[0].type)) {
    throw new Error(bilingual("请选择一张 PNG、JPEG、WebP 或 GIF 图片，不支持网址。", "Choose one PNG, JPEG, WebP or GIF image, not a URL."));
  }
  return {type:"QUEUE_LOCAL_IMAGE", source:"popup", dataUrl:await normalizeImage(files[0])};
}
drop.onclick = () => file.click();
file.onchange = () => {
  const files = Array.from(file.files);
  file.value = "";
  if (files.length) search(() => local(files));
};
document.addEventListener("dragover", event => {
  event.preventDefault();
  drop.classList.toggle("drag", drop.contains(event.target));
});
document.addEventListener("dragleave", () => drop.classList.remove("drag"));
document.addEventListener("drop", event => {
  event.preventDefault();
  drop.classList.remove("drag");
  if (drop.contains(event.target)) search(() => local(Array.from(event.dataTransfer.files)));
});
document.addEventListener("paste", event => {
  event.preventDefault();
  search(() => local(Array.from(event.clipboardData.files)));
});
$("clipboard").onclick = () => search(async () => {
  let items;
  try { items = await navigator.clipboard.read(); }
  catch { throw new Error(bilingual("无法读取剪贴板，请直接粘贴图片。", "Clipboard unavailable. Paste an image instead.")); }
  const images = items.filter(item => item.types.some(type => type.startsWith("image/")));
  if (images.length !== 1) return local([]);
  const item = images[0];
  return local([await item.getType(item.types.find(type => type.startsWith("image/")))]);
});
$("capture").onclick = () => search(() => ({type:"POPUP_CAPTURE", tabId}));
init().catch(() => report(bilingual("无法读取站点，请重新打开弹窗。", "Reopen the popup to load marketplaces."), true));
