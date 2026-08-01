const MENU_IMAGE = "amazon-search-image";
const MENU_CAPTURE = "amazon-capture-search";
const MENU_CLIPBOARD = "amazon-clipboard-search";
const STYLESNAP_URL = "https://www.amazon.com/stylesnap";
const UPLOAD_HASH = "#amazon-image-search-upload=";
const MAX_IMAGE_SIDE = 2500;
const MAX_DATA_URL_LENGTH = 16 * 1024 * 1024;
const UPLOAD_TTL_MS = 30 * 60 * 1000;
const CLEANUP_ALARM = "amazon-image-search-cleanup";

function createContextMenus() {
  if (!chrome.contextMenus?.removeAll || !chrome.contextMenus?.create) return;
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
    runUserAction(() => searchAnyImage(info, tab), "图片搜索失败。");
  } else if (info.menuItemId === MENU_CAPTURE) {
    runUserAction(() => startCapture(tab), "无法启动截图工具。");
  } else if (info.menuItemId === MENU_CLIPBOARD) {
    runUserAction(openClipboardReader, "无法打开剪贴板读取页。");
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
        await openClipboardReader();
        return;
      }
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true
      });
      if (command === "search-page-image") await startImagePicker(tab);
      if (command === "capture-search") await startCapture(tab);
    }, "快捷键操作失败。");
  });
}

async function openClipboardReader() {
  await chrome.tabs.create({ url: chrome.runtime.getURL("clipboard.html") });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "CAPTURE_SELECTION") {
    captureSelection(message, sender.tab)
      .then(() => sendResponse({ ok: true }))
      .catch((error) => {
        openErrorPage(error.message || "截图失败。").catch(() => {});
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
        openErrorPage(error.message || "无法继续搜图。").catch(() => {});
        sendResponse({ ok: false, error: error.message });
      });
    return true;
  }

  if (message?.type === "PICKED_IMAGE") {
    captureRectAndSearch(message.rect, message.viewport, sender.tab, "shortcut-image")
      .then(() => sendResponse({ ok: true }))
      .catch((error) => {
        openErrorPage(error.message || "图片处理失败。").catch(() => {});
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
    await openErrorPage("这个页面不允许选择图片，请在普通网页中使用。");
    return;
  }
  try {
    await replaceInjectedCss(tab.id, "image-picker.css");
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["image-picker.js"]
    });
  } catch {
    await openErrorPage("无法在这个页面选择图片。浏览器设置页和扩展页不允许运行此功能。");
  }
}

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
    await searchPublicImage(imageUrl);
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

  // A rectangle reported by a cross-origin iframe is relative to that frame,
  // not the top-level screenshot. Avoid guessing or sending a possibly private
  // iframe URL to Amazon; let the user explicitly frame the visible pixels.
  if ((info.frameId ?? 0) !== 0) {
    await startCapture(tab);
    return;
  }

  if (isPublicImageUrl(imageUrl)) {
    await searchPublicImage(imageUrl);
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

async function searchPublicImage(imageUrl) {
  if (!imageUrl) {
    await openErrorPage("没有取得这张图片的网址。");
    return;
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(imageUrl);
  } catch {
    await openErrorPage("这张图片的网址无效。");
    return;
  }

  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    await openErrorPage("这张图片没有公开网址，请改用“截图并在 Amazon 找相似”。");
    return;
  }
  if (parsedUrl.username || parsedUrl.password) {
    await openErrorPage("图片网址包含登录凭据，为保护隐私，请改用截图搜索。");
    return;
  }

  const targetUrl = `${STYLESNAP_URL}?q=${encodeURIComponent(parsedUrl.href)}`;
  await chrome.tabs.create({
    url:
      chrome.runtime.getURL("redirect.html") +
      "?target=" +
      encodeURIComponent(targetUrl)
  });
}

async function startCapture(tab) {
  if (!tab?.id || !/^https?:/i.test(tab.url || "")) {
    await openErrorPage("这个页面不允许扩展截图，请在普通网页中使用。");
    return;
  }

  try {
    await replaceInjectedCss(tab.id, "capture.css");
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["capture.js"]
    });
  } catch {
    await openErrorPage("无法在这个页面开始截图。浏览器设置页和扩展页不允许被截图。");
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
    throw new Error("无法确定要截图的窗口。");
  }

  const { rect, viewport } = message;
  if (!rect || rect.width < 4 || rect.height < 4) {
    throw new Error("截图区域太小，请重新框选。");
  }

  await captureRectAndSearch(rect, viewport, tab, "capture");
}

async function captureRectAndSearch(rect, viewport, tab, source) {
  if (!tab?.id || !tab?.windowId) {
    throw new Error("无法确定要截图的窗口。");
  }

  validateCaptureGeometry(rect, viewport);
  const currentTab = await chrome.tabs.get(tab.id);
  if (
    !currentTab?.active ||
    currentTab.windowId !== tab.windowId ||
    (tab.url && currentTab.url !== tab.url)
  ) {
    throw new Error("原网页已不在前台。为避免截到其他标签页，请切回原网页后重试。");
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
    if (sourceWidth < 1 || sourceHeight < 1) {
      bitmap.close();
      throw new Error("框选区域已超出当前可见页面，请重新框选。");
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
      throw new Error("浏览器无法创建图片处理画布。");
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
    await failLocalImageUpload(pending, error.message || "截图处理失败。");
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
    throw new Error("截图区域数据无效，请重新框选。");
  }
  if (
    rect.width < 4 ||
    rect.height < 4 ||
    viewport.width < 1 ||
    viewport.height < 1
  ) {
    throw new Error("截图区域太小或页面尺寸无效，请重新框选。");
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
  if (dataUrl.length > MAX_DATA_URL_LENGTH) {
    throw new Error("图片处理后仍然过大，请先缩小图片或改用框选截图。");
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
  await cleanupOldUploads();
  const targetUrl = `${STYLESNAP_URL}${UPLOAD_HASH}${encodeURIComponent(id)}`;
  if (reuseTabId) {
    await chrome.tabs.update(reuseTabId, { url: targetUrl });
  } else {
    await chrome.tabs.create({ url: targetUrl });
  }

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
