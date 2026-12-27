const message = document.getElementById("message");
const retry = document.getElementById("retry");
const spinner = document.querySelector(".spinner");
const params = new URLSearchParams(location.search);
const requestedMarketplace = params.get("marketplace");
const isChineseUi = chrome.i18n.getUILanguage().toLowerCase().startsWith("zh");
const bilingual = (zh, en) => isChineseUi ? zh : en;
let fallback = null;
try {
  fallback = JSON.parse(params.get("fallback") || "null");
} catch {
  fallback = null;
}

retry.addEventListener("click", readClipboardImage);
readClipboardImage();

async function readClipboardImage() {
  retry.hidden = true;
  spinner.hidden = false;
  message.textContent = chrome.i18n.getMessage("clipboardSuccessRedirect") || "读取成功后将自动跳转到 Amazon。";

  try {
    const items = await navigator.clipboard.read();
    let imageBlob = null;

    for (const item of items) {
      const imageType = item.types.find((type) => type.startsWith("image/"));
      if (imageType) {
        imageBlob = await item.getType(imageType);
        break;
      }
    }

    if (!imageBlob) return runFallback();

    const dataUrl = await normalizeImage(imageBlob);
    const response = await chrome.runtime.sendMessage({
      type: "QUEUE_LOCAL_IMAGE",
      source: "clipboard",
      dataUrl,
      marketplace: requestedMarketplace
    });

    if (!response?.ok) {
      throw new Error(response?.error || bilingual("图片处理失败。", "Image processing failed."));
    }
  } catch (error) {
    if (fallback && (error?.name === "NotFoundError" ||
        /没有图片|not found/i.test(error?.message || ""))) {
      return runFallback();
    }
    spinner.hidden = true;
    message.textContent =
      error.message || bilingual("无法读取剪贴板，请允许浏览器读取剪贴板后重试。", "Unable to read the clipboard. Allow clipboard access and try again.");
    retry.hidden = false;
  }
}

async function runFallback() {
  if (!fallback) {
    spinner.hidden = true;
    message.textContent = bilingual("剪贴板中没有图片。请先复制一张图片，再重新尝试。", "No image was found in the clipboard. Copy an image and try again.");
    retry.hidden = false;
    return;
  }
  message.textContent = fallback?.srcUrl
    ? bilingual("剪贴板没有图片，正在搜索右键图片…", "No clipboard image found. Searching with the right-clicked image…")
    : bilingual("剪贴板没有图片，正在启动截图工具…", "No clipboard image found. Starting the capture tool…");
  const response = await chrome.runtime.sendMessage({
    type: "SMART_FALLBACK",
    fallback
  });
  if (!response?.ok) throw new Error(response?.error || bilingual("无法继续搜图。", "Unable to continue the image search."));
  window.close();
}
