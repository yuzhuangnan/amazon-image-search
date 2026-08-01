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
    }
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

installedListener();
assert.equal(createdMenus.length, 3);
assert.deepEqual(
  createdMenus.map((menu) => menu.id),
  [
    "amazon-search-image-url",
    "amazon-search-capture",
    "amazon-search-clipboard"
  ]
);

await clickedListener(
  {
    menuItemId: "amazon-search-image-url",
    srcUrl: "https://m.media-amazon.com/images/I/71MC+ukmrfL.jpg"
  },
  {}
);
assert.equal(
  openedTabs.at(-1).url,
  "chrome-extension://test/redirect.html?target=" +
    encodeURIComponent(
      "https://www.amazon.com/stylesnap?q=" +
        encodeURIComponent(
          "https://m.media-amazon.com/images/I/71MC+ukmrfL.jpg"
        )
    )
);

await clickedListener(
  {
    menuItemId: "amazon-search-image-url",
    srcUrl: "https://example.com/protected-image.jpg",
    frameId: 0
  },
  { id: 7, url: "https://example.com/product", windowId: 2 }
);
assert.equal(typeof executedScripts.at(-1).func, "function");
assert.equal(
  openedTabs.at(-1).url,
  "chrome-extension://test/redirect.html?target=" +
    encodeURIComponent(
      "https://www.amazon.com/stylesnap?q=" +
        encodeURIComponent("https://example.com/protected-image.jpg")
    )
);

await clickedListener(
  { menuItemId: "amazon-search-capture" },
  { id: 8, url: "https://example.com", windowId: 2 }
);
assert.equal(insertedCss.at(-1).files[0], "capture.css");
assert.equal(executedScripts.at(-1).files[0], "capture.js");

await clickedListener({ menuItemId: "amazon-search-clipboard" }, {});
assert.equal(
  openedTabs.at(-1).url,
  "chrome-extension://test/clipboard.html"
);

console.log("All background tests passed.");
