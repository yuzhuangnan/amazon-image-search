const message = document.getElementById("message");
const retry = document.getElementById("retry");
const spinner = document.querySelector(".spinner");
const params = new URLSearchParams(location.search);
const requestedMarketplace = params.get("marketplace");
const MAX_INPUT_BYTES = 25 * 1024 * 1024;
const MAX_IMAGE_SIDE = 2500;
const MAX_OUTPUT_BYTES = 10 * 1024 * 1024;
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

async function normalizeImage(blob) {
  if (blob.size > MAX_INPUT_BYTES) {
    throw new Error(bilingual("剪贴板图片超过 25 MB，请先缩小图片或改用框选截图。", "The clipboard image exceeds 25 MB. Resize it or use area capture."));
  }

  const objectUrl = URL.createObjectURL(blob);
  const image = new Image();
  try {
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error(bilingual("无法解码剪贴板中的图片。", "The clipboard image could not be decoded.")));
      image.src = objectUrl;
    });

    if (!image.naturalWidth || !image.naturalHeight) {
      throw new Error(bilingual("剪贴板中的图片尺寸无效。", "The clipboard image has invalid dimensions."));
    }
    const scale = Math.min(
      1,
      MAX_IMAGE_SIDE / Math.max(image.naturalWidth, image.naturalHeight)
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error(bilingual("浏览器无法创建图片处理画布。", "The browser could not create an image-processing canvas."));
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const output = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (value) => value ? resolve(value) : reject(new Error(bilingual("图片压缩失败。", "Image compression failed."))),
        "image/jpeg",
        0.9
      );
    });
    if (output.size > MAX_OUTPUT_BYTES) {
      throw new Error(bilingual("图片处理后仍然过大，请先缩小图片或改用框选截图。", "The processed image is still too large. Resize it or use area capture."));
    }
    return blobToDataUrl(output);
  } finally {
    URL.revokeObjectURL(objectUrl);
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

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error(bilingual("无法读取这张图片。", "Unable to read this image.")));
    reader.readAsDataURL(blob);
  });
}
