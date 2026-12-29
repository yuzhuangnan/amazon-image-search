const MAX_INPUT_BYTES = 25 * 1024 * 1024;
const MAX_IMAGE_SIDE = 2500;
const MAX_OUTPUT_BYTES = 10 * 1024 * 1024;

const supportedImage = type => /^image\/(png|jpeg|webp|gif)$/i.test(type);

function multipleImagesError() {
  return new Error(bilingual("检测到多张图片，未发送。请一次只选择或复制一张图片。",
    "Multiple images detected. Nothing was sent. Select or copy just one image."));
}

async function singleClipboardImage() {
  let items;
  try {
    items = await navigator.clipboard.read();
  } catch (error) {
    if (error.name === "NotFoundError") return null;
    throw new Error(bilingual("无法读取剪贴板，请允许访问后重试或在弹窗中粘贴图片。",
      "Can't read the clipboard. Allow access and retry, or paste an image in the popup."));
  }
  // Multiple representations of one ClipboardItem still describe one image.
  const images = items.filter(item => item.types.some(type => /^image\//i.test(type)));
  if (!images.length) return null;
  if (images.length > 1) throw multipleImagesError();
  const type = images[0].types.find(supportedImage);
  if (!type) throw new Error(bilingual("请复制 PNG、JPEG、WebP 或 GIF 图片。",
    "Copy a PNG, JPEG, WebP or GIF image."));
  return images[0].getType(type);
}

function checkImageSize(blob) {
  if (blob.size > MAX_INPUT_BYTES) {
    throw new Error(bilingual("图片超过 25 MB，请先缩小图片或改用框选截图。", "The image exceeds 25 MB. Resize it or use area capture."));
  }

}

async function normalizeImage(blob) {
  checkImageSize(blob);
  const objectUrl = URL.createObjectURL(blob);
  const image = new Image();
  try {
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error(bilingual("无法解码图片。", "The image could not be decoded.")));
      image.src = objectUrl;
    });

    if (!image.naturalWidth || !image.naturalHeight) {
      throw new Error(bilingual("图片尺寸无效。", "The image has invalid dimensions."));
    }
    return await encodeSelection(image, {x:0, y:0, width:image.naturalWidth, height:image.naturalHeight});
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function encodeSelection(image, {x,y,width,height}) {
    const scale = Math.min(
      1,
      MAX_IMAGE_SIDE / Math.max(width, height)
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error(bilingual("浏览器无法创建图片处理画布。", "The browser could not create an image-processing canvas."));
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, x,y,width,height, 0,0,canvas.width,canvas.height);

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
}


function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error(bilingual("无法读取这张图片。", "Unable to read this image.")));
    reader.readAsDataURL(blob);
  });
}
