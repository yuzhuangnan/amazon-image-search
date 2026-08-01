const MENU_SMART = "amazon-smart-image-search";
const STYLESNAP_URL = "https://www.amazon.com/stylesnap";
const UPLOAD_HASH = "#amazon-image-search-upload=";
const MAX_IMAGE_SIDE = 2500;
const DEFAULT_SETTINGS = { contextMenuEnabled: true };

async function getSettings() {
  const stored = await chrome.storage.local.get(DEFAULT_SETTINGS);
  return { ...DEFAULT_SETTINGS, ...stored };
}

async function createContextMenus() {
  const settings = await getSettings();
  chrome.contextMenus.removeAll(() => {
    if (!settings.contextMenuEnabled) return;
    chrome.contextMenus.create({
      id: MENU_SMART,
      title: "智能搜图（优先剪贴板，否则截图）",
      contexts: ["all"]
    });
  });
}

chrome.runtime.onInstalled.addListener(createContextMenus);
chrome.runtime.onStartup.addListener(createContextMenus);

// contextMenus.onShown / refresh are unavailable in some Chromium builds.
// Treat dynamic titles as an enhancement so the service worker still starts.
if (chrome.contextMenus?.onShown?.addListener) {
  chrome.contextMenus.onShown.addListener((info) => {
    const onImage = info.contexts?.includes("image");
    chrome.contextMenus.update(MENU_SMART, {
      title: onImage
        ? "智能搜图（优先剪贴板，其次此图片）"
        : "智能搜图（优先剪贴板，否则截图）"
    }, () => {
      if (chrome.runtime.lastError) return;
      chrome.contextMenus.refresh?.();
    });
  });
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== MENU_SMART) return;
  const fallback = {
    tabId: tab?.id || null,
    windowId: tab?.windowId || null,
    tabUrl: tab?.url || "",
    srcUrl: info.srcUrl || "",
    frameId: info.frameId ?? 0
  };
  const url = chrome.runtime.getURL("clipboard.html") +
    "?fallback=" + encodeURIComponent(JSON.stringify(fallback));
  chrome.tabs.create({ url });
});

if (chrome.commands?.onCommand?.addListener) {
  chrome.commands.onCommand.addListener(async (command) => {
    if (command !== "smart-image-search") return;
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) {
      openErrorPage("找不到当前网页，请在普通网页中重试。");
      return;
    }
    openClipboardBridge({
      tabId: tab.id,
      windowId: tab.windowId || null,
      tabUrl: tab.url || "",
      srcUrl: "",
      frameId: 0
    });
  });
}

if (chrome.storage?.onChanged?.addListener) {
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "local" && changes.contextMenuEnabled) createContextMenus();
  });
}

function openClipboardBridge(fallback) {
  const url = chrome.runtime.getURL("clipboard.html") +
    "?fallback=" + encodeURIComponent(JSON.stringify(fallback));
  chrome.tabs.create({ url });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "CAPTURE_SELECTION") {
    captureSelection(message, sender.tab)
      .then(() => sendResponse({ ok: true }))
      .catch((error) => {
        openErrorPage(error.message || "截图失败。");
        sendResponse({ ok: false, error: error.message });
      });
    return true;
  }

  if (message?.type === "QUEUE_LOCAL_IMAGE") {
    queueLocalImage(message.dataUrl, message.source, sender.tab?.id)
      .then(() => sendResponse({ ok: true }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message?.type === "SMART_FALLBACK") {
    runSmartFallback(message.fallback)
      .then(() => sendResponse({ ok: true }))
      .catch((error) => {
        openErrorPage(error.message || "无法继续搜图。");
        sendResponse({ ok: false, error: error.message });
      });
    return true;
  }
});

async function runSmartFallback(fallback = {}) {
  if (!fallback.tabId) throw new Error("原网页已经关闭，请重新右键搜索。");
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

  // Amazon's own CDN can be handed to StyleSnap directly. It is faster than
  // taking a screenshot and does not suffer from third-party hotlink rules.
  if (isAmazonImageUrl(imageUrl)) {
    searchPublicImage(imageUrl);
    return;
  }

  // For every other standard webpage image, crop the pixels that the user can
  // actually see. This also works for blob/data URLs, signed URLs, login-only
  // images and sites that block Amazon's servers from fetching their images.
  if (tab?.id && /^https?:/i.test(tab.url || "") && (info.frameId ?? 0) === 0) {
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
          "right-click-image"
        );
        return;
      }
    } catch {
      // Continue to the public URL or manual-selection fallback below.
    }
  }

  if (isPublicImageUrl(imageUrl)) {
    searchPublicImage(imageUrl);
    return;
  }

  // Chrome cannot expose a reliable element rectangle for some iframe/canvas
  // cases. Starting the existing selection tool still lets the user search it.
  await startCapture(tab);
}

function isPublicImageUrl(imageUrl) {
  try {
    return ["http:", "https:"].includes(new URL(imageUrl).protocol);
  } catch {
    return false;
  }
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

function searchPublicImage(imageUrl) {
  if (!imageUrl) {
    openErrorPage("没有取得这张图片的网址。");
    return;
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(imageUrl);
  } catch {
    openErrorPage("这张图片的网址无效。");
    return;
  }

  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    openErrorPage("这张图片没有公开网址，请改用“截图并在 Amazon 找相似”。");
    return;
  }

  const targetUrl = `${STYLESNAP_URL}?q=${encodeURIComponent(parsedUrl.href)}`;
  chrome.tabs.create({
    url:
      chrome.runtime.getURL("redirect.html") +
      "?target=" +
      encodeURIComponent(targetUrl)
  });
}

async function startCapture(tab) {
  if (!tab?.id || !/^https?:/i.test(tab.url || "")) {
    openErrorPage("这个页面不允许扩展截图，请在普通网页中使用。");
    return;
  }

  try {
    await chrome.scripting.insertCSS({
      target: { tabId: tab.id },
      files: ["capture.css"]
    });
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["capture.js"]
    });
  } catch {
    openErrorPage("无法在这个页面开始截图。Chrome 设置页和扩展页不允许被截图。");
  }
}

async function captureSelection(message, tab) {
  if (!tab?.windowId) {
    throw new Error("无法确定要截图的窗口。");
  }

  const { rect, viewport } = message;
  if (!rect || rect.width < 4 || rect.height < 4) {
    throw new Error("截图区域太小，请重新框选。");
  }

  await captureRectAndSearch(rect, viewport, tab, "capture");
}

async function captureRectAndSearch(rect, viewport, tab, source) {
  if (!tab?.windowId) {
    throw new Error("无法确定要截图的窗口。");
  }

  const screenshot = await chrome.tabs.captureVisibleTab(tab.windowId, {
    format: "png"
  });
  const pending = await prepareLocalImageUpload(source);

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

    const resizeScale = Math.min(
      1,
      MAX_IMAGE_SIDE / Math.max(sourceWidth, sourceHeight)
    );
    const outputWidth = Math.max(1, Math.round(sourceWidth * resizeScale));
    const outputHeight = Math.max(1, Math.round(sourceHeight * resizeScale));
    const canvas = new OffscreenCanvas(outputWidth, outputHeight);
    const context = canvas.getContext("2d");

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
    await failLocalImageUpload(pending, error.message || "截图处理失败。");
    throw error;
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

async function queueLocalImage(dataUrl, source = "local", reuseTabId) {
  if (!/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(dataUrl || "")) {
    throw new Error("剪贴板中没有可用的 PNG、JPEG、WebP 或 GIF 图片。");
  }

  const pending = await prepareLocalImageUpload(source, reuseTabId);
  await completeLocalImageUpload(pending, dataUrl);
}

async function prepareLocalImageUpload(source = "local", reuseTabId) {
  const id = crypto.randomUUID();
  const storageKey = `pendingUpload:${id}`;
  await chrome.storage.local.set({
    [storageKey]: {
      state: "processing",
      source,
      createdAt: Date.now()
    }
  });
  const targetUrl = `${STYLESNAP_URL}${UPLOAD_HASH}${encodeURIComponent(id)}`;
  if (reuseTabId) {
    await chrome.tabs.update(reuseTabId, { url: targetUrl });
  } else {
    await chrome.tabs.create({ url: targetUrl });
  }

  cleanupOldUploads();
  return { storageKey, source };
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
}

async function cleanupOldUploads() {
  const all = await chrome.storage.local.get(null);
  const cutoff = Date.now() - 30 * 60 * 1000;
  const expired = Object.entries(all)
    .filter(([key, value]) => key.startsWith("pendingUpload:") && value?.createdAt < cutoff)
    .map(([key]) => key);

  if (expired.length) {
    await chrome.storage.local.remove(expired);
  }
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

function openErrorPage(message) {
  const url =
    chrome.runtime.getURL("error.html") +
    "?message=" +
    encodeURIComponent(message);
  chrome.tabs.create({ url });
}
