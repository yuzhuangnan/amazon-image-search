importScripts("marketplaces.js");

const MENU_IMAGE = "amazon-search-image";
const MENU_CAPTURE = "amazon-capture-search";
const MENU_CLIPBOARD = "amazon-clipboard-search";
const UPLOAD_HASH = "#amazon-image-search-upload=";
const ONLINE_CHECK_PARAM = "amazon-image-search-online";
const isChineseUi = chrome.i18n.getUILanguage().toLowerCase().startsWith("zh");
const bilingual = (zh, en) => isChineseUi ? zh : en;
const localized = (key, zh) => chrome.i18n.getMessage(key) || zh;
const MAX_IMAGE_SIDE = 2500;
const MAX_DATA_URL_LENGTH = 16 * 1024 * 1024;
const UPLOAD_TTL_MS = 30 * 60 * 1000;
const CLEANUP_ALARM = "amazon-image-search-cleanup";

function createContextMenus() {
  if (!chrome.contextMenus?.removeAll || !chrome.contextMenus?.create) return;
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_IMAGE,
      title: localized("menuSearchImage", "在 Amazon 找相似商品"),
      contexts: ["image"]
    });
    chrome.contextMenus.create({
      id: MENU_CAPTURE,
      title: localized("menuCapture", "截图并在 Amazon 找相似"),
      contexts: ["all"]
    });
    chrome.contextMenus.create({
      id: MENU_CLIPBOARD,
      title: localized("menuClipboard", "读取剪贴板图片并在 Amazon 找相似"),
      contexts: ["all"]
    });
  });
}

chrome.runtime.onInstalled?.addListener?.(() => {
  createContextMenus();
  cleanupOldUploads().catch(() => {});
});
chrome.runtime.onStartup?.addListener?.(() => {
  createContextMenus();
  cleanupOldUploads().catch(() => {});
});

chrome.contextMenus?.onClicked?.addListener?.((info, tab) => {
  if (info.menuItemId === MENU_IMAGE) {
    runUserAction(() => searchAnyImage(info, tab), bilingual("图片搜索失败。", "Image search failed."));
  } else if (info.menuItemId === MENU_CAPTURE) {
    runUserAction(() => startCapture(tab), bilingual("无法启动截图工具。", "Unable to start the capture tool."));
  } else if (info.menuItemId === MENU_CLIPBOARD) {
    runUserAction(() => openClipboardReader(tab), bilingual("无法打开剪贴板读取页。", "Unable to open the clipboard reader."));
  }
});

// Commands is part of Manifest V3 Chromium, but guard the event object so an
// older or restricted Edge build cannot prevent the service worker starting.
if (chrome.commands?.onCommand?.addListener) {
  chrome.commands.onCommand.addListener((command) => {
    const knownCommands = new Set([
      "search-page-image",
      "capture-search",
      "clipboard-search"
    ]);
    if (!knownCommands.has(command)) return;

    runUserAction(async () => {
      if (command === "clipboard-search") {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        await openClipboardReader(tab);
        return;
      }
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true
      });
      if (command === "search-page-image") await startImagePicker(tab);
      if (command === "capture-search") await startCapture(tab);
    }, bilingual("快捷键操作失败。", "Keyboard shortcut failed."));
  });
}

async function openClipboardReader(tab) {
  const marketplace = await chooseMarketplace(tab);
  if (!marketplace) return;
  const url = new URL(chrome.runtime.getURL("clipboard.html"));
  url.searchParams.set("marketplace", marketplace);
  await chrome.tabs.create({ url: url.href });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "POPUP_CAPTURE" && sender.url === chrome.runtime.getURL("popup.html")) {
    chrome.tabs.query({active: true, currentWindow: true}).then(([tab]) => {
      if (!tab || tab.id !== message.tabId) throw new Error(bilingual("请重新打开弹窗。", "Reopen the popup."));
      return startCapture(tab, requireSearchHost(message.marketplace));
    }).then(() => sendResponse({ok:true}), error => sendResponse({ok:false,error:error.message}));
    return true;
  }

  if (message?.type === "CAPTURE_SELECTION") {
    captureSelection(message, sender.tab)
      .then(() => sendResponse({ ok: true }))
      .catch((error) => {
        openErrorPage(error.message || bilingual("截图失败。", "Capture failed.")).catch(() => {});
        sendResponse({ ok: false, error: error.message });
      });
    return true;
  }

  if (message?.type === "QUEUE_LOCAL_IMAGE") {
    queueLocalImage(message.dataUrl, message.source, sender.tab?.id, message.marketplace)
      .then(() => sendResponse({ ok: true }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message?.type === "SMART_FALLBACK") {
    runSmartFallback(message.fallback)
      .then(() => sendResponse({ ok: true }))
      .catch((error) => {
        openErrorPage(error.message || bilingual("无法继续搜图。", "Unable to continue the image search.")).catch(() => {});
        sendResponse({ ok: false, error: error.message });
      });
    return true;
  }

  if (message?.type === "PICKED_IMAGE") {
    captureRectAndSearch(message.rect, message.viewport, sender.tab, "shortcut-image")
      .then(() => sendResponse({ ok: true }))
      .catch((error) => {
        openErrorPage(error.message || bilingual("图片处理失败。", "Image processing failed.")).catch(() => {});
        sendResponse({ ok: false, error: error.message });
      });
    return true;
  }

  if (message?.type === "START_CAPTURE") {
    startCapture(sender.tab)
      .then(() => sendResponse({ ok: true }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }
});

chrome.alarms?.onAlarm?.addListener?.((alarm) => {
  if (alarm?.name === CLEANUP_ALARM) {
    cleanupOldUploads().catch(() => {});
  }
});

// Restore cleanup scheduling whenever the service worker is started. Alarms
// are best-effort while the browser is closed or the device is asleep.
cleanupOldUploads().catch(() => {});

async function runUserAction(action, fallbackMessage) {
  try {
    await action();
  } catch (error) {
    try {
      await openErrorPage(error?.message || fallbackMessage);
    } catch {
      // There is no remaining UI surface if the browser also refuses to open
      // the extension's local error page.
    }
  }
}

async function startImagePicker(tab) {
  if (!tab?.id || !/^https?:/i.test(tab.url || "")) {
    await openErrorPage(bilingual("这个页面不允许选择图片，请在普通网页中使用。", "Images cannot be selected on this page. Use the extension on a regular webpage."));
    return;
  }
  try {
    await replaceInjectedCss(tab.id, "image-picker.css");
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["image-picker.js"]
    });
  } catch {
    await openErrorPage(bilingual("无法在这个页面选择图片。浏览器设置页和扩展页不允许运行此功能。", "Images cannot be selected here. Browser settings and extension pages block this feature."));
  }
}

async function runSmartFallback(fallback = {}) {
  if (!fallback.tabId) throw new Error(bilingual("原网页已经关闭，请重新右键搜索。", "The original page was closed. Right-click the image again."));
  const tab = await chrome.tabs.get(fallback.tabId);
  if (fallback.srcUrl) {
    await searchAnyImage({
      srcUrl: fallback.srcUrl,
      frameId: fallback.frameId
    }, tab);
    return;
  }
  await startCapture(tab);
}

async function searchAnyImage(info, tab) {
  const imageUrl = info.srcUrl || "";
  const marketplace = await chooseMarketplace(tab);
  if (!marketplace) return;

  // Amazon's own CDN can be handed to StyleSnap directly. It is faster than
  // taking a screenshot and does not suffer from third-party hotlink rules.
  if (isAmazonImageUrl(imageUrl)) {
    const normalizedImageUrl = normalizeAmazonProductImageUrl(imageUrl);
    if (normalizedImageUrl) {
      await searchPublicImage(normalizedImageUrl, marketplace);
      return;
    }
  }

  await searchVisibleImageLocally(imageUrl, tab, info.frameId ?? 0, marketplace);
}

async function searchVisibleImageLocally(imageUrl, tab, frameId, marketplace) {
  // For every other standard webpage image, crop the pixels that the user can
  // actually see. This also works for blob/data URLs, signed URLs, login-only
  // images and sites that block Amazon's servers from fetching their images.
  if (tab?.id && /^https?:/i.test(tab.url || "") && frameId === 0) {
    try {
      const [{ result: selection } = {}] = await chrome.scripting.executeScript({
        target: { tabId: tab.id, frameIds: [0] },
        func: locateVisibleImage,
        args: [imageUrl]
      });

      if (selection?.rect && selection?.viewport) {
        await captureRectAndSearch(
          selection.rect,
          selection.viewport,
          tab,
          "right-click-image",
          undefined, marketplace
        );
        return "local-upload";
      }
    } catch {
      // Continue to the public URL or manual-selection fallback below.
    }
  }

  // A rectangle reported by a cross-origin iframe is relative to that frame,
  // not the top-level screenshot. Avoid guessing or sending a possibly private
  // iframe URL to Amazon; let the user explicitly frame the visible pixels.
  if (frameId !== 0) {
    await startCapture(tab, marketplace);
    return "manual-capture";
  }

  // Chrome cannot expose a reliable element rectangle for some iframe/canvas
  // cases. Never hand a third-party image URL to StyleSnap: starting the
  // existing selection tool lets the user explicitly frame visible pixels.
  await startCapture(tab, marketplace);
  return "manual-capture";
}

function isAmazonImageUrl(imageUrl) {
  try {
    const hostname = new URL(imageUrl).hostname.toLowerCase();
    return (
      hostname === "m.media-amazon.com" ||
      hostname.endsWith(".media-amazon.com") ||
      hostname.endsWith(".ssl-images-amazon.com") ||
      hostname === "images.amazon.com"
    );
  } catch {
    return false;
  }
}

function normalizeAmazonProductImageUrl(imageUrl) {
  try {
    const parsed = new URL(imageUrl);
    if (!isAmazonImageUrl(parsed.href)) return "";
    const match = parsed.pathname.match(/\/images\/I\/([^./?#]+)/i);
    if (!match?.[1]) return "";
    return `https://m.media-amazon.com/images/I/${match[1]}.jpg`;
  } catch {
    return "";
  }
}

async function searchPublicImage(imageUrl, marketplace) {
  if (!imageUrl) {
    await openErrorPage(bilingual("没有取得这张图片的网址。", "The image URL could not be obtained."));
    return;
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(imageUrl);
  } catch {
    await openErrorPage(bilingual("这张图片的网址无效。", "The image URL is invalid."));
    return;
  }

  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    await openErrorPage(bilingual("这张图片没有公开网址，请改用“截图并在 Amazon 找相似”。", "This image has no public URL. Use “Capture an area and search Amazon” instead."));
    return;
  }
  if (parsedUrl.username || parsedUrl.password) {
    await openErrorPage(bilingual("图片网址包含登录凭据，为保护隐私，请改用截图搜索。", "The image URL contains sign-in credentials. Use capture search to protect your privacy."));
    return;
  }

  const attemptId = crypto.randomUUID();
  const targetUrl = new URL(stylesnapUrl(marketplace));
  targetUrl.searchParams.set("q", parsedUrl.href);
  // Amazon removes URL fragments during startup, so the handoff marker must
  // be a query parameter. Unknown query parameters are retained by StyleSnap.
  targetUrl.searchParams.set(ONLINE_CHECK_PARAM, attemptId);
  await chrome.tabs.create({
    url:
      chrome.runtime.getURL("redirect.html") +
      "?target=" +
      encodeURIComponent(targetUrl.href)
  });
}

async function startCapture(tab, marketplace = null) {
  if (!tab?.id || !/^https?:/i.test(tab.url || "")) {
    await openErrorPage(bilingual("这个页面不允许扩展截图，请在普通网页中使用。", "Extensions cannot capture this page. Use a regular webpage."));
    return;
  }

  marketplace = marketplace ? requireSearchHost(marketplace) : await chooseMarketplace(tab);
  if (!marketplace) return;
  try {
    await replaceInjectedCss(tab.id, "capture.css");
    await chrome.scripting.executeScript({
      target: {tabId: tab.id},
      func: site => { window.__aisCaptureSite = site; },
      args: [marketplace]
    });
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["capture.js"]
    });
  } catch {
    await openErrorPage(bilingual("无法在这个页面开始截图。浏览器设置页和扩展页不允许被截图。", "Capture cannot start here. Browser settings and extension pages cannot be captured."));
  }
}

async function replaceInjectedCss(tabId, file) {
  if (chrome.scripting.removeCSS) {
    try {
      await chrome.scripting.removeCSS({
        target: { tabId },
        files: [file]
      });
    } catch {
      // The stylesheet may not have been inserted yet.
    }
  }
  await chrome.scripting.insertCSS({
    target: { tabId },
    files: [file]
  });
}

async function captureSelection(message, tab) {
  if (!tab?.windowId) {
    throw new Error(bilingual("无法确定要截图的窗口。", "Unable to identify the window to capture."));
  }

  const { rect, viewport } = message;
  if (!rect || rect.width < 4 || rect.height < 4) {
    throw new Error(bilingual("截图区域太小，请重新框选。", "The selected area is too small. Select it again."));
  }

  await captureRectAndSearch(rect, viewport, tab, "capture", undefined, message.marketplace);
}

async function captureRectAndSearch(rect, viewport, tab, source, reuseTabId, marketplace) {
  if (!tab?.id || !tab?.windowId) {
    throw new Error(bilingual("无法确定要截图的窗口。", "Unable to identify the window to capture."));
  }

  validateCaptureGeometry(rect, viewport);
  marketplace = marketplace ? requireSearchHost(marketplace) : await chooseMarketplace(tab);
  if (!marketplace) return;
  const currentTab = await chrome.tabs.get(tab.id);
  if (
    !currentTab?.active ||
    currentTab.windowId !== tab.windowId ||
    (tab.url && currentTab.url !== tab.url)
  ) {
    throw new Error(bilingual("原网页已不在前台。为避免截到其他标签页，请切回原网页后重试。", "The original page is no longer active. Switch back to it and try again."));
  }

  const screenshot = await chrome.tabs.captureVisibleTab(tab.windowId, {
    format: "png"
  });
  const pending = await prepareLocalImageUpload(source, reuseTabId, marketplace);

  try {
    const blob = await (await fetch(screenshot)).blob();
    const bitmap = await createImageBitmap(blob);
    const scaleX = bitmap.width / viewport.width;
    const scaleY = bitmap.height / viewport.height;
    const sourceX = Math.max(0, Math.round(rect.x * scaleX));
    const sourceY = Math.max(0, Math.round(rect.y * scaleY));
    const sourceWidth = Math.min(
      bitmap.width - sourceX,
      Math.max(1, Math.round(rect.width * scaleX))
    );
    const sourceHeight = Math.min(
      bitmap.height - sourceY,
      Math.max(1, Math.round(rect.height * scaleY))
    );
    if (sourceWidth < 1 || sourceHeight < 1) {
      bitmap.close();
      throw new Error(bilingual("框选区域已超出当前可见页面，请重新框选。", "The selected area is outside the visible page. Select it again."));
    }

    const resizeScale = Math.min(
      1,
      MAX_IMAGE_SIDE / Math.max(sourceWidth, sourceHeight)
    );
    const outputWidth = Math.max(1, Math.round(sourceWidth * resizeScale));
    const outputHeight = Math.max(1, Math.round(sourceHeight * resizeScale));
    const canvas = new OffscreenCanvas(outputWidth, outputHeight);
    const context = canvas.getContext("2d");
    if (!context) {
      bitmap.close();
      throw new Error(bilingual("浏览器无法创建图片处理画布。", "The browser could not create an image-processing canvas."));
    }

    context.drawImage(
      bitmap,
      sourceX,
      sourceY,
      sourceWidth,
      sourceHeight,
      0,
      0,
      outputWidth,
      outputHeight
    );
    bitmap.close();

    const output = await canvas.convertToBlob({
      type: "image/jpeg",
      quality: 0.9
    });
    const dataUrl = await blobToDataUrl(output);
    await completeLocalImageUpload(pending, dataUrl);
  } catch (error) {
    await failLocalImageUpload(pending, error.message || bilingual("截图处理失败。", "Capture processing failed."));
    throw error;
  }
}

function validateCaptureGeometry(rect, viewport) {
  const values = [
    rect?.x,
    rect?.y,
    rect?.width,
    rect?.height,
    viewport?.width,
    viewport?.height
  ];
  if (!values.every(Number.isFinite)) {
    throw new Error(bilingual("截图区域数据无效，请重新框选。", "The selected-area data is invalid. Select it again."));
  }
  if (
    rect.width < 4 ||
    rect.height < 4 ||
    viewport.width < 1 ||
    viewport.height < 1
  ) {
    throw new Error(bilingual("截图区域太小或页面尺寸无效，请重新框选。", "The selected area is too small or the page size is invalid. Select it again."));
  }
}

function locateVisibleImage(sourceUrl) {
  const normalizeUrl = (value) => {
    try {
      return new URL(value, location.href).href;
    } catch {
      return value || "";
    }
  };
  const targetUrl = normalizeUrl(sourceUrl);
  const candidates = [];

  for (const image of document.images) {
    if (
      normalizeUrl(image.currentSrc) === targetUrl ||
      normalizeUrl(image.src) === targetUrl
    ) {
      candidates.push(image);
    }
  }

  for (const image of document.querySelectorAll(
    'input[type="image"], svg image'
  )) {
    const href =
      image.currentSrc ||
      image.src ||
      image.getAttribute("href") ||
      image.getAttribute("xlink:href");
    if (normalizeUrl(href) === targetUrl) candidates.push(image);
  }

  // Chrome also reports some CSS background images as an image context.
  if (!candidates.length && targetUrl) {
    const elements = document.querySelectorAll("body *");
    const limit = Math.min(elements.length, 5000);
    for (let index = 0; index < limit; index += 1) {
      const element = elements[index];
      const background = getComputedStyle(element).backgroundImage;
      if (background && background !== "none" && background.includes(sourceUrl)) {
        candidates.push(element);
      }
    }
  }

  const visible = candidates
    .map((element) => element.getBoundingClientRect())
    .map((rect) => ({
      x: Math.max(0, rect.left),
      y: Math.max(0, rect.top),
      right: Math.min(window.innerWidth, rect.right),
      bottom: Math.min(window.innerHeight, rect.bottom)
    }))
    .map((rect) => ({
      x: rect.x,
      y: rect.y,
      width: Math.max(0, rect.right - rect.x),
      height: Math.max(0, rect.bottom - rect.y)
    }))
    .filter((rect) => rect.width >= 4 && rect.height >= 4)
    .sort((a, b) => b.width * b.height - a.width * a.height);

  if (!visible.length) return null;
  return {
    rect: visible[0],
    viewport: {
      width: window.innerWidth,
      height: window.innerHeight
    }
  };
}

async function queueLocalImage(dataUrl, source = "local", reuseTabId, requestedMarketplace) {
  if (!/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(dataUrl || "")) {
    throw new Error(bilingual("剪贴板中没有可用的 PNG、JPEG、WebP 或 GIF 图片。", "The clipboard does not contain a usable PNG, JPEG, WebP, or GIF image."));
  }
  if (dataUrl.length > MAX_DATA_URL_LENGTH) {
    throw new Error(bilingual("图片处理后仍然过大，请先缩小图片或改用框选截图。", "The processed image is still too large. Resize it or use area capture."));
  }

  const pending = await prepareLocalImageUpload(source, reuseTabId, requestedMarketplace);
  await completeLocalImageUpload(pending, dataUrl);
}

async function prepareLocalImageUpload(source = "local", reuseTabId, requestedMarketplace) {
  const marketplace = requireSearchHost(requestedMarketplace);
  const id = crypto.randomUUID();
  const storageKey = `pendingUpload:${id}`;
  await chrome.storage.local.set({
    [storageKey]: {
      state: "processing",
      source,
      createdAt: Date.now()
    }
  });
  await cleanupOldUploads();
  const targetUrl = `${stylesnapUrl(marketplace)}${UPLOAD_HASH}${encodeURIComponent(id)}`;
  if (reuseTabId) {
    await chrome.tabs.update(reuseTabId, { url: targetUrl });
  } else {
    await chrome.tabs.create({ url: targetUrl });
  }

  return { storageKey, source };
}

function stylesnapUrl(marketplace) {
  return `https://${requireSearchHost(marketplace)}/stylesnap`;
}

function requireSearchHost(host) {
  if (!SEARCH_HOSTS.has(host)) throw new Error(bilingual("请先选择支持搜图的站点。", "Choose a supported marketplace first."));
  return host;
}

async function resolveMarketplace(sourceUrl) {
  const current = normalizeAmazonMarketplace(sourceUrl);
  if (current) {
    if (SEARCH_HOSTS.has(current)) await chrome.storage.local.set({ lastAmazonMarketplace: current });
    return current;
  }

  const stored = await chrome.storage.local.get([
    "preferredAmazonMarketplace",
    "lastAmazonMarketplace"
  ]);
  return searchCandidate("", stored, chrome.i18n.getUILanguage());
}

async function chooseMarketplace(tab) {
  const candidate = await resolveMarketplace(tab?.url);
  if (SEARCH_HOSTS.has(candidate)) return candidate;
  const message = selectionHint(candidate, isChineseUi);
  try {
    const [{result} = {}] = await chrome.scripting.executeScript({
      target: {tabId: tab.id},
      func: showSiteDialog,
      args: [SEARCH_SITES, message, isChineseUi]
    });
    return result ? requireSearchHost(result) : null;
  } catch {
    throw new Error(message + bilingual("请从插件图标选择。", " Open the extension popup to choose."));
  }
}

// Runs in Chrome's isolated world. No image or clipboard data enters the dialog.
function showSiteDialog(sites, message, zh) {
  window.__aisCloseSites?.();
  return new Promise(resolve => {
    const host = document.createElement("div");
    const root = host.attachShadow({mode:"closed"});
    const dialog = document.createElement("dialog");
    dialog.style.cssText = "width:min(360px,80vw);padding:22px;border:0;border-radius:16px;background:white;color:#152940;font:15px/1.6 system-ui;box-shadow:0 8px 48px #10203045";
    dialog.setAttribute("aria-label", message);
    const grid = document.createElement("div");
    grid.style.cssText = "display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:16px 0";
    const finish = value => {
      if (!host.isConnected) return;
      clearTimeout(timer);
      delete window.__aisCloseSites;
      dialog.close();
      host.remove();
      requestAnimationFrame(() => requestAnimationFrame(() => resolve(value)));
    };
    const cancel = () => finish(null);
    const timer = setTimeout(cancel, 60000);
    window.__aisCloseSites = cancel;
    function button(label, value) {
      const el = document.createElement("button");
      el.textContent = label;
      el.style.cssText = "background:#f2f6fa;color:#163858;border:1px solid #ccd6df;border-radius:9px;cursor:pointer;font:14px system-ui;padding:10px";
      el.onclick = event => { if (event.isTrusted) finish(value); };
      return el;
    }
    for (const [site, label] of sites) {
      const item = button(label.split(" / ")[zh ? 1 : 0], site);
      const domain = document.createElement("small");
      domain.style.cssText = "display:block;color:#526578;margin-top:3px";
      domain.textContent = site.slice(4);
      item.append(domain);
      grid.append(item);
    }
    const close = button(zh ? "取消" : "Cancel", null);
    close.style.width = "100%";
    close.autofocus = true;
    dialog.append(message, grid, close);
    dialog.oncancel = cancel;
    root.append(dialog);
    document.documentElement.append(host);
    dialog.showModal();
  });
}

async function completeLocalImageUpload(pending, dataUrl) {
  await chrome.storage.local.set({
    [pending.storageKey]: {
      state: "ready",
      dataUrl,
      source: pending.source,
      createdAt: Date.now()
    }
  });
  await cleanupOldUploads();
}

async function failLocalImageUpload(pending, message) {
  await chrome.storage.local.set({
    [pending.storageKey]: {
      state: "error",
      error: message,
      source: pending.source,
      createdAt: Date.now()
    }
  });
  await cleanupOldUploads();
}

async function cleanupOldUploads() {
  const all = await chrome.storage.local.get(null);
  const cutoff = Date.now() - UPLOAD_TTL_MS;
  const expired = Object.entries(all)
    .filter(([key, value]) => key.startsWith("pendingUpload:") && value?.createdAt < cutoff)
    .map(([key]) => key);

  if (expired.length) {
    await chrome.storage.local.remove(expired);
  }

  if (!chrome.alarms?.create) return;
  const remaining = Object.entries(all)
    .filter(([key, value]) =>
      key.startsWith("pendingUpload:") &&
      !expired.includes(key) &&
      Number.isFinite(value?.createdAt)
    )
    .map(([, value]) => value.createdAt + UPLOAD_TTL_MS);

  if (!remaining.length) {
    await chrome.alarms.clear?.(CLEANUP_ALARM);
    return;
  }
  chrome.alarms.create(CLEANUP_ALARM, {
    when: Math.max(Date.now() + 1000, Math.min(...remaining))
  });
}

async function blobToDataUrl(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  const chunkSize = 0x8000;
  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
  }
  return `data:${blob.type};base64,${btoa(binary)}`;
}

async function openErrorPage(message) {
  const url =
    chrome.runtime.getURL("error.html") +
    "?message=" +
    encodeURIComponent(message);
  await chrome.tabs.create({ url });
}
