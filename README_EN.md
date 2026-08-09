# Find Similar Images for Amazon

[简体中文](README.md) | [English](README_EN.md)

A desktop Chrome and Edge extension that finds similar products with Amazon StyleSnap. Start from a webpage image, select a visible screen area, or use an image from the clipboard—without downloading it first.

[![Version](https://img.shields.io/badge/version-3.3.0-blue)](https://github.com/yuzhuangnan/amazon-image-search/releases/latest)
[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-brightgreen)](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3)

> This extension is not an official Amazon product and is not sponsored or endorsed by Amazon. Amazon and StyleSnap are trademarks or service names of their respective owners.

## Features

- **Webpage image search:** Right-click a webpage image and find similar products with Amazon StyleSnap.
- **Area capture:** Select a visible product area on the current page and search with the captured pixels.
- **Clipboard search:** Search with an image the user explicitly copied or captured to the clipboard.
- **Custom shortcuts:** Assign a separate keyboard shortcut to each feature; none are assigned by default.
- **Local temporary processing:** Captures and clipboard images do not pass through the developer's server or a third-party image host.
- **Active failure detection:** Every search checks whether Amazon accepted the image and started searching. A specific reason is shown for the current failure; no status history is stored.
- **Marketplace-aware search:** Actions on an Amazon page stay on that marketplace. Searches from other sites can use the recent marketplace automatically or a fixed marketplace selected in extension settings.

## How it works

- Only Amazon image CDN URLs use direct online-image search.
- Other third-party images, including protected, `blob:`, `data:`, signed, or sign-in-only images, are captured locally and uploaded.
- If the extension cannot locate a third-party image—or encounters a cross-origin iframe, canvas, or video—it starts manual area capture instead of sending the third-party URL to Amazon.
- Captures and clipboard images are stored temporarily in extension-local storage, deleted after handoff, and scheduled for cleanup after about 30 minutes if an error interrupts the flow.

The target is chosen in this order: the current Amazon page, a marketplace fixed in settings, the most recently used Amazon marketplace, and the browser region. The US store is the final fallback. Open **Extension options** from the browser's extension manager to change this behavior. Search entry points can differ between marketplaces, so the extension reports a failure instead of silently switching stores.

## Install from a browser store

- [Chrome Web Store: Image Search for Amazon](https://chromewebstore.google.com/detail/mdblocedlglimbgfngdmoahedmpmhplb)
- Microsoft Edge Add-ons: the current submission is still under review, so Microsoft has not issued a public listing URL yet. This README will link it after approval (Store ID: `0RDCKCX9C6W2`).

Store installations update automatically after a new version is approved. To test the newest release immediately, use the GitHub package below.

## Install the release package

1. Download the latest stable package from [GitHub Releases](https://github.com/yuzhuangnan/amazon-image-search/releases/latest).
2. Extract the ZIP.
3. Open `chrome://extensions/` in Chrome or `edge://extensions/` in Edge.
4. Turn on **Developer mode**.
5. Select **Load unpacked**.
6. Choose the extracted folder that contains `manifest.json`.

Disable or remove an older unpacked version first to avoid duplicate context-menu entries.

## Use

### Search a webpage image

Right-click a product image and choose **Find similar products on Amazon**. Amazon CDN images use their public URL; other images are captured locally. If automatic image location fails, manual area capture starts.

### Capture a visible area

Right-click a regular webpage, choose **Capture an area and search Amazon**, drag over the visible area, then select **Confirm and search**. Press `Esc` or select **Cancel** to exit.

### Search a clipboard image

Copy an image or take a system screenshot, right-click a regular webpage, then choose **Search Amazon with a clipboard image**. Allow clipboard access when the browser asks. Images over 25 MB are rejected; supported images are resized locally so their longest side is at most 2500 pixels.

### Keyboard shortcuts

- Chrome: `chrome://extensions/shortcuts`
- Edge: `edge://extensions/shortcuts`

## Compatibility and limitations

- Supports desktop Chromium browsers with Manifest V3, conservatively Chrome and Edge 109 or later.
- Does not support Firefox, Safari, mobile browsers, or internal browser pages such as `chrome://` pages.
- Amazon StyleSnap controls results, regional availability, and processing speed. Amazon page or interface changes may temporarily break automatic handoff.
- Cross-origin iframes, canvases, and video frames may require manual area capture.

## Permissions and privacy

The extension processes an image only after a user activates a context-menu item or keyboard shortcut. It does not collect browsing history, passwords, cookies, payment information, or personal profiles; it has no advertising and does not sell user data. See the [Privacy Policy](PRIVACY.md) for details.

## Documentation and feedback

- [Changelog](CHANGELOG.md)
- [Privacy Policy](PRIVACY.md)
- [Bilingual store listing copy](STORE_LISTING.md)
- [Publishing Guide](PUBLISHING_GUIDE.md)
- [GitHub Issues](https://github.com/yuzhuangnan/amazon-image-search/issues)
