(() => {
  const msg = (key, fallback) => chrome.i18n.getMessage(key) || fallback;
  const marketplace = window.__aisCaptureSite;
  delete window.__aisCaptureSite;
  const ROOT_ID = "amazon-image-search-capture-root";
  window.__amazonImageSearchCaptureCleanup?.();
  window.__amazonImageSearchPickerCleanup?.();
  document.getElementById(ROOT_ID)?.remove();

  const root = document.createElement("div");
  root.id = ROOT_ID;
  root.innerHTML = `
    <div class="ais-capture-hint">${msg("captureHint", "拖动鼠标框选区域 · Esc 取消")}</div>
    <div class="ais-capture-selection" hidden></div>
    <div class="ais-capture-actions" hidden>
      <button type="button" data-action="cancel">${msg("cancel", "取消")}</button>
      <button type="button" data-action="confirm">${msg("confirmSearch", "确认并搜索")}</button>
    </div>
  `;
  document.documentElement.appendChild(root);

  const selection = root.querySelector(".ais-capture-selection");
  const actions = root.querySelector(".ais-capture-actions");
  let startX = 0;
  let startY = 0;
  let currentRect = null;
  let dragging = false;

  root.addEventListener("mousedown", (event) => {
    if (event.button !== 0 || event.target.closest("button")) return;
    dragging = true;
    actions.hidden = true;
    startX = event.clientX;
    startY = event.clientY;
    updateSelection(startX, startY, startX, startY);
    event.preventDefault();
  });

  root.addEventListener("mousemove", (event) => {
    if (!dragging) return;
    updateSelection(startX, startY, event.clientX, event.clientY);
  });

  root.addEventListener("mouseup", (event) => {
    if (!dragging) return;
    dragging = false;
    updateSelection(startX, startY, event.clientX, event.clientY);
    if (currentRect.width < 4 || currentRect.height < 4) {
      selection.hidden = true;
      return;
    }
    positionActions();
    actions.hidden = false;
  });

  root.addEventListener("click", (event) => {
    const action = event.target.closest("button")?.dataset.action;
    if (action === "cancel") {
      destroy();
    }
    if (action === "confirm" && currentRect) {
      const payload = {
        type: "CAPTURE_SELECTION",
          marketplace,
        rect: currentRect,
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight
        }
      };
      destroy();
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => chrome.runtime.sendMessage(payload));
      });
    }
  });

  document.addEventListener("keydown", onKeyDown, true);

  function updateSelection(x1, y1, x2, y2) {
    currentRect = {
      x: Math.min(x1, x2),
      y: Math.min(y1, y2),
      width: Math.abs(x2 - x1),
      height: Math.abs(y2 - y1)
    };
    Object.assign(selection.style, {
      left: `${currentRect.x}px`,
      top: `${currentRect.y}px`,
      width: `${currentRect.width}px`,
      height: `${currentRect.height}px`
    });
    selection.hidden = false;
  }

  function positionActions() {
    const width = 210;
    const left = Math.min(
      window.innerWidth - width - 12,
      Math.max(12, currentRect.x + currentRect.width - width)
    );
    const preferredTop = currentRect.y + currentRect.height + 10;
    const top =
      preferredTop + 48 < window.innerHeight
        ? preferredTop
        : Math.max(12, currentRect.y - 52);
    Object.assign(actions.style, {
      left: `${left}px`,
      top: `${top}px`
    });
  }

  function onKeyDown(event) {
    if (event.key === "Escape") destroy();
  }

  function destroy() {
    document.removeEventListener("keydown", onKeyDown, true);
    root.remove();
    if (window.__amazonImageSearchCaptureCleanup === destroy) {
      delete window.__amazonImageSearchCaptureCleanup;
    }
  }

  window.__amazonImageSearchCaptureCleanup = destroy;
})();
