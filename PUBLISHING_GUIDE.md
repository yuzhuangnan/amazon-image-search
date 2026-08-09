# Chrome 网上应用店上线指南

本指南适用于 V3.0.5。提交商店时使用
`amazon-image-search-v3.1.0-store.zip`；本地测试可使用普通安装包。

## 1. 注册开发者账号

1. 打开 Chrome Web Store Developer Dashboard：
   <https://chrome.google.com/webstore/devconsole>
2. 使用长期保留、经常查看邮件的 Google 账号登录。
3. 开启 Google 账号两步验证；发布和更新扩展都要求开启。
4. 同意开发者协议并支付控制台显示的一次性注册费。
5. 填写开发者名称、联系邮箱等资料。

Google 提醒开发者账号邮箱创建后不能直接更换，因此建议使用专门用于公司
发布的长期邮箱。

## 2. 准备上架素材

扩展包内已包含 16、32、48、128 像素 PNG 图标。控制台还需要：

- 至少 1 张功能截图：建议 1280×800，亦可 640×400，最多 5 张；
- 1 张 440×280 的小型宣传图；
- 可选 1400×560 的大型宣传图；
- 一个可公开访问的 HTTPS 隐私政策网址。

建议截图内容：

1. 在普通站外商品图片上打开右键菜单；
2. 自动跳转后 Amazon StyleSnap 的相似商品结果；
3. 框选截图界面；
4. 剪贴板读取界面。

隐私政策文字已经写在 `PRIVACY.md`。把它发布到公司官网、GitHub Pages 或
其他长期稳定的 HTTPS 页面，再把网址填入控制台。不要填写本地文件路径。

## 3. 上传安装包

1. 在开发者控制台点击“Add new item / 添加新项目”。
2. 上传 `amazon-image-search-v3.1.0-store.zip`。
3. 该 ZIP 的根目录直接包含 `manifest.json`，符合商店格式。
4. 上传成功后进入项目详情页。

## 4. 填写商店信息

在“Store listing / 商店详情”中，可直接采用 `STORE_LISTING.md` 内的名称、
简短说明和详细说明。推荐分类选择“Shopping / 购物”或控制台中最接近的
购物工具分类。

上传准备好的 1280×800 截图和 440×280 宣传图。本版本已包含简体中文和英文
`_locales`，并在 `STORE_LISTING.md` 中提供两种语言的名称、摘要、详细说明和
审核说明。商店后台应分别建立“简体中文”和“English”详情，避免把两种语言
混排在同一个摘要字段中。

## 5. 填写隐私与权限

在“Privacy practices / 隐私规范”中：

- 单一用途：复制 `STORE_LISTING.md` 的“单一用途说明”；
- 每项权限理由：复制“权限说明”；
- 远程代码：选择“否”；
- 数据使用：如实声明会在用户主动操作时处理所选图片或网页内容；
- 不勾选广告、出售数据、信用评估等无关用途；
- 隐私政策：填写第 2 步发布后的 HTTPS 地址。

截图和剪贴板图片会交给 Amazon StyleSnap，这是完成用户主动搜图所必需的
第三方传输，应在数据披露和隐私政策中保持一致。

## 6. 测试与发布范围

在“Test instructions / 测试说明”中复制 `STORE_LISTING.md` 的审核测试步骤。
本插件不需要开发者自有测试账号，但可说明某些地区可能需要审核人员自行登录
Amazon。

在“Distribution / 发布范围”中选择：

- `Public`：可被所有人搜索和安装；
- `Unlisted`：只有拿到链接的人可以安装；
- `Private`：仅指定测试用户或组织使用。

第一次提交建议先用 `Unlisted` 完成审核和小范围测试，确认稳定后再调整为
`Public` 并重新提交。

## 7. 提交审核

1. 检查所有必填项。
2. 点击“Submit for Review / 提交审核”。
3. 可选择审核通过后自动发布，或选择延迟发布后手动上线。
4. 留意开发者邮箱和控制台状态。

Google 官方说明，多数扩展可能在几天内完成审核，但也可能需要数周；截至
2026 年官方还提示提交量上升可能延长等待时间。

## 8. 后续更新

每次更新必须：

1. 把 `manifest.json` 的 `version` 改为更大的版本号；
2. 重新打包完整扩展；
3. 在原项目的“Package”页面上传新 ZIP；
4. 更新受影响的商店详情或隐私披露；
5. 重新提交审核。

不要为同一个插件重复创建多个高度相似的商店项目。

## 官方资料

- 注册账号：<https://developer.chrome.com/docs/webstore/register>
- 准备扩展：<https://developer.chrome.com/docs/webstore/prepare>
- 上传与发布：<https://developer.chrome.com/docs/webstore/publish>
- 隐私字段：<https://developer.chrome.com/docs/webstore/cws-dashboard-privacy>
- 图片规格：<https://developer.chrome.com/docs/webstore/images>
- 审核流程：<https://developer.chrome.com/docs/webstore/review-process>
