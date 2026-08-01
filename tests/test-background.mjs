import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const source = fs.readFileSync(
  new URL("../background.js", import.meta.url),
  "utf8"
);

let installedListener;
let startupListener;
let clickedListener;
const createdMenus = [];
const openedTabs = [];

const chrome = {
  contextMenus: {
    removeAll(callback) {
      callback();
    },
    create(options) {
      createdMenus.push(options);
    },
    onClicked: {
      addListener(listener) {
        clickedListener = listener;
      }
    }
  },
  runtime: {
    onInstalled: {
      addListener(listener) {
        installedListener = listener;
      }
    },
    onStartup: {
      addListener(listener) {
        startupListener = listener;
      }
    },
    getURL(path) {
      return `chrome-extension://test/${path}`;
    }
  },
  tabs: {
    create(options) {
      openedTabs.push(options);
    }
  }
};

vm.runInNewContext(source, { chrome, URL, encodeURIComponent });

assert.equal(typeof installedListener, "function");
assert.equal(typeof startupListener, "function");
assert.equal(typeof clickedListener, "function");

installedListener();
assert.equal(createdMenus.length, 1);
assert.equal(createdMenus[0].id, "search-image-with-amazon-stylesnap");
assert.equal(createdMenus[0].title, "在 Amazon 找相似商品");
assert.equal(createdMenus[0].contexts.length, 1);
assert.equal(createdMenus[0].contexts[0], "image");

clickedListener({
  menuItemId: "search-image-with-amazon-stylesnap",
  srcUrl: "https://m.media-amazon.com/images/I/71MC+ukmrfL.jpg"
});

assert.equal(
  openedTabs.at(-1).url,
  "https://www.amazon.com/stylesnap?q=" +
    encodeURIComponent(
      "https://m.media-amazon.com/images/I/71MC+ukmrfL.jpg"
    )
);

clickedListener({
  menuItemId: "search-image-with-amazon-stylesnap",
  srcUrl: "data:image/png;base64,AAAA"
});

assert.match(openedTabs.at(-1).url, /^chrome-extension:\/\/test\/error\.html/);

console.log("All tests passed.");
