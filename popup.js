const $ = id => document.getElementById(id);
const lang = chrome.i18n.getUILanguage();
const zh = lang.toLowerCase().startsWith("zh");
const bilingual = (cn, en) => zh ? cn : en;
document.documentElement.lang = zh ? "zh-CN" : "en";
const site = $("site"), drop = $("drop"), file = $("file"), statusText = $("status");
const preview = $("preview"), photo = $("photo"), confirmButton = $("confirm");
const stage = $("stage");
const controls = [$("replace"), site, drop, $("capture"), $("clipboard"), preview, confirmButton, $("reset"), $("cancel")];
let bitmap, selection, drag, blocked = false;
preview.checked = false;
$("modeLabel").textContent = bilingual("预览与裁剪", "Preview & crop");
$("instructions").textContent = bilingual("拖动框选，拖框内移动，拖四角缩放。", "Drag to select. Move inside or resize at corners.");
$("replace").textContent = bilingual("换图", "Replace");
$("reset").textContent = bilingual("重置", "Reset");
$("cancel").textContent = bilingual("取消", "Cancel");
const localHint = bilingual("仅在本地预览，确认后才发送至 Amazon。", "Local preview only. Confirm to send to Amazon.");
preview.onchange = () => report(preview.checked ? localHint : hint);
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
  controls.forEach(control => { control.disabled = value || (control === confirmButton && blocked); });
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
    report(ready ? (blocked ? bilingual("请重新框选或重置。","Select again or reset.") : preview.checked ? localHint : hint) : selectionHint(target, zh));
  };
  site.onchange();
}
async function search(getMessage, confirming = false) {
  if (site.disabled || drag || (confirming && (!bitmap || blocked))) return;
  if (!SEARCH_HOSTS.has(site.value)) {
    site.focus();
    return;
  }
  lock(true);
  report(bilingual("正在准备…", "Preparing…"));
  try {
    const payload = await getMessage();
    if (!payload) {
      lock(false);
      report(localHint);
      return;
    }
    const result = await chrome.runtime.sendMessage({...payload, marketplace:site.value});
    if (!result?.ok) throw new Error(result?.error || bilingual("请重试。", "Try again."));
    if (bitmap) clearEditor();
    window.close();
  } catch (error) {
    if (bitmap && !confirming) blocked = true;
    report(error.message || bilingual("操作失败，请重试。", "Please try again."), true);
    lock(false);
  }
}
async function local(files) {
  if (files.length > 1) throw multipleImagesError();
  if (files.length !== 1 || !supportedImage(files[0].type)) {
    throw new Error(bilingual("请选择一张 PNG、JPEG、WebP 或 GIF 图片，不支持网址。", "Choose one PNG, JPEG, WebP or GIF image, not a URL."));
  }
  if (preview.checked) {
    checkImageSize(files[0]);
    try {
      const next = await createImageBitmap(files[0]);
      bitmap?.close();
      bitmap = next;
      const scale = Math.min(306 / bitmap.width, 234 / bitmap.height);
      photo.width = Math.max(1, Math.round(bitmap.width * scale * 2));
      photo.height = Math.max(1, Math.round(bitmap.height * scale * 2));
      photo.style.width = photo.width / 2 + "px";
      $("inputs").hidden = true;
      $("editor").hidden = false;
      resetCrop();
    } catch {
      if (bitmap) blocked = true;
      throw new Error(bilingual("无法预览，请换一张图片。", "Cannot preview this image. Try another."));
    }
    return null;
  }
  return {type:"QUEUE_LOCAL_IMAGE", source:"popup", dataUrl:await normalizeImage(files[0])};
}
function clearEditor() {
  bitmap?.close();
  bitmap = selection = drag = null;
  blocked = false;
  photo.width = 0;
  $("editor").hidden = true;
  $("inputs").hidden = false;
  report(localHint);
}
function resetCrop() {
  drag = null;
  blocked = confirmButton.disabled = false;
  selection = {x:0,y:0,width:bitmap.width,height:bitmap.height};
  renderCrop();
  report(localHint);
}
function renderCrop() {
  const c = photo.getContext("2d");
  const w = photo.width, h = photo.height;
  c.fillStyle = "white";
  c.fillRect(0,0,w,h);
  c.drawImage(bitmap,0,0,w,h);
  const {x,y,width,height} = selection;
  const full = width === bitmap.width && height === bitmap.height;
  if (!full) {
    const rect = [x*w/bitmap.width,y*h/bitmap.height,width*w/bitmap.width,height*h/bitmap.height];
    c.beginPath();
    c.rect(0,0,w,h);
    c.rect(...rect);
    c.fillStyle = "rgba(10,27,46,.58)";
    c.fill("evenodd");
    c.lineWidth = 4;
    c.strokeStyle = "#ffae32";
    c.strokeRect(...rect);
    c.fillStyle = "#ffae32";
    for (const cx of [rect[0], rect[0]+rect[2]]) {
      for (const cy of [rect[1], rect[1]+rect[3]]) c.fillRect(cx-7,cy-7,14,14);
    }
  }
  $("size").textContent = width + " × " + height + " px";
  confirmButton.textContent = full ? bilingual("搜索整图","Search full image") : bilingual("搜索选区","Search selection");
}
function point(event) {
  const r = photo.getBoundingClientRect();
  const pixel = (n, limit) => Math.max(0, Math.min(limit, Math.round(n * limit)));
  return {x:pixel((event.clientX-r.left)/r.width, bitmap.width),
          y:pixel((event.clientY-r.top)/r.height, bitmap.height)};
}
function hit(event) {
  const {x,y,width,height} = selection;
  if (width === bitmap.width && height === bitmap.height) return {};
  const r = photo.getBoundingClientRect();
  const px = event.clientX-r.left, py = event.clientY-r.top;
  const dx = px-x*r.width/bitmap.width, dy = py-y*r.height/bitmap.height;
  const w = width*r.width/bitmap.width, h = height*r.height/bitmap.height;
  const left = dx < w/2, top = dy < h/2;
  if (Math.abs(left ? dx : dx-w) <= 6 && Math.abs(top ? dy : dy-h) <= 6) {
    return {x:left ? x+width : x, y:top ? y+height : y,
      cursor:left === top ? "nwse-resize" : "nesw-resize"};
  }
  return dx>0 && dy>0 && dx<w && dy<h ? {move:true,cursor:"move"} : {};
}
stage.onpointerdown = event => {
  if (!bitmap || site.disabled || drag || event.button !== 0) return;
  stage.setPointerCapture(event.pointerId);
  drag = {...point(event), ...hit(event), id:event.pointerId, previous:selection};
  confirmButton.disabled = true;
};
stage.onpointermove = event => {
  if (!bitmap || site.disabled) return;
  if (!drag) {
    stage.style.cursor = hit(event).cursor || "crosshair";
    return;
  }
  if (drag.id !== event.pointerId) return;
  const {x,y} = point(event);
  const prev = drag.previous;
  selection = drag.move ? {...prev,
    x:Math.max(0,Math.min(bitmap.width-prev.width, prev.x+x-drag.x)),
    y:Math.max(0,Math.min(bitmap.height-prev.height, prev.y+y-drag.y))
  } : {x:Math.min(x,drag.x), y:Math.min(y,drag.y),
    width:Math.abs(x-drag.x), height:Math.abs(y-drag.y)};
  renderCrop();
};
function rejectCrop() {
  selection = drag.previous;
  drag = null;
  blocked = confirmButton.disabled = true;
  renderCrop();
  report(bilingual("选区无效，请重新框选或重置。", "Invalid crop. Select a larger area or reset."),true);
}
stage.onpointerup = event => {
  if (drag?.id !== event.pointerId) return;
  stage.onpointermove(event);
  const r = photo.getBoundingClientRect();
  const small = (n, total, rendered) => n < Math.min(32,total) ||
    n*rendered/total < Math.min(8,rendered);
  if (small(selection.width,bitmap.width,r.width) ||
      small(selection.height,bitmap.height,r.height)) return rejectCrop();
  drag = null;
  blocked = confirmButton.disabled = false;
  report(localHint);
};
stage.onlostpointercapture = event => {
  if (drag && drag.id === event.pointerId) rejectCrop();
};
$("reset").onclick = resetCrop;
$("cancel").onclick = clearEditor;
confirmButton.onclick = () => search(async()=>({
  type:"QUEUE_LOCAL_IMAGE", source:"popup", dataUrl:await encodeSelection(bitmap,selection)
}),true);
window.onpagehide = () => { if (bitmap) clearEditor(); };
$("replace").onclick = drop.onclick = () => file.click();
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
  if (bitmap || drop.contains(event.target)) search(() => local(Array.from(event.dataTransfer.files)));
});
document.addEventListener("paste", event => {
  event.preventDefault();
  search(() => local(Array.from(event.clipboardData.files)));
});
$("clipboard").onclick = () => search(async () => {
  const image = await singleClipboardImage();
  if (!image) throw new Error(bilingual("剪贴板中没有图片。请先复制一张图片。",
    "No image on the clipboard. Copy an image first."));
  return local([image]);
});
$("capture").onclick = () => search(() => ({type:"POPUP_CAPTURE", tabId}));
init().catch(() => report(bilingual("无法读取站点，请重新打开弹窗。", "Reopen the popup to load marketplaces."), true));
