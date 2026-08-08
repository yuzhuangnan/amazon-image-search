const params = new URLSearchParams(location.search);
document.getElementById("message").textContent =
  params.get("message") || chrome.i18n.getMessage("unknownError") || "发生了未知错误。";
