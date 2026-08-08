(() => {
  const isChineseUi = chrome.i18n?.getUILanguage?.()?.toLowerCase().startsWith("zh") ?? true;
  const bilingual = (zh, en) => isChineseUi ? zh : en;
  const HASH_PREFIX = "#amazon-image-search-upload=";
  const ONLINE_HASH_PREFIX = "#amazon-image-search-online=";
  const CHECK_TIMEOUT_MS = 20000;
  const hasLocalUpload = location.hash.startsWith(HASH_PREFIX);
  const hasOnlineCheck = location.hash.startsWith(ONLINE_HASH_PREFIX);
  const onlineImageUrl = hasOnlineCheck
    ? decodeURIComponent(location.hash.slice(ONLINE_HASH_PREFIX.length))
    : "";
  if (!hasLocalUpload && !hasOnlineCheck) return;

  const uploadId = hasLocalUpload
    ? decodeURIComponent(location.hash.slice(HASH_PREFIX.length))
    : "";
  const storageKey = uploadId ? `pendingUpload:${uploadId}` : "";
  let uploadRecord;

  const operation = hasLocalUpload ? startLocalUpload() : checkOnlineSearch();
  operation.catch((error) => {
    showStatus(`${bilingual("Amazon 搜图检测失败：", "Amazon image-search check failed: ")}${error?.message || bilingual("请重新操作。", "Try again.")}`, true);
  });

  async function startLocalUpload() {
    await waitForDocumentRoot();
    showStatus(bilingual("已收到图片，正在准备 Amazon 搜图…", "Image received. Preparing the Amazon image search…"));
    uploadRecord = await waitForPreparedImage();
    if (!uploadRecord) return;

    const deadline = Date.now() + CHECK_TIMEOUT_MS;
    let clickedUploadControl = false;

    while (Date.now() < deadline) {
      const blocker = findAmazonFailure();
      if (blocker) {
        showStatus(`${bilingual("图片交接失败：", "Image handoff failed: ")}${blocker}`, true);
        return;
      }

      const input = findFileInput();
      if (input) {
        try {
          const initialUrl = location.href;
          await attachImage(input, uploadRecord.dataUrl);
          if (input.files?.length !== 1) {
            showStatus(
              bilingual("图片交接失败：浏览器未能把图片写入 Amazon 上传控件。", "Image handoff failed: the browser could not write the image to Amazon's upload control."),
              true
            );
            return;
          }

          showStatus(bilingual("图片已写入 Amazon，正在确认是否开始搜索…", "Image sent to Amazon. Confirming that the search starts…"));
          const outcome = await waitForSearchOutcome(input, initialUrl);
          if (!outcome.ok) {
            showStatus(`${bilingual("图片交接失败：", "Image handoff failed: ")}${outcome.reason}`, true);
            return;
          }

          await chrome.storage.local.remove(storageKey);
          if (location.hash.startsWith(HASH_PREFIX)) {
            history.replaceState(null, "", location.pathname + location.search);
          }
          showStatus(bilingual("Amazon 已接收图片并开始搜索。", "Amazon accepted the image and started searching."));
          window.setTimeout(removeStatus, 3000);
          return;
        } catch (error) {
          showStatus(`${bilingual("图片交接失败：", "Image handoff failed: ")}${error.message}`, true);
          return;
        }
      }

      if (!clickedUploadControl) {
        clickedUploadControl = clickLikelyUploadControl();
      }
      await waitForDomChange(250);
    }

    showStatus(
      bilingual("图片交接失败：20 秒内未找到 Amazon 图片上传控件，页面结构或网址可能已改变。", "Image handoff failed: Amazon's upload control was not found within 20 seconds. The page structure or URL may have changed."),
      true
    );
  }

  async function checkOnlineSearch() {
    await waitForDocumentRoot();
    if (!isAmazonImageUrl(onlineImageUrl)) {
      showStatus(
        bilingual("在线图片检测失败：在线 URL 搜索只允许使用 Amazon 图片 CDN 地址。", "Online-image check failed: URL search is allowed only for Amazon image CDN addresses."),
        true
      );
      return;
    }

    showStatus(bilingual("正在确认 Amazon 是否读取在线图片…", "Confirming that Amazon reads the online image…"));
    const deadline = Date.now() + CHECK_TIMEOUT_MS;
    let sawUploadSurface = false;

    while (Date.now() < deadline) {
      const blocker = findAmazonFailure();
      if (blocker) {
        showStatus(`${bilingual("在线图片搜索失败：", "Online-image search failed: ")}${blocker}`, true);
        return;
      }
      if (hasSearchResults()) {
        if (location.hash.startsWith(ONLINE_HASH_PREFIX)) {
          history.replaceState(null, "", location.pathname + location.search);
        }
        showStatus(bilingual("Amazon 已读取在线图片并显示搜索结果。", "Amazon read the online image and displayed search results."));
        window.setTimeout(removeStatus, 3000);
        return;
      }
      if (findFileInput() || hasUploadControl()) sawUploadSurface = true;
      await waitForDomChange(300);
    }

    showStatus(
      sawUploadSurface
        ? bilingual("在线图片搜索失败：Amazon 未读取图片网址，20 秒后仍停留在上传界面。", "Online-image search failed: Amazon did not read the image URL and remained on the upload screen after 20 seconds.")
        : bilingual("在线图片搜索失败：20 秒内既未检测到搜索结果，也未找到 Amazon 上传入口，页面网址或结构可能已改变。", "Online-image search failed: no results or upload entry appeared within 20 seconds. The page URL or structure may have changed."),
      true
    );
  }

  async function waitForPreparedImage() {
    const deadline = Date.now() + CHECK_TIMEOUT_MS;
    while (Date.now() < deadline) {
      const stored = await chrome.storage.local.get(storageKey);
      const record = stored[storageKey];

      if (!record) {
        showStatus(bilingual("没有找到待搜索的图片，请重新操作。", "No pending image was found. Try again."), true);
        return null;
      }
      if (record.state === "error") {
        showStatus(`${bilingual("图片处理失败：", "Image processing failed: ")}${record.error || bilingual("请重新操作。", "Try again.")}`, true);
        return null;
      }
      if (record.dataUrl) {
        showStatus(bilingual("图片准备完成，正在交给 Amazon…", "Image ready. Sending it to Amazon…"));
        return record;
      }

      await waitForStorageChange(300);
    }

    showStatus(bilingual("图片处理超时，请重新操作。", "Image processing timed out. Try again."), true);
    return null;
  }

  function findFileInput() {
    const inputs = [...document.querySelectorAll('input[type="file"]')]
      .filter((input) => !input.disabled);
    const imageInput = inputs.find((input) => /image/i.test(input.accept || ""));
    if (imageInput) return imageInput;
    return inputs.length === 1 ? inputs[0] : null;
  }

  function hasUploadControl() {
    const matcher = /(upload|photo|image|camera|上传|图片|照片|相机)/i;
    return [...document.querySelectorAll('button, [role="button"], label')].some(
      (element) =>
        element.id !== "ais-amazon-upload-status" &&
        matcher.test(
          [element.textContent, element.getAttribute("aria-label")]
            .filter(Boolean)
            .join(" ")
        )
    );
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

  async function waitForSearchOutcome(input, initialUrl) {
    const deadline = Date.now() + CHECK_TIMEOUT_MS;
    while (Date.now() < deadline) {
      const blocker = findAmazonFailure();
      if (blocker) return { ok: false, reason: blocker };
      if (
        location.href !== initialUrl ||
        !input.isConnected ||
        hasSearchResults()
      ) {
        return { ok: true };
      }
      await waitForDomChange(300);
    }

    return {
      ok: false,
      reason:
        bilingual("图片已经写入上传控件，但 Amazon 在 20 秒内没有开始搜索，上传接口或页面事件可能已改变。", "The image was written to the upload control, but Amazon did not start searching within 20 seconds. Its upload interface or page events may have changed.")
    };
  }

  function hasSearchResults() {
    if (document.querySelector('[data-asin]:not([data-asin=""])')) return true;
    return Boolean(
      document.querySelector('a[href*="/dp/"], a[href*="/gp/product/"]')
    );
  }

  function findAmazonFailure() {
    if (
      document.querySelector(
        'form[action*="validateCaptcha"], input[name="cvf_captcha_input"]'
      )
    ) {
      return bilingual("Amazon 要求完成人机验证，请完成验证后重新搜图。", "Amazon requires human verification. Complete it, then search again.");
    }

    const matcher =
      /(upload failed|could not upload|unable to upload|unsupported (file|image)|file too large|try again|上传失败|无法上传|不支持的.*(文件|图片)|文件过大|请重试)/i;
    const candidates = document.querySelectorAll(
      '.a-alert-error, [role="alert"], [aria-live="assertive"]'
    );
    for (const element of candidates) {
      if (element.id === "ais-amazon-upload-status") continue;
      if (!element.getClientRects().length) continue;
      const text = (element.textContent || "").replace(/\s+/g, " ").trim();
      if (text && matcher.test(text)) {
        return `${bilingual("Amazon 返回错误：", "Amazon returned an error: ")}${text.slice(0, 180)}`;
      }
    }
    return "";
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
