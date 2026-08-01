const params = new URLSearchParams(location.search);
document.getElementById("message").textContent =
  params.get("message") || "发生了未知错误。";
