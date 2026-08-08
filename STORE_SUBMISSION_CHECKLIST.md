# 插件商店提交清单

适用版本：3.0.3
最后核对：2026 年 8 月 1 日

## 一、上传文件

Chrome Web Store 和 Microsoft Edge Add-ons 均上传：

`amazon-image-search-v3.0.3-store.zip`

该 ZIP 根目录应直接包含 `manifest.json`，不要上传 GitHub 自动生成的 Source code ZIP，也不要上传普通用户使用的 `stable.zip`。

## 二、商店展示素材

### Chrome Web Store

- 商店图标：`icons/icon-128.png`（128×128）
- 功能截图 1：`store-assets/screenshots/01-right-click-search-1280x800.png`
- 功能截图 2：`store-assets/screenshots/02-capture-search-1280x800.png`
- 功能截图 3：`store-assets/screenshots/03-clipboard-search-1280x800.png`
- 小型宣传图：`store-assets/promo/promo-small-440x280.png`
- 大型宣传图：`store-assets/promo/promo-marquee-1400x560.png`（可选）

### 素材说明

三张功能截图使用插件当前真实功能名称、提示语和界面样式，在无品牌演示商品页面上制作。演示商品视觉由 AI 生成，不包含第三方品牌、商标、包装或人物。

源文件位于 `store-assets/source/`，需要修改文字或布局时应重新导出 PNG，不要直接在最终 PNG 上反复压缩。

`store-assets/raw-runtime/` 保存了 Chrome 中实际加载 `3.0.3` 后的运行验证截图。已验证网页图片、框选截图、剪贴板图片三条搜图路径；这些原始截图仅用于审核和校验，不替代上方经过商店尺寸排版的展示素材。

## 三、商店基本信息

- 名称：`图片找同款 for Amazon`
- 默认语言：简体中文
- 分类：Shopping / 购物
- 版本：`3.0.3`
- 主页：`https://github.com/yuzhuangnan/amazon-image-search`
- 支持页面：`https://github.com/yuzhuangnan/amazon-image-search/issues`
- 隐私政策：`https://github.com/yuzhuangnan/amazon-image-search/blob/main/PRIVACY.md`

名称、简短说明、详细说明、单一用途、权限理由和审核步骤见 `STORE_LISTING.md`。

## 四、Chrome Privacy practices 建议填写

### 单一用途

在用户主动触发时，将其选择的网页图片、网页截图或剪贴板图片交给 Amazon StyleSnap，以查找相似商品。

### 数据类别

按照控制台实际显示的选项，如实披露：

- 网站内容：是。包括用户选择的网页图片、为定位图片临时读取的可见网页内容及用户主动框选的可见区域。
- 用户提供的内容：如控制台提供此项，选择是。包括用户主动选择读取的剪贴板图片。
- 浏览历史：否。本扩展不会建立、保存或分析用户的浏览历史记录。
- 身份验证、个人身份、财务、健康、通讯、位置：否。本扩展不以这些数据为功能输入。

不要因为图片只在本地临时处理就选择“完全不处理数据”。Chrome 将网站内容、截图和本地处理也纳入数据处理披露范围。

### 数据用途

- 用于核心功能：是。
- 广告、营销、个性化推荐、信用评估：否。
- 出售用户数据：否。
- 向第三方传输：是，仅为完成用户主动请求而传输给 Amazon StyleSnap。

### Limited Use

确认数据只用于提供公开说明的单一用途，不用于广告、出售、画像或与图片搜索无关的用途。

### 远程代码

选择否。本扩展不下载或执行远程 JavaScript；全部扩展逻辑包含在安装包中。

## 五、权限理由

- `contextMenus`：在网页右键菜单中提供网页图片、框选截图和剪贴板图片三种搜图入口。
- `activeTab`：仅在用户主动触发功能后访问当前标签页，用于定位或框选图片。
- `scripting`：在当前标签页临时运行图片定位、图片选择或截图框选代码。
- `clipboardRead`：仅在用户主动选择剪贴板搜索后读取剪贴板中的图片。
- `storage`：在跳转至 Amazon 期间临时保存待处理图片及一次性任务状态。
- `unlimitedStorage`：避免较大截图或短时间连续处理图片时超过较小的默认本地存储限额；不是用于长期保存用户图片。
- `alarms`：安排清理创建超过约 30 分钟的异常残留临时图片。
- `https://www.amazon.com/*`：仅在 Amazon StyleSnap 页面中寻找图片上传控件并交接用户指定的图片。

## 六、审核测试说明

1. 打开任意普通 HTTPS 商品网页。
2. 在一张图片上点击右键，选择“在 Amazon 找相似商品”。
3. 扩展打开 Amazon StyleSnap；Amazon CDN 图片使用原图网址，站外图片使用可见像素完成交接。
4. 回到普通网页，在空白处点击右键，选择“截图并在 Amazon 找相似”。
5. 拖动框选可见区域，点击“确认并搜索”。
6. 复制一张图片，再选择“读取剪贴板图片并在 Amazon 找相似”。
7. 如浏览器询问剪贴板权限，请允许本次读取。
8. 可在 `chrome://extensions/shortcuts` 为三项功能设置快捷键；默认均未绑定。

本扩展不需要开发者提供测试账号。Amazon StyleSnap 的账号要求和地区可用性由 Amazon 决定；如审核地区要求登录，请审核人员使用其可访问 Amazon 的测试环境。

## 七、提交前最终检查

- [ ] 开发者账号已验证邮箱并启用两步验证
- [ ] 商店包通过控制台校验
- [ ] 名称和描述与 `manifest.json` 一致
- [ ] 三张功能截图清晰且没有第三方品牌误导
- [x] 已在 Chrome 中实际加载 `3.0.3` 并验证三条搜图路径
- [ ] 小型宣传图尺寸为 440×280
- [ ] 隐私政策网址无需登录即可访问
- [ ] 隐私披露明确说明图片会传输给 Amazon
- [ ] 所有权限均有与当前功能对应的理由
- [ ] 远程代码选择“否”
- [ ] 发布范围已选择 Public、Unlisted 或 Private
- [ ] 审核测试说明已填写
- [ ] 最终提交审核前由仓库所有者复核内容

## 八、首次发布建议

首次在 Chrome Web Store 提交时可选择 Unlisted 并关闭“审核通过后自动发布”，待审核通过并完成一次商店安装测试后再改为 Public。无论选择 Public、Unlisted 还是 Private，均需遵守相同政策并经过审核。
