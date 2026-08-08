(() => {
  const msg = (key, fallback) => chrome.i18n.getMessage(key) || fallback;
  const HINT_ID = "amazon-image-search-picker-hint";
  window.__amazonImageSearchPickerCleanup?.();
  window.__amazonImageSearchCaptureCleanup?.();
  document.getElementById(HINT_ID)?.remove();
  document.querySelectorAll(".amazon-image-search-picker-target")
    .forEach((element) => element.classList.remove("amazon-image-search-picker-target"));

  const hint = document.createElement("div");
  hint.id = HINT_ID;
  hint.textContent = msg(
    "pickerHint",
    "点击要搜索的图片 · 点到非图片区域将进入框选 · Esc 取消"
  );
  document.documentElement.appendChild(hint);
  let target = null;
  const timeoutId = window.setTimeout(() => cleanup(), 30000);

  const findImage = (start) => {
    for (let element = start; element && element !== document.documentElement; element = element.parentElement) {
      if (element.matches?.("img, input[type=image], svg image")) return element;
      const background = getComputedStyle(element).backgroundImage;
      if (background && background !== "none" && /url\(/i.test(background)) return element;
    }
    return null;
  };

  const cleanup = () => {
    target?.classList.remove("amazon-image-search-picker-target");
    hint.remove();
    document.removeEventListener("mousemove", onMove, true);
    document.removeEventListener("click", onClick, true);
    document.removeEventListener("keydown", onKey, true);
    window.removeEventListener("blur", onWindowBlur, true);
    window.clearTimeout(timeoutId);
    if (window.__amazonImageSearchPickerCleanup === cleanup) {
      delete window.__amazonImageSearchPickerCleanup;
    }
  };

  const onMove = (event) => {
    const next = findImage(event.target);
    if (next === target) return;
    target?.classList.remove("amazon-image-search-picker-target");
    target = next;
    target?.classList.add("amazon-image-search-picker-target");
  };

  const onClick = (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    const image = findImage(event.target);
    if (!image) {
      cleanup();
      chrome.runtime.sendMessage({ type: "START_CAPTURE" });
      return;
    }
    const rect = image.getBoundingClientRect();
    cleanup();
    if (rect.width < 4 || rect.height < 4) {
      chrome.runtime.sendMessage({ type: "START_CAPTURE" });
      return;
    }
    chrome.runtime.sendMessage({
      type: "PICKED_IMAGE",
      rect: {
        x: Math.max(0, rect.left),
        y: Math.max(0, rect.top),
        width: Math.min(innerWidth, rect.right) - Math.max(0, rect.left),
        height: Math.min(innerHeight, rect.bottom) - Math.max(0, rect.top)
      },
      viewport: { width: innerWidth, height: innerHeight }
    });
  };

  const onKey = (event) => {
    if (event.key === "Escape") cleanup();
  };

  const onWindowBlur = () => {
    window.setTimeout(() => {
      if (document.activeElement?.tagName !== "IFRAME") return;
      cleanup();
      chrome.runtime.sendMessage({ type: "START_CAPTURE" });
    }, 0);
  };

  document.addEventListener("mousemove", onMove, true);
  document.addEventListener("click", onClick, true);
  document.addEventListener("keydown", onKey, true);
  window.addEventListener("blur", onWindowBlur, true);
  window.__amazonImageSearchPickerCleanup = cleanup;
})();
