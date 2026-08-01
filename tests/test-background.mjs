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
let messageListener;
let commandListener;
let storageChangedListener;
const createdMenus = [];
const openedTabs = [];
const executedScripts = [];
const insertedCss = [];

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
    onInstalled: { addListener(listener) { installedListener = listener; } },
    onStartup: { addListener(listener) { startupListener = listener; } },
    onMessage: { addListener(listener) { messageListener = listener; } },
    getURL(path) {
      return `chrome-extension://test/${path}`;
    }
  },
  tabs: {
    create(options) {
      openedTabs.push(options);
      return Promise.resolve();
    },
    update() {
      return Promise.resolve();
    },
    captureVisibleTab() {
      return Promise.resolve("data:image/png;base64,AAAA");
    },
    query() {
      return Promise.resolve([{ id: 9, windowId: 3, url: "https://example.com" }]);
    }
  },
  commands: {
    onCommand: { addListener(listener) { commandListener = listener; } }
  },
  scripting: {
    insertCSS(options) {
      insertedCss.push(options);
      return Promise.resolve();
    },
    executeScript(options) {
      executedScripts.push(options);
      if (options.func) return Promise.resolve([{ result: null }]);
      return Promise.resolve();
    }
  },
  storage: {
    onChanged: { addListener(listener) { storageChangedListener = listener; } },
    local: {
      set() { return Promise.resolve(); },
      get() { return Promise.resolve({}); },
      remove() { return Promise.resolve(); }
    }
  }
};

const context = {
  chrome,
  URL,
  encodeURIComponent,
  fetch,
  crypto,
  setTimeout,
  OffscreenCanvas: class {},
  createImageBitmap() {}
};
vm.runInNewContext(source, context);

assert.equal(typeof installedListener, "function");
assert.equal(typeof startupListener, "function");
assert.equal(typeof clickedListener, "function");
assert.equal(typeof messageListener, "function");
assert.equal(typeof commandListener, "function");
assert.equal(typeof storageChangedListener, "function");
assert.equal(typeof context.locateVisibleImage, "function");

context.location = { href: "https://example.com/product" };
context.window = { innerWidth: 1200, innerHeight: 800 };
context.getComputedStyle = () => ({ backgroundImage: "none" });
context.document = {
  images: [
    {
      currentSrc: "https://example.com/product.jpg",
      src: "https://example.com/product.jpg",
      getBoundingClientRect() {
        return {
          left: 100,
          top: 80,
          right: 700,
          bottom: 680
        };
      }
    }
  ],
  querySelectorAll() {
    return [];
  }
};
const located = context.locateVisibleImage(
  "https://example.com/product.jpg"
);
assert.equal(located.rect.width, 600);
assert.equal(located.rect.height, 600);

await installedListener();
assert.equal(createdMenus.length, 1);
assert.deepEqual(
  createdMenus.map((menu) => menu.id),
  ["amazon-smart-image-search"]
);

await clickedListener(
  {
    menuItemId: "amazon-smart-image-search",
    srcUrl: "https://m.media-amazon.com/images/I/71MC+ukmrfL.jpg"
  },
  { id: 7, windowId: 2, url: "https://example.com/product" }
);
assert.match(openedTabs.at(-1).url, /^chrome-extension:\/\/test\/clipboard\.html\?fallback=/);
const fallback = JSON.parse(decodeURIComponent(openedTabs.at(-1).url.split("fallback=")[1]));
assert.equal(fallback.srcUrl, "https://m.media-amazon.com/images/I/71MC+ukmrfL.jpg");

await commandListener("smart-image-search");
assert.match(openedTabs.at(-1).url, /^chrome-extension:\/\/test\/clipboard\.html\?fallback=/);
const shortcutFallback = JSON.parse(decodeURIComponent(openedTabs.at(-1).url.split("fallback=")[1]));
assert.equal(shortcutFallback.srcUrl, "");
assert.equal(shortcutFallback.tabId, 9);

console.log("All background tests passed.");
