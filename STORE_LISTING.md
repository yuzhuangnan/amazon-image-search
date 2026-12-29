# Chrome / Edge 插件商店上架资料（中英文）

源码基线：V3.5.0。文档同步：2026-12-29。后台两种语言须分别保存；本文件不代表已发布。

## 简体中文 / Chinese (Simplified)

## 名称

图片找同款 for Amazon

## 简短说明

右键、框选、粘贴或选择本地图片，在 8 个 Amazon 站点查找相似商品。

## 详细说明

看到想找的商品图片，无需先下载保存。

主要功能：

- 点击工具栏图标，选择、拖入或粘贴一张 PNG、JPEG、WebP 或 GIF 图片（不超过 25 MB），默认直接搜图。可先开启「预览与裁剪」，移动或缩放选区，确认后只发送选区；

- 在允许扩展访问的普通网页图片上右键，选择“在 Amazon 找相似商品”；
- 仅对 Amazon 图片 CDN 使用规范化原图网址搜索；
- 对站外、防盗链、Blob、Data URL 或登录后图片自动截图并搜索；
- 支持手动框选网页可见区域；
- 复制一张图片即可搜图。浏览器返回多张图片时会提示重试，不发送任何一张；
- 识别 23 个 Amazon 来源站，支持美国、英国、德国、法国、意大利、西班牙、日本、印度搜图。其他 Amazon 站点需手动选择目标站；取消不发送，单次选择不改默认设置；
- 尝试观察结果或错误，状态提示可关闭；在线确认超时关闭提示，不自动判为搜索失败，也不自动截图回退；
- 图片不经过开发者服务器或第三方图床。

使用前请确保可以正常访问目标 Amazon 国家站的图片搜索页面。搜索结果、可用地区和处理
速度由 Amazon 提供，可能因账号、地区或页面调整而变化。

本扩展不是 Amazon 官方产品，也不受 Amazon 赞助或认可。

## 单一用途说明

在用户主动触发时，将其选择的网页图片、网页截图、本地文件或剪贴板图片交给 Amazon
StyleSnap，以查找相似商品。

## 权限说明

- `contextMenus`：在网页右键菜单中显示三种搜图入口。
- `activeTab`：仅在用户主动触发后访问当前标签页，用于定位或框选图片。
- `alarms`：安排清理超过保留时间的临时图片记录。
- `scripting`：在当前标签页临时显示站点选择、定位图片或框选截图。
- `clipboardRead`：仅在用户主动调用剪贴板搜索后读取图片。
- `storage`：临时保存图片与任务，并保存首选和最近国家站域名；这些设置不同于检测历史。
- `unlimitedStorage`：避免较大截图或短时间连续处理图片时超过本地存储限额；
  临时图片会在成功交接后删除，异常残留会安排在约 30 分钟时清理。浏览器
  关闭或休眠时会在恢复运行后补做。
- 支持的 Amazon 国家站：在选定的搜索目标站中，把用户选择
  的本地图片交给 Amazon 上传控件并检测是否开始搜索。

## 数据披露建议

如控制台询问是否处理网站内容，选择“是”。网页图片、用户主动框选的网页
可见区域和为定位图片临时读取的网页内容均属于网站内容。本地文件与剪贴板图片属于用户
主动提供的内容。

披露这些信息只用于完成用户主动发起的图片搜索，并会把 Amazon 图片 CDN 网址或图片
本身传输给 Amazon StyleSnap。图片不经过开发者自有服务器，但这不等于“不
处理数据”或“不向第三方传输”。

不得勾选出售数据、广告、营销、信用评估或与单一用途无关的用途。

远程代码：否。扩展不下载或执行远程 JavaScript。

隐私政策网址：

部署目标：<https://yuzhuangnan.github.io/amazon-image-search/>。提交前实际验证可公开访问；不能仅据本文件认定在线有效。政策源文见 [中文](PRIVACY.md) / [English](PRIVACY_EN.md)。

## 审核测试说明

1. 在普通 HTTPS 网页打开弹窗选择、粘贴或拖入一张图片。加拿大站应先要求手选，取消不发送。
2. 在一张图片上右键，选择“在 Amazon 找相似商品”。
3. 扩展打开目标国家站并交接图片；以 Amazon 实际结果为准，不保证服务在所有环境可用。
4. 右键页面空白处可测试“截图并在 Amazon 找相似”，框选后点击“确认并搜索”。
5. 复制一张图片后可测试“读取剪贴板图片并在 Amazon 找相似”。
6. 在 `chrome://extensions/shortcuts` 中可为三个功能自行设置快捷键；默认均为空。
7. Edge 使用 `edge://extensions/shortcuts`；另核对站点设置和提示关闭。在线检查超时不代表确定失败。

不需要开发者提供测试账号。部分地区可能需要审核人员自行登录 Amazon。

---

## English

### Name

Find Similar Images for Amazon

### Short description

Right-click, capture, paste or choose a local image to find similar products on one of eight Amazon marketplaces.

### Detailed description

Find similar products without downloading the source image first.

Main features:

- Choose, drop or paste a single PNG, JPEG, WebP or GIF up to 25 MB in the toolbar popup to search immediately by default. Enable Preview & crop first to move or resize a selection and send only the confirmed region.

- Right-click an image on a regular webpage that allows extension access and choose “Find similar products on Amazon”.
- Use a public image URL only when the image is hosted on an Amazon image CDN.
- Capture and upload visible pixels locally for other third-party, protected, Blob, Data URL, or sign-in-only images.
- Manually select any visible page area.
- Search with one copied image. If the browser returns multiple images, none are sent and you can retry.
- Images do not pass through the developer's server or a third-party image host.
- Attempt to observe results or errors after a user-initiated search. Notices can be dismissed. An online check timeout is inconclusive, not a confirmed failure, and does not trigger automatic capture fallback.
- Recognize 23 Amazon sites. Search in the US, UK, Germany, France, Italy, Spain, Japan and India. Other Amazon sites require a manual choice. Cancel to send nothing. One-time selections leave defaults unchanged.

Amazon StyleSnap controls results, regional availability, and processing speed. The experience can change with account, region, or Amazon page updates.

This extension is not an official Amazon product and is not sponsored or endorsed by Amazon.

### Single purpose

After an explicit user action, send the selected webpage image, visible page capture, local file or clipboard image to Amazon StyleSnap to find similar products.

### Permission summary

- `contextMenus`: show the three image-search actions.
- `activeTab` and `scripting`: locate an image or display the site picker or area-selection overlay only after a user action.
- `clipboardRead`: read an image only after the user selects clipboard search.
- `storage` and `unlimitedStorage`: temporarily retain a local image during the Amazon handoff; successful handoffs are deleted and interrupted records are scheduled for cleanup after about 30 minutes.
- `storage` also retains preferred and recent marketplace domains locally, separately from temporary search tasks; no diagnostic history is maintained.
- `alarms`: schedule cleanup of interrupted temporary-image records.
- Supported Amazon marketplaces: hand the local image to the selected destination and detect whether processing starts.

### Privacy disclosure

The extension processes website content, selected files and clipboard images only to complete a user-initiated image search. An Amazon CDN image URL or the image itself is transmitted to Amazon StyleSnap. No image passes through a developer-operated server. Data is not sold or used for advertising, marketing, credit assessment, or unrelated purposes. The extension does not download or execute remote JavaScript.

Privacy policy:

Deployment target: <https://yuzhuangnan.github.io/amazon-image-search/>. Verify public access before submission; this document does not establish deployment success. Sources: [English](PRIVACY_EN.md) / [中文](PRIVACY.md).

### Reviewer instructions

1. On a regular HTTPS page, choose, paste or drop one image in the popup. On Amazon.ca, expect a manual choice first. Cancel to send nothing.
2. Right-click an image and choose “Find similar products on Amazon”.
3. The extension opens Amazon StyleSnap and hands off the image.
4. Right-click a blank page area to test “Capture an area and search Amazon”, then select “Confirm and search”.
5. Copy an image to test “Search Amazon with a clipboard image”.
6. Optional shortcuts for all three features can be assigned at `chrome://extensions/shortcuts`; none are assigned by default.
7. In Edge use `edge://extensions/shortcuts`. Also verify marketplace settings and notice dismissal. Online check timeouts are inconclusive, not proof of failure.

No developer test account is required. Reviewers in some regions may need to sign in to Amazon themselves.
