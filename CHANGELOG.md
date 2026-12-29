# 更新记录

本文件记录“图片找同款 for Amazon”的主要版本变化。完整提交历史可在 [GitHub Commits](https://github.com/yuzhuangnan/amazon-image-search/commits/main/) 查看。

## 3.5.0

### 简体中文

- 弹窗默认仍为一键搜图。勾选「预览与裁剪」后，选择、拖入、粘贴或读取剪贴板图片可先在本地框选。确认后仅发送选区，取消不发送。未新增权限。

- 支持从留白框选、拖动选区、四角缩放和粘贴换图。无效选区会阻止发送。
- 手动安装：解压 **amazon-image-search-v3.5.0-stable.zip**，在扩展管理页开启开发者模式，加载包含 manifest.json 的文件夹。

### English

- One-click search remains the default. Enable Preview & crop in the popup to review a file, drop, paste or clipboard image locally. Confirm to send the selected region or cancel to send nothing. No new permissions.

- Drag from the margins, move the selection, resize from corners or paste a replacement. Invalid crops block submission.
- Manual install: extract **amazon-image-search-v3.5.0-stable.zip**, enable Developer mode and load the unpacked folder containing manifest.json.

商店提交包 / Store submission: **amazon-image-search-v3.5.0-store.zip**.

## 3.4.1

### 简体中文

- 剪贴板搜图只处理一张图片。浏览器返回多张图片时，右键、快捷键和弹窗均提示重试，不发送第一张。同一张图片的多种格式不会被误判为多张。
- 区分无图片、格式不支持和剪贴板读取失败。未新增权限。

手动安装：下载并解压 **amazon-image-search-v3.4.1-stable.zip**，在 Chrome 或 Edge 的扩展管理页开启开发者模式，加载包含 manifest.json 的文件夹。

### English

- Clipboard search accepts a single image. If the browser returns multiple images, the context menu, shortcut and popup ask you to retry without sending the first one. Multiple formats of one image count as one.
- Separate messages for empty clipboards, unsupported formats and clipboard access failures. No new permissions.

Manual install: extract **amazon-image-search-v3.4.1-stable.zip**, enable Developer mode in Chrome or Edge and load the folder containing manifest.json as an unpacked extension.

商店提交包 / Store submission: **amazon-image-search-v3.4.1-store.zip**.

## 3.4.0

### 简体中文

- 点击工具栏图标，可选择、拖入或粘贴单张图片，也可直接框选或读取剪贴板。支持 PNG、JPEG、WebP 和 GIF，单张不超过 25 MB。
- 识别 23 个 Amazon 来源站，搜图目标为美国、英国、德国、法国、意大利、西班牙、日本、印度。其他 Amazon 站点先手动选站；取消不发送，本次选择不改默认设置。
- 改进人机验证和页面不存在时的提示。没有新增浏览器权限。

安装：下载 **amazon-image-search-v3.4.0-stable.zip** 并解压，在 Chrome 或 Edge 扩展管理页开启开发者模式，选择“加载已解压的扩展程序”，选中含 manifest.json 的文件夹。

### English

- Choose, drop or paste one image in the toolbar popup, or use area capture or clipboard search. Supports PNG, JPEG, WebP and GIF up to 25 MB.
- Recognizes 23 Amazon sites and offers eight search destinations: the US, UK, Germany, France, Italy, Spain, Japan and India. On other Amazon sites, choose a destination first. Cancel to send nothing. One-time choices do not change defaults.
- Improved notices for human verification and missing pages. No new browser permissions.

Install: extract **amazon-image-search-v3.4.0-stable.zip**, enable Developer mode on the Chrome or Edge extensions page, then choose **Load unpacked** and select the folder containing manifest.json.

商店提交包 / Store submission: **amazon-image-search-v3.4.0-store.zip**.

## 3.3.0

### 该版行为说明 / Version notes

以下说明以 V3.3.0 源码为准；下方条目保留该版本的改进过程，不表示每次检测都能得到确定结论。

- 在线 URL 搜索不再自动截图回退或切换站点。确认超时移除提示，不代表搜索失败；只在观察到明确错误时提示原因。
- 本地上传仍会在控件缺失、交接异常或结果确认超时时显示原因；页面识别不保证零误判，以 Amazon 实际结果为准。
- 提示右侧可手动关闭；不保存诊断历史，但会临时保存图片任务，并保留首选/最近国家站设置。
- Online URL checks do not trigger automatic capture fallback or marketplace switching. A timeout dismisses the notice and is inconclusive, not a confirmed failure.
- Local uploads can report missing controls, handoff errors or result-confirmation timeouts. Page observation is heuristic; Amazon's actual result remains authoritative.
- Status notices can be dismissed. No diagnostic history is maintained; temporary image tasks and marketplace preferences are still stored locally.
- Chinese and English UI, canonical Amazon CDN URLs, and 23 configured marketplace domains are included. Configured domains do not guarantee image-search availability on every marketplace.

### 改进记录 / Improvements

- Normalize Amazon list-page thumbnail URLs to canonical `m.media-amazon.com/images/I/...jpg` URLs before online StyleSnap search.
- Replace the fragile URL-fragment online-check marker with a retained query parameter.
- Confirm online-search success from multiple independent StyleSnap result signals instead of generic Amazon product cards or the upload control alone.
- Amazon 首页缩略图会先转换为规范的 `m.media-amazon.com/images/I/...jpg` 原图地址，再交给 StyleSnap。
- 在线检测标记改用 Amazon 会保留的查询参数，不再依赖会被页面删除的 URL 片段。
- 在线搜索成功改由多个独立的 StyleSnap 结果信号综合确认，不再依赖普通 Amazon 商品卡片或上传控件。
- 修复 Amazon 已经显示搜索结果时，第二次页面检测仍等待上传控件并在 20 秒后误报失败的问题。
- 修复在线结果生成期间上传入口短暂存在，导致扩展过早切回原标签页的问题。
- 删除在线 URL 搜索失败后的自动截图回退；失败时保留当前页面并显示具体原因。
- 所有 Amazon 搜图状态提示增加手动关闭按钮。
- 成功检测改为多信号综合判断：StyleSnap 结果区域、结果商品/图片、“相似商品”标题及查询图片匹配任意满足两个即可确认成功，不再把隐藏上传控件作为否决条件。
- 在线检测超时改为“无法确认”状态：静默关闭提示，不再误报搜索失败；仅 Amazon 明确返回错误或验证码时才显示失败。

- 修复 Amazon 接收文件后清空上传控件却被误判为写入失败的问题。
- 扩展新版结果页识别，并把 Amazon 已消费文件视为成功交接证据。
- 失败提示保留 12 秒后自动关闭，不再永久遮挡页面。
- 支持 23 个 Amazon 国家站的搜图目标选择。
- 从 Amazon 页面触发时自动沿用当前国家站。
- 从站外页面触发时依次使用固定站点、最近使用站点、浏览器地区推断结果，无法判断时使用美国站。
- 增加中英文 Amazon 站点设置页；用户可保持自动模式或固定站点。
- 各国家站继续使用主动失效检测；目标站没有可用搜图入口时显示具体原因，不静默切换站点。

## 3.0.5

- 增加简体中文和英文两套扩展名称、功能菜单、快捷键说明、页面提示及错误原因，并随浏览器界面语言自动切换。
- 增加英文 README 和中英文商店摘要、详细说明及发布说明。
- 每次用户主动搜图时检查 Amazon 是否找到上传入口并开始处理图片。
- 在线 URL 搜索会确认 Amazon 是否显示结果，停留在空白上传界面时明确提示接口可能失效。
- 区分上传控件缺失、图片写入失败、Amazon 未开始搜索、人机验证和 Amazon 页面错误。
- 检测结果只显示在本次搜索页面，不记录历史状态。

## 3.0.4

- 仅允许 Amazon 图片 CDN 使用公开图片网址快速搜索。
- 站外图片自动定位成功时继续截取可见像素并本地上传。
- 站外图片自动定位失败时直接进入手动框选，不再把第三方图片网址发送给 StyleSnap。

## 3.0.3

- 截图前确认原标签仍在前台，避免快速切换标签时误截其他页面。
- 使用浏览器计时器安排临时图片清理，不再只等下次使用时顺便清理。
- 剪贴板图片自动缩至最长边 2500 像素，并拒绝异常超大图片。
- 重复启动截图或选图工具时先移除旧监听器，避免连续触发后重复响应。
- 为右键菜单、快捷键、错误页和可选扩展 API 增加统一异常保护。
- 跨域 iframe 图片不再猜测坐标或发送可能失效的私有网址，改为框选确认。
- Amazon 页面在极早加载阶段尚无文档根节点时也能安全等待。

## 3.0.2

- 修复未绑定自定义快捷键时的兼容性问题。
- 保留三个固定右键入口，并允许用户为每项功能单独设置快捷键。

## 3.0.1

- 为三个固定右键功能增加可修改的默认快捷键。
- 改进截图、剪贴板和错误页面的交互反馈。

## 3.0.0

- 支持任意网页图片右键搜索。
- 增加手动框选截图搜索。
- 增加剪贴板图片搜索。
- 对 Amazon CDN 图片使用公开图片网址快速搜索。
- 对站外、防盗链、Blob、Data URL 和登录后可见图片使用本地截图交接。

## 2.1.0

- 普通网页图片右键后立即显示触发反馈。
- 截图完成后并行加载 Amazon 页面和处理图片。
- Amazon 页面开始加载时即显示处理状态。
- 上传入口出现后立即识别，不再按固定间隔等待。

## 2.0.0

- 在网页右键菜单中增加框选截图搜索。
- 增加剪贴板图片搜索。
- 使用本地临时存储将截图或剪贴板图片交给 Amazon StyleSnap。

## 1.0.0

- 首个可用版本。
- 支持从浏览器右键菜单发起 Amazon 图片搜索。

## 历史分支说明

项目曾发布 `3.1.0` 和 `3.2.0`，之后通过 `rollback-v3.0.0` 回退到 3.0.0 的稳定交互，并在此基础上继续发布 3.0.1、3.0.2 和 3.0.3。相关标签和提交均保留，以如实反映项目历史。
