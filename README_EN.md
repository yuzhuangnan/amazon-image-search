# Find Similar Images for Amazon

[简体中文](README.md) | [English](README_EN.md)

A desktop Chrome and Edge extension that finds similar products with Amazon StyleSnap. Start from a webpage image, select a visible screen area, or use an image from the clipboard—without downloading it first.

[![Version](https://img.shields.io/badge/version-3.5.0-blue)](https://github.com/yuzhuangnan/amazon-image-search/releases/latest)
[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-brightgreen)](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3)

> This extension is not an official Amazon product and is not sponsored or endorsed by Amazon. Amazon and StyleSnap are trademarks or service names of their respective owners.

## Quick start

Open the toolbar popup and check the destination. Choose, drop or paste (Ctrl / ⌘ + V) one PNG, JPEG, WebP or GIF file up to 25 MB. By default, the image is sent immediately to the selected Amazon site. Drop a file, not a URL.

### Search for one item in a photo

1. Enable **Preview & crop** before choosing, dropping or pasting an image or using Clipboard search. The preview stays on your device.
2. Drag to select, even from the gray margins. Drag inside to move or use a corner to resize. **Replace** or paste again to load another image and clear the selection.
3. **Search selection** sends only the crop. If the selection is invalid or too small, draw again or choose **Reset** to restore the full image. **Cancel** sends nothing.

Reopening the popup restores direct search. Webpage capture, context menus and shortcuts work as before.

## Features

- **Webpage image search:** Right-click a webpage image and find similar products with Amazon StyleSnap.
- **Area capture:** Select a visible product area on the current page and search with the captured pixels.
- **Clipboard search:** Search with an image the user explicitly copied or captured to the clipboard.
- **Custom shortcuts:** Assign a separate keyboard shortcut to each of the three context-menu actions; none are assigned by default.
- **Local temporary processing:** Local files, captures and clipboard images do not pass through the developer's server or a third-party image host.
- **Active result observation:** Each search attempts to observe results or errors. An online URL check timeout dismisses the notice and does not establish failure. Local upload errors include a reason. Notices can be dismissed; no diagnostic history is stored.
- **One-time selection:** Choosing a site in the popup does not change your default.

## How it works

- Only Amazon image CDN URLs use direct online-image search.
- Other third-party images, including protected, `blob:`, `data:`, signed, or sign-in-only images, are captured locally and uploaded.
- If the extension cannot locate a third-party image—or encounters a cross-origin iframe, canvas, or video—it starts manual area capture instead of sending the third-party URL to Amazon.
- Local files, captures and clipboard images are stored temporarily in extension-local storage, deleted after result confirmation, and scheduled for cleanup after about 30 minutes if an error interrupts the flow.

## Search destinations

The extension recognizes 23 Amazon sites. Search destinations are the US, UK, Germany, France, Italy, Spain, Japan and India.

On those eight sites, the current site is the default. On the other 15 (such as Canada), choose a destination before searching. Cancel to send nothing. Elsewhere, the extension uses your fixed preference, recent site or browser region, in that order. An unsupported preference or region requires manual selection. An unknown region defaults to the US. Change your default in Extension options. Online searches never automatically fall back to capture.

## Install from a browser store

- [Chrome Web Store: Find Similar Images for Amazon](https://chromewebstore.google.com/detail/mdblocedlglimbgfngdmoahedmpmhplb)
- [Microsoft Edge Add-ons: Find Similar Images for Amazon](https://microsoftedge.microsoft.com/addons/detail/ododnlnfecpbhohjnlpjdialjodhiefk)

Store installations update automatically after a new version is approved. To test the newest release immediately, use the GitHub package below.

## Install the release package

1. [Download the v3.5.0 stable ZIP](https://github.com/yuzhuangnan/amazon-image-search/releases/download/v3.5.0/amazon-image-search-v3.5.0-stable.zip).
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

If the browser returns multiple images, none are sent. Copy just one image and retry. Choose **Copy image**, not **Copy image address**.

Copy an image or take a system screenshot, right-click a regular webpage, then choose **Search Amazon with a clipboard image**. Allow clipboard access when the browser asks. Images over 25 MB are rejected; supported images are resized locally so their longest side is at most 2500 pixels.

### Keyboard shortcuts

- Chrome: `chrome://extensions/shortcuts`
- Edge: `edge://extensions/shortcuts`

## Compatibility and limitations

- Targets desktop Chrome and Edge with Manifest V3. Use a currently supported browser; no fixed minimum version is claimed without version-specific tests.
- Does not support Firefox, Safari, mobile browsers, or internal browser pages such as `chrome://` pages.
- Amazon StyleSnap controls results, regional availability, and processing speed. Amazon page or interface changes may temporarily break automatic handoff.
- Cross-origin iframes, canvases, and video frames may require manual area capture.

## Permissions and privacy

The extension processes an image only after a user activates the popup, a context-menu item or a keyboard shortcut. Images and task data may be stored temporarily; preferred and recent marketplace domains are retained locally as settings. It does not build browsing-history records or collect passwords, cookies, payment information, or personal profiles; it has no advertising and does not sell user data. See the [English Privacy Policy](PRIVACY_EN.md) or [中文隐私政策](PRIVACY.md).

## Documentation and feedback

- [Changelog](CHANGELOG.md)
- [Privacy Policy](PRIVACY_EN.md)
- [Bilingual store listing copy](STORE_LISTING.md)
- [Release automation and release history](AUTOMATION.md)
- [Publishing Guide](PUBLISHING_GUIDE.md)
- [Edge Publishing Guide](EDGE_PUBLISHING_GUIDE.md)
- [Store Submission Checklist](STORE_SUBMISSION_CHECKLIST.md)
- [GitHub Issues](https://github.com/yuzhuangnan/amazon-image-search/issues)
