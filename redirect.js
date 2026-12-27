const parameters = new URLSearchParams(location.search);
const target = parameters.get("target");
let parsed;

try {
  parsed = new URL(target);
} catch {
  parsed = null;
}

if (parsed?.protocol === "https:" && SEARCH_HOSTS.has(parsed.hostname) && parsed.pathname === "/stylesnap") {
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => location.replace(parsed.href));
  });
} else {
  document.querySelector("h1").textContent =
    chrome.i18n.getMessage("invalidRedirectHeading") || "跳转地址无效";
  document.querySelector("p").textContent =
    chrome.i18n.getMessage("invalidRedirectMessage") || "请关闭此页面并重新操作。";
  document.querySelector(".spinner").hidden = true;
}
