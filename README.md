# 图片找同款 for Amazon

[简体中文](README.md) | [English](README_EN.md)

一个适用于桌面版 Chrome 和 Edge 的浏览器扩展。看到商品图片时，可以直接通过右键菜单、框选截图或剪贴板图片，在 Amazon StyleSnap 中查找相似商品，无需先下载图片。

[![Version](https://img.shields.io/badge/version-3.3.0-blue)](https://github.com/yuzhuangnan/amazon-image-search/releases/latest)
[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-brightgreen)](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3)

> 本扩展不是 Amazon 官方产品，也不受 Amazon 赞助或认可。Amazon 和 StyleSnap 是其各自权利人的商标或服务名称。

## 功能

- **网页图片搜索**：在任意网页图片上点击右键，将图片交给 Amazon StyleSnap 查找相似商品。
- **框选截图搜索**：框选当前网页中可见的商品区域，再进行图片搜索。
- **剪贴板图片搜索**：读取用户主动复制或截图到剪贴板中的图片并搜索。
- **自定义快捷键**：三个功能均可单独设置快捷键，默认不占用任何按键。
- **本地临时处理**：截图和剪贴板图片不会经过开发者服务器或第三方图床。
- **主动结果观察**：每次搜图尝试观察 Amazon 页面结果或错误。在线 URL 确认超时会关闭提示，不等于搜索失败；本地上传异常会说明原因。提示可手动关闭，不保存检测历史。
- **国家站自动跟随**：在 Amazon 页面触发时沿用当前国家站；站外搜图可自动使用最近站点，也可在扩展设置中固定目标站点。

## 工作方式

网页图片会根据来源选择合适的处理方式：

- 只有 Amazon 图片 CDN 使用公开图片网址快速搜索；
- 普通站外图片、`blob:`、`data:`、临时签名或登录后可见图片，会在本地截取可见内容后上传；
- 站外图片自动定位失败，或遇到无法可靠识别的跨域 iframe、Canvas、视频画面时，会进入手动框选模式，不会把站外图片网址交给 Amazon；
- 截图和剪贴板图片会暂存在扩展本地存储中，成功交接后立即删除，异常残留会安排在约 30 分钟后清理。

目标 Amazon 站点按以下顺序决定：当前 Amazon 页面、设置中固定的站点、最近
使用的 Amazon 站点、浏览器地区推断结果；仍无法判断时使用美国站。可在扩展
管理页打开“扩展程序选项”修改设置。不同国家站的搜图入口可能并不一致，扩展
会尽力说明已观察到的错误，不会静默切换到其他站点。配置的 23 个国家站域名不等于所有站点均可用或已通过测试。

## 安装

### 从插件商店安装

- [Chrome 网上应用店：图片找同款 for Amazon](https://chromewebstore.google.com/detail/mdblocedlglimbgfngdmoahedmpmhplb)
- [Microsoft Edge 加载项：图片找同款 for Amazon](https://microsoftedge.microsoft.com/addons/detail/ododnlnfecpbhohjnlpjdialjodhiefk)

插件商店版本通过审核后会自动更新；如果需要立即测试最新版本，请使用下面的 GitHub 安装包。

### 下载发行版安装包

1. 从 [GitHub Releases](https://github.com/yuzhuangnan/amazon-image-search/releases/latest) 下载最新稳定安装包。
2. 解压安装包。
3. Chrome 打开 `chrome://extensions/`；Edge 打开 `edge://extensions/`。
4. 开启“开发者模式”。
5. 点击“加载已解压的扩展程序”。
6. 选择解压后包含 `manifest.json` 的文件夹。

升级前建议先停用或移除旧版，避免出现重复的右键菜单。

### 使用 Git 克隆

```bash
git clone https://github.com/yuzhuangnan/amazon-image-search.git
```

然后在浏览器扩展管理页加载仓库根目录。

## 使用

### 搜索网页图片

1. 在普通网页的商品图片上点击右键。
2. 选择“在 Amazon 找相似商品”。
3. 扩展会打开 Amazon StyleSnap 并交接图片。

Amazon CDN 图片会使用原图网址快速搜索。其他站外图片若自动定位失败，扩展会直接进入手动框选。

### 框选截图

1. 在普通网页中点击右键。
2. 选择“截图并在 Amazon 找相似”。
3. 按住鼠标左键框选当前窗口中可见的区域。
4. 点击“确认并搜索”；按 `Esc` 或点击“取消”可退出。

该功能截取的是当前窗口中的可见区域，不是完整滚动长截图。

### 搜索剪贴板图片

1. 复制一张图片，或使用系统截图并存入剪贴板。
2. 在普通网页中点击右键。
3. 选择“读取剪贴板图片并在 Amazon 找相似”。
4. 浏览器首次询问剪贴板权限时选择允许。

剪贴板原图超过 25 MB 时会被拒绝；可处理的图片会在本地缩放到最长边不超过 2500 像素。

### 设置快捷键

- Chrome：打开 `chrome://extensions/shortcuts`
- Edge：打开 `edge://extensions/shortcuts`

可分别为网页图片搜索、框选截图搜索和剪贴板图片搜索设置组合键。若与浏览器、系统或其他扩展冲突，请更换组合键。

## 浏览器兼容性

- 支持采用 Chromium 内核且支持 Manifest V3 的桌面版 Chrome 和 Edge；
- 建议使用仍在安全支持期内的最新版；未逐一验证所有浏览器历史版本，不承诺固定最低版本；
- 不支持 EdgeHTML、Firefox、Safari 和手机浏览器；
- `chrome://`、扩展管理页等浏览器内部页面无法注入脚本或截图；
- 企业策略可能禁用剪贴板、扩展快捷键或网页注入。

## 权限与隐私

扩展仅在用户主动触发右键菜单或快捷键时处理图片。

| 权限 | 用途 |
| --- | --- |
| `contextMenus` | 显示三种搜图入口 |
| `activeTab` / `scripting` | 定位图片及显示截图框选层 |
| `clipboardRead` | 在用户选择剪贴板搜索后读取图片 |
| `storage` / `unlimitedStorage` | 临时保存图片与任务；保存首选/最近国家站设置 |
| `alarms` | 安排清理异常残留的临时图片 |
| 支持的 Amazon 国家站 | 将用户选择的本地图片交给目标站点的 StyleSnap 上传控件，并检测是否开始搜索 |

扩展不建立完整浏览历史，不以收集为目的读取账号密码、Cookie、付款信息或个人资料，不投放广告，也不出售用户数据。选定图片可能含有隐私内容，请避免选中无关敏感区域。详细说明见 [中文隐私政策](PRIVACY.md) / [English](PRIVACY_EN.md)。

## 已知限制

- 图片搜索依赖 Amazon StyleSnap；Amazon 调整页面结构、地区策略或账号权限时，自动交接可能暂时失效；
- 搜索结果、可用地区和处理速度由 Amazon 提供；
- 跨域 iframe、Canvas 和视频画面无法保证自动识别单个元素；
- 自动化测试不能替代所有浏览器版本、企业策略和地区环境下的真机测试。

## 项目文档

- [版本更新记录](CHANGELOG.md)
- [隐私政策](PRIVACY.md)
- [Chrome / Edge 中英文上架资料](STORE_LISTING.md)
- [Chrome / Edge 发布与更新指南](PUBLISHING_GUIDE.md)
- [Edge 专项发布指南](EDGE_PUBLISHING_GUIDE.md)
- [商店提交检查清单](STORE_SUBMISSION_CHECKLIST.md)

## 反馈

如遇问题，请提交 [GitHub Issue](https://github.com/yuzhuangnan/amazon-image-search/issues)，并尽量附上：

- 浏览器名称和版本；
- 出问题的网页类型；
- 使用的是网页图片、框选截图还是剪贴板搜索；
- 页面顶部显示的错误提示。
