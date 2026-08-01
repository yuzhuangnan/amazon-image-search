# Amazon 图片找相似 V1

这是一个极简 Chrome / Edge 扩展。

在任意网页图片上点击右键，选择“在 Amazon 找相似商品”，扩展会打开：

```text
https://www.amazon.com/stylesnap?q=图片网址
```

## 安装

### Chrome

1. 解压 `amazon-image-search-v1.zip`。
2. 在地址栏打开 `chrome://extensions/`。
3. 打开右上角“开发者模式”。
4. 点击“加载已解压的扩展程序”。
5. 选择解压后的 `amazon-image-search-v1` 文件夹。

### Edge

1. 解压 `amazon-image-search-v1.zip`。
2. 在地址栏打开 `edge://extensions/`。
3. 打开“开发人员模式”。
4. 点击“加载解压缩的扩展”。
5. 选择解压后的 `amazon-image-search-v1` 文件夹。

## 使用

1. 打开包含商品图片的网页。
2. 在目标图片上点击右键。
3. 点击“在 Amazon 找相似商品”。
4. 浏览器会在新标签页打开 Amazon StyleSnap 搜索结果。

## V1 的限制

- 仅支持具有公开 `http://` 或 `https://` 地址的网页图片。
- 暂不支持截图、剪贴板图片、电脑本地图片、`blob:` 图片或 `data:` 图片。
- 某些需要登录、带防盗链或很快过期的图片网址，Amazon 服务器可能无法读取。
- StyleSnap 是否返回结果由 Amazon 当前服务、账号和地区决定。

## 隐私与权限

- 扩展不需要服务器。
- 扩展不读取 Cookie、浏览历史或 Amazon 账号数据。
- 唯一权限是 `contextMenus`，用于添加图片右键菜单。
- 图片网址仅被拼入 Amazon StyleSnap 的搜索链接。

## 文件说明

- `manifest.json`：扩展配置。
- `background.js`：创建右键菜单并打开 StyleSnap。
- `error.html` / `error.js` / `error.css`：不支持的图片类型提示页。
