const message = document.getElementById("message");
const retry = document.getElementById("retry");
const spinner = document.querySelector(".spinner");
const params = new URLSearchParams(location.search);
const MAX_INPUT_BYTES = 25 * 1024 * 1024;
const MAX_IMAGE_SIDE = 2500;
const MAX_OUTPUT_BYTES = 10 * 1024 * 1024;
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

    const dataUrl = await normalizeImage(imageBlob);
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

async function normalizeImage(blob) {
  if (blob.size > MAX_INPUT_BYTES) {
    throw new Error("剪贴板图片超过 25 MB，请先缩小图片或改用框选截图。");
  }

  const objectUrl = URL.createObjectURL(blob);
  const image = new Image();
  try {
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error("无法解码剪贴板中的图片。"));
      image.src = objectUrl;
    });

    if (!image.naturalWidth || !image.naturalHeight) {
      throw new Error("剪贴板中的图片尺寸无效。");
    }
    const scale = Math.min(
      1,
      MAX_IMAGE_SIDE / Math.max(image.naturalWidth, image.naturalHeight)
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("浏览器无法创建图片处理画布。");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const output = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (value) => value ? resolve(value) : reject(new Error("图片压缩失败。")),
        "image/jpeg",
        0.9
      );
    });
    if (output.size > MAX_OUTPUT_BYTES) {
      throw new Error("图片处理后仍然过大，请先缩小图片或改用框选截图。");
    }
    return blobToDataUrl(output);
  } finally {
    URL.revokeObjectURL(objectUrl);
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
