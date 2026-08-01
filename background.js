const MENU_ID = "search-image-with-amazon-stylesnap";
const MENU_TITLE = "在 Amazon 找相似商品";
const STYLESNAP_URL = "https://www.amazon.com/stylesnap?q=";

function createContextMenu() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_ID,
      title: MENU_TITLE,
      contexts: ["image"]
    });
  });
}

chrome.runtime.onInstalled.addListener(createContextMenu);
chrome.runtime.onStartup.addListener(createContextMenu);

chrome.contextMenus.onClicked.addListener((info) => {
  if (info.menuItemId !== MENU_ID) {
    return;
  }

  const imageUrl = info.srcUrl;

  if (!imageUrl) {
    openErrorPage("没有取得这张图片的网址。");
    return;
  }

  let parsedUrl;

  try {
    parsedUrl = new URL(imageUrl);
  } catch {
    openErrorPage("这张图片的网址无效。");
    return;
  }

  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    openErrorPage(
      "V1 仅支持具有公开 http/https 网址的图片，暂不支持网页内嵌图片或本地图片。"
    );
    return;
  }

  const searchUrl = STYLESNAP_URL + encodeURIComponent(parsedUrl.href);
  chrome.tabs.create({ url: searchUrl });
});

function openErrorPage(message) {
  const errorUrl =
    chrome.runtime.getURL("error.html") +
    "?message=" +
    encodeURIComponent(message);

  chrome.tabs.create({ url: errorUrl });
}
