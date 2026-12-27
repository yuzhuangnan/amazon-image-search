const select = document.getElementById("marketplace");
const detail = document.getElementById("detail");
const status = document.getElementById("status");
const isChineseUi = chrome.i18n.getUILanguage().toLowerCase().startsWith("zh");
const text = (zh, en) => isChineseUi ? zh : en;

select.add(new Option(text("自动：最近使用或浏览器地区", "Automatic: recent site or browser region"), "auto"));
for (const [hostname, label] of SEARCH_SITES) select.add(new Option(`${label} — ${hostname}`, hostname));
let recent;

chrome.storage.local.get(["preferredAmazonMarketplace", "lastAmazonMarketplace"]).then((stored) => {
  recent = stored.lastAmazonMarketplace;
  const preferred = normalizeAmazonMarketplace(stored.preferredAmazonMarketplace);
  if (preferred && !SEARCH_HOSTS.has(preferred)) {
    const invalid = new Option(text("请重新选择默认站点", "Choose a new default"), "");
    invalid.disabled = true;
    select.add(invalid);
    select.value = "";
    document.getElementById("save").disabled = true;
    detail.textContent = selectionHint(preferred, isChineseUi);
    return;
  }
  select.value = preferred || "auto";
  updateDetail();
});

select.addEventListener("change", () => updateDetail());
document.getElementById("save").addEventListener("click", async () => {
  if (select.value === "auto") await chrome.storage.local.remove("preferredAmazonMarketplace");
  else await chrome.storage.local.set({ preferredAmazonMarketplace: select.value });
  status.textContent = chrome.i18n.getMessage("optionsSaved") || text("已保存。", "Saved.");
});

function updateDetail() {
  document.getElementById("save").disabled = false;
  const selected = normalizeAmazonMarketplace(select.value);
  if (selected) {
    detail.textContent = text(`站外图片将发送到 ${selected}。`, `Images from other sites will be sent to ${selected}.`);
    return;
  }
  const target = searchCandidate("", {lastAmazonMarketplace: recent}, chrome.i18n.getUILanguage());
  detail.textContent = SEARCH_HOSTS.has(target)
    ? text(`自动模式当前会使用 ${target}。`, `Automatic mode currently uses ${target}.`)
    : selectionHint(target, isChineseUi);
}
