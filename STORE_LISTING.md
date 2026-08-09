# Chrome / Edge 插件商店上架资料（中英文）

## 简体中文 / Chinese (Simplified)

## 名称

图片找同款 for Amazon

## 简短说明

右键搜索任意网页图片，也可截图或读取剪贴板图片，在 Amazon 查找相似商品。

## 详细说明

看到想找的商品图片，无需先下载保存。

主要功能：

- 在任意网页图片上右键，选择“在 Amazon 找相似商品”；
- 对 Amazon 图片使用原图网址快速搜索；
- 对站外、防盗链、Blob、Data URL 或登录后图片自动截图并搜索；
- 支持手动框选网页可见区域；
- 支持读取用户主动复制到剪贴板中的图片；
- 在 Amazon 页面触发时使用当前国家站，站外搜图可自动使用最近站点或固定站点；
- 图片不经过开发者服务器或第三方图床。

使用前请确保可以正常访问 Amazon.com StyleSnap。搜索结果、可用地区和处理
速度由 Amazon 提供，可能因账号、地区或页面调整而变化。

本扩展不是 Amazon 官方产品，也不受 Amazon 赞助或认可。

## 单一用途说明

在用户主动触发时，将其选择的网页图片、网页截图或剪贴板图片交给 Amazon
StyleSnap，以查找相似商品。

## 权限说明

- `contextMenus`：在网页右键菜单中显示三种搜图入口。
- `activeTab`：仅在用户主动触发后访问当前标签页，用于定位或框选图片。
- `alarms`：安排清理超过保留时间的临时图片记录。
- `scripting`：在当前标签页临时运行图片定位或截图框选代码。
- `clipboardRead`：仅在用户点击“读取剪贴板图片”后读取图片。
- `storage`：跳转到 Amazon 期间临时保存待搜索的截图或剪贴板图片。
- `unlimitedStorage`：避免较大截图或短时间连续处理图片时超过本地存储限额；
  临时图片会在成功交接后删除，异常残留会安排在约 30 分钟时清理。浏览器
  关闭或休眠时会在恢复运行后补做。
- 支持的 Amazon 国家站：在当前、最近使用或设置指定的国家站中，把用户选择
  的本地图片交给 Amazon 上传控件并检测是否开始搜索。

## 数据披露建议

如控制台询问是否处理网站内容，选择“是”。网页图片、用户主动框选的网页
可见区域和为定位图片临时读取的网页内容均属于网站内容。剪贴板图片属于用户
主动提供的内容。

披露这些信息只用于完成用户主动发起的图片搜索，并会把 Amazon 图片 CDN 网址或图片
本身传输给 Amazon StyleSnap。图片不经过开发者自有服务器，但这不等于“不
处理数据”或“不向第三方传输”。

不得勾选出售数据、广告、营销、信用评估或与单一用途无关的用途。

远程代码：否。扩展不下载或执行远程 JavaScript。

隐私政策网址：

<https://github.com/yuzhuangnan/amazon-image-search/blob/main/PRIVACY.md>

## 审核测试说明

1. 打开任意普通 HTTPS 网页。
2. 在一张图片上右键，选择“在 Amazon 找相似商品”。
3. 扩展会打开 Amazon StyleSnap 并显示相似商品。
4. 右键页面空白处可测试“截图并在 Amazon 找相似”。
5. 复制一张图片后可测试“读取剪贴板图片并在 Amazon 找相似”。
6. 在 `chrome://extensions/shortcuts` 中可为三个功能自行设置快捷键；默认均为空。

不需要开发者提供测试账号。部分地区可能需要审核人员自行登录 Amazon。

---

## English

### Name

Find Similar Images for Amazon

### Short description

Find similar Amazon products from a webpage image, selected screen area, or clipboard image.

### Detailed description

Find similar products without downloading the source image first.

Main features:

- Right-click a webpage image and choose “Find similar products on Amazon”.
- Use a public image URL only when the image is hosted on an Amazon image CDN.
- Capture and upload visible pixels locally for other third-party, protected, Blob, Data URL, or sign-in-only images.
- Manually select any visible page area.
- Search with an image the user explicitly copied to the clipboard.
- Images do not pass through the developer's server or a third-party image host.
- Check every user-initiated search and display a specific reason if Amazon does not accept or process the image.
- Stay on the current Amazon marketplace, or use a recent or fixed marketplace for searches started elsewhere.

Amazon StyleSnap controls results, regional availability, and processing speed. The experience can change with account, region, or Amazon page updates.

This extension is not an official Amazon product and is not sponsored or endorsed by Amazon.

### Single purpose

After an explicit user action, send the selected webpage image, visible page capture, or clipboard image to Amazon StyleSnap to find similar products.

### Permission summary

- `contextMenus`: show the three image-search actions.
- `activeTab` and `scripting`: locate an image or display the area-selection overlay only after a user action.
- `clipboardRead`: read an image only after the user selects clipboard search.
- `storage` and `unlimitedStorage`: temporarily retain a local image during the Amazon handoff; successful handoffs are deleted and interrupted records are scheduled for cleanup after about 30 minutes.
- `alarms`: schedule cleanup of interrupted temporary-image records.
- Supported Amazon marketplaces: hand the local image to the current, recent, or configured marketplace and detect whether processing starts.

### Privacy disclosure

The extension processes website content and user-provided clipboard images only to complete a user-initiated image search. An Amazon CDN image URL or the image itself is transmitted to Amazon StyleSnap. No image passes through a developer-operated server. Data is not sold or used for advertising, marketing, credit assessment, or unrelated purposes. The extension does not download or execute remote JavaScript.

Privacy policy:

<https://github.com/yuzhuangnan/amazon-image-search/blob/main/PRIVACY.md>

### Reviewer instructions

1. Open any regular HTTPS webpage.
2. Right-click an image and choose “Find similar products on Amazon”.
3. The extension opens Amazon StyleSnap and hands off the image.
4. Right-click a blank page area to test “Capture an area and search Amazon”.
5. Copy an image to test “Search Amazon with a clipboard image”.
6. Optional shortcuts for all three features can be assigned at `chrome://extensions/shortcuts`; none are assigned by default.

No developer test account is required. Reviewers in some regions may need to sign in to Amazon themselves.
