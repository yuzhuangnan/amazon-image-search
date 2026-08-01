const message = document.getElementById("message");
const retry = document.getElementById("retry");
const spinner = document.querySelector(".spinner");
const params = new URLSearchParams(location.search);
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
  message.textContent = "读取成功后将自动跳转到 Amazon。";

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

    const dataUrl = await blobToDataUrl(imageBlob);
    const response = await chrome.runtime.sendMessage({
      type: "QUEUE_LOCAL_IMAGE",
      source: "clipboard",
      dataUrl
    });

    if (!response?.ok) {
      throw new Error(response?.error || "图片处理失败。");
    }
  } catch (error) {
    if (fallback && (error?.name === "NotFoundError" ||
        /没有图片|not found/i.test(error?.message || ""))) {
      return runFallback();
    }
    spinner.hidden = true;
    message.textContent =
      error.message || "无法读取剪贴板，请允许浏览器读取剪贴板后重试。";
    retry.hidden = false;
  }
}

async function runFallback() {
  if (!fallback) {
    spinner.hidden = true;
    message.textContent = "剪贴板中没有图片。请先复制一张图片，再重新尝试。";
    retry.hidden = false;
    return;
  }
  message.textContent = fallback?.srcUrl
    ? "剪贴板没有图片，正在搜索右键图片…"
    : "剪贴板没有图片，正在启动截图工具…";
  const response = await chrome.runtime.sendMessage({
    type: "SMART_FALLBACK",
    fallback
  });
  if (!response?.ok) throw new Error(response?.error || "无法继续搜图。");
  window.close();
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("无法读取这张图片。"));
    reader.readAsDataURL(blob);
  });
}
