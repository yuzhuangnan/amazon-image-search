const select = document.getElementById("marketplace");
const detail = document.getElementById("detail");
const status = document.getElementById("status");
const isChineseUi = chrome.i18n.getUILanguage().toLowerCase().startsWith("zh");
const text = (zh, en) => isChineseUi ? zh : en;

select.add(new Option(text("自动：最近使用或浏览器地区", "Automatic: recent site or browser region"), "auto"));
for (const [hostname, label] of AMAZON_MARKETPLACES) select.add(new Option(`${label} — ${hostname}`, hostname));

chrome.storage.local.get(["preferredAmazonMarketplace", "lastAmazonMarketplace"]).then((stored) => {
  select.value = normalizeAmazonMarketplace(stored.preferredAmazonMarketplace) || "auto";
  updateDetail(stored.lastAmazonMarketplace);
});

select.addEventListener("change", () => updateDetail());
document.getElementById("save").addEventListener("click", async () => {
  if (select.value === "auto") await chrome.storage.local.remove("preferredAmazonMarketplace");
  else await chrome.storage.local.set({ preferredAmazonMarketplace: select.value });
  status.textContent = chrome.i18n.getMessage("optionsSaved") || text("已保存。", "Saved.");
});

function updateDetail(lastMarketplace) {
  const selected = normalizeAmazonMarketplace(select.value);
  if (selected) {
    detail.textContent = text(`站外图片将发送到 ${selected}。`, `Images from other sites will be sent to ${selected}.`);
    return;
  }
  const recent = normalizeAmazonMarketplace(lastMarketplace);
  detail.textContent = recent
    ? text(`自动模式当前会使用最近站点 ${recent}。`, `Automatic mode currently uses the recent site ${recent}.`)
    : text("自动模式将按浏览器地区推断，无法判断时使用美国站。", "Automatic mode uses the browser region and falls back to the US store.");
}
