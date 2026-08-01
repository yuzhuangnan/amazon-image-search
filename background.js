const MENU_IMAGE = "amazon-search-image-url";
const MENU_CAPTURE = "amazon-search-capture";
const MENU_CLIPBOARD = "amazon-search-clipboard";
const STYLESNAP_URL = "https://www.amazon.com/stylesnap";
const UPLOAD_HASH = "#amazon-image-search-upload=";
const MAX_IMAGE_SIDE = 2500;

function createContextMenus() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_IMAGE,
      title: "在 Amazon 找相似商品",
      contexts: ["image"]
    });
    chrome.contextMenus.create({
      id: MENU_CAPTURE,
      title: "截图并在 Amazon 找相似",
      contexts: ["all"]
    });
    chrome.contextMenus.create({
      id: MENU_CLIPBOARD,
      title: "读取剪贴板图片并在 Amazon 找相似",
      contexts: ["all"]
    });
  });
}

chrome.runtime.onInstalled.addListener(createContextMenus);
chrome.runtime.onStartup.addListener(createContextMenus);

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === MENU_IMAGE) {
    searchPublicImage(info.srcUrl);
    return;
  }

  if (info.menuItemId === MENU_CAPTURE) {
    await startCapture(tab);
    return;
  }

  if (info.menuItemId === MENU_CLIPBOARD) {
    chrome.tabs.create({ url: chrome.runtime.getURL("clipboard.html") });
  }
});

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
});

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

  const screenshot = await chrome.tabs.captureVisibleTab(tab.windowId, {
    format: "png"
  });
  const pending = await prepareLocalImageUpload("capture");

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
