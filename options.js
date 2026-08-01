const checkbox = document.getElementById("contextMenuEnabled");
const status = document.getElementById("status");

chrome.storage.local.get({ contextMenuEnabled: true }, (settings) => {
  checkbox.checked = settings.contextMenuEnabled;
});

checkbox.addEventListener("change", async () => {
  await chrome.storage.local.set({ contextMenuEnabled: checkbox.checked });
  status.textContent = checkbox.checked ? "智能右键已开启" : "智能右键已关闭";
  setTimeout(() => { status.textContent = ""; }, 1600);
});

document.getElementById("openShortcuts").addEventListener("click", () => {
  chrome.tabs.create({ url: "chrome://extensions/shortcuts" });
});
