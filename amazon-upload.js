(() => {
  const HASH_PREFIX = "#amazon-image-search-upload=";
  if (!location.hash.startsWith(HASH_PREFIX)) return;

  const uploadId = decodeURIComponent(location.hash.slice(HASH_PREFIX.length));
  const storageKey = `pendingUpload:${uploadId}`;
  let uploadRecord;

  start().catch((error) => {
    showStatus(`图片交接失败：${error?.message || "请重新操作。"}`, true);
  });

  async function start() {
    await waitForDocumentRoot();
    showStatus("已收到图片，正在准备 Amazon 搜图…");
    uploadRecord = await waitForPreparedImage();
    if (!uploadRecord) return;

    const deadline = Date.now() + 20000;
    let clickedUploadControl = false;

    while (Date.now() < deadline) {
      const input = findFileInput();
      if (input) {
        try {
          await attachImage(input, uploadRecord.dataUrl);
          await chrome.storage.local.remove(storageKey);
          history.replaceState(null, "", location.pathname + location.search);
          showStatus("图片已交给 Amazon，正在搜索…");
          window.setTimeout(removeStatus, 3000);
          return;
        } catch (error) {
          showStatus(`图片交接失败：${error.message}`, true);
          return;
        }
      }

      if (!clickedUploadControl) {
        clickedUploadControl = clickLikelyUploadControl();
      }
      await waitForDomChange(250);
    }

    showStatus(
      "未找到 Amazon 的图片上传入口。Amazon 页面可能已改版，请稍后更新插件。",
      true
    );
  }

  async function waitForPreparedImage() {
    const deadline = Date.now() + 20000;
    while (Date.now() < deadline) {
      const stored = await chrome.storage.local.get(storageKey);
      const record = stored[storageKey];

      if (!record) {
        showStatus("没有找到待搜索的图片，请重新操作。", true);
        return null;
      }
      if (record.state === "error") {
        showStatus(`图片处理失败：${record.error || "请重新操作。"}`, true);
        return null;
      }
      if (record.dataUrl) {
        showStatus("图片准备完成，正在交给 Amazon…");
        return record;
      }

      await waitForStorageChange(300);
    }

    showStatus("图片处理超时，请重新操作。", true);
    return null;
  }

  function findFileInput() {
    const inputs = [...document.querySelectorAll('input[type="file"]')]
      .filter((input) => !input.disabled);
    const imageInput = inputs.find((input) => /image/i.test(input.accept || ""));
    if (imageInput) return imageInput;
    return inputs.length === 1 ? inputs[0] : null;
  }

  function clickLikelyUploadControl() {
    const candidates = [
      ...document.querySelectorAll(
        'button, [role="button"], label, [aria-label], [data-action]'
      )
    ];
    const matcher = /(upload|photo|image|camera|上传|图片|照片|相机)/i;
    const target = candidates.find((element) => {
      const text = [
        element.textContent,
        element.getAttribute("aria-label"),
        element.getAttribute("data-action"),
        element.getAttribute("title")
      ]
        .filter(Boolean)
        .join(" ");
      return matcher.test(text);
    });

    if (target) {
      target.click();
      return true;
    }
    return false;
  }

  async function attachImage(input, dataUrl) {
    const response = await fetch(dataUrl);
    const blob = await response.blob();
    const extension =
      blob.type === "image/png"
        ? "png"
        : blob.type === "image/webp"
          ? "webp"
          : blob.type === "image/gif"
            ? "gif"
            : "jpg";
    const file = new File([blob], `amazon-search-${Date.now()}.${extension}`, {
      type: blob.type || "image/jpeg"
    });
    const transfer = new DataTransfer();
    transfer.items.add(file);
    input.files = transfer.files;
    input.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    input.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
  }

  function showStatus(text, isError = false) {
    let status = document.getElementById("ais-amazon-upload-status");
    if (!status) {
      status = document.createElement("div");
      status.id = "ais-amazon-upload-status";
      (document.documentElement || document.body)?.appendChild(status);
    }
    status.textContent = text;
    status.dataset.error = String(isError);
  }

  function removeStatus() {
    document.getElementById("ais-amazon-upload-status")?.remove();
  }

  function waitForStorageChange(timeout) {
    return new Promise((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        chrome.storage.onChanged.removeListener(onChanged);
        resolve();
      };
      const onChanged = (changes, areaName) => {
        if (areaName === "local" && changes[storageKey]) finish();
      };
      chrome.storage.onChanged.addListener(onChanged);
      window.setTimeout(finish, timeout);
    });
  }

  function waitForDomChange(timeout) {
    return new Promise((resolve) => {
      if (!document.documentElement) {
        window.setTimeout(resolve, timeout);
        return;
      }
      let settled = false;
      const observer = new MutationObserver(finish);
      const timer = window.setTimeout(finish, timeout);

      function finish() {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        observer.disconnect();
        resolve();
      }

      observer.observe(document.documentElement, {
        childList: true,
        subtree: true
      });
    });
  }

  function waitForDocumentRoot() {
    if (document.documentElement) return Promise.resolve();
    return new Promise((resolve) => {
      const observer = new MutationObserver(() => {
        if (!document.documentElement) return;
        observer.disconnect();
        resolve();
      });
      observer.observe(document, { childList: true });
    });
  }
})();
