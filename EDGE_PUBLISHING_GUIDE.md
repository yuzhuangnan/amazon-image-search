# Microsoft Edge 发布与更新指南

源码基线：V3.5.0。文档核对：2026-12-29。
本文件不代表本轮已进入后台、上传包或提交审核。

常规更新请先看[自动发布流程](AUTOMATION.md)。自动送审后不要重复手动提交。

## 1. 原项目

- [Partner Center](https://partner.microsoft.com/dashboard/microsoftedge/overview)
- 项目 ID：`c03155bd-dd1e-4b96-9ce4-96e1d973b15b`
- [公开商店地址](https://microsoftedge.microsoft.com/addons/detail/ododnlnfecpbhohjnlpjdialjodhiefk)
- 扩展 ID 与 Partner Center 项目 ID 不同，不要互相替换。

使用有该项目访问权的发布者账号。首次账号验证与已有项目更新是两件事。
不要为上传新版本重复创建项目，也不要取消当前审核或更改账号类型，除非另行确认。

## 2. 包和基本资料

在原项目的 Packages 核对待提交版本。
当前源码对应商店包为 `amazon-image-search-v3.5.0-store.zip`，上传前确认实际文件、
根目录 manifest、版本和引用资源。若上一提交已是 3.5.0，代码更新须使用更高版本。
仅更正文档不要求重新上传相同软件包。

Availability：按用户已确认意向使用 Public；核对实际市场范围，不擅自改变。
Properties：选择与购物检索辅助相符的实际分类，支持入口使用 GitHub Issues。
名称、简述等部分字段来自 manifest 和语言资源；若控制台只读，修改运行包后按新版本提交，
不要靠修改独立文案声称包内名称已经改变。

## 3. Privacy 隐私页

从 [商店文案](STORE_LISTING.md) 复制对应语言的单一用途、权限理由和审核说明，
并与实际代码对应。处理用户选定的网页图片、本地文件、截图和剪贴板图片，传输至 Amazon；
不经过开发者服务器不等于没有数据处理或第三方传输。
本地还保存首选/最近国家站域名。远程 JavaScript 执行为否。

隐私页面部署目标：https://yuzhuangnan.github.io/amazon-image-search/
本地源页：`docs/index.html`；中文与英文源文分别为 `PRIVACY.md`、`PRIVACY_EN.md`。
提交前必须实际验证目标可公开访问。没有验证就不要勾选清单为已通过。

### 隐私网址无法验证时

1. 检查完整 HTTPS 地址、空格及路径；本项目不是 `/privacy.html`。
2. 在未登录窗口打开，确认不是 404、登录页、空白页或浏览器证书警告。
3. 检查 Pages 部署是否完成，分支/目录是否指向真正的 `docs/index.html`。
4. 核对正文是否对应本扩展、说明图片传给 Amazon，并提供联系入口。
5. 保存后再核对后台错误原文；必要时记录时间并联系支持，不反复无依据换网址。

能打开网址不保证商店验证一定通过；无法验证的具体原因必须以响应、部署和后台错误为证。
不要因为出现通用错误就断定是账号、语言、地区或网站被封锁。

## 4. 两种语言的商店详情

逐项打开简体中文与 English 详情，分别核查名称、简述、详细说明、支持链接及素材。
包内 `_locales/zh_CN` 和 `_locales/en` 不代替后台两种语言详情的保存与审核。
若只显示一种语言，先检查上传包的语言资源及控制台语言选项，不声称翻译已自动发布。
素材可按控制台支持方式复用，但不能把中文版图片当成已完成英文版宣传素材。
尺寸、数量和必填项以当前上传控件及官方说明为准，不照抄 Chrome 规格。

## 5. 认证测试说明

说明这是用户主动发起的图片交接工具，检索由 Amazon 提供，不是官方 API 集成。
测试普通页面右键、截图框选（点击确认并搜索）、复制图片后剪贴板搜索、站点设置及关闭提示。
不需要开发者自有账号；Amazon 可能要求审核人员自行登录或完成人机验证。
在线检测超时关闭提示，不代表确定失败；以真实结果为准。不要承诺所有国家站均可搜索。

## 6. 提交、审核与发布

保存所有修改，逐项检查后再执行 Publish/提交动作。
此动作会启动认证，不代表立即可下载。依次记录实际草稿、提交、认证、上线状态。
审核通过后以后台 `In the store` 等实际状态及公开页面、安装版本共同核对。
本指南不固定承诺审核天数。认证中取消后重交会改变审核队列，不作为常规排错步骤。

## English summary

Update the existing Partner Center item. Check the package, privacy declarations,
public policy URL, and both language listings separately. Localized package resources
do not prove that localized store listings were saved or published. Publishing starts
certification; verify the final store state and installed version afterward.

## 官方资料

- [发布、权限、隐私与语言详情](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension)
- [更新、认证中修改及上线状态](https://learn.microsoft.com/en-us/microsoft-edge/extensions/update/update-extension)

## V3.5.0 验收 / Acceptance

- [ ] 默认直搜；预览可换图、重新粘贴、灰边起拖、移动和缩放。无效选区禁用搜索，取消不发送。
- [ ] Check direct search, image replacement, dragging from the margins, moving, resizing, invalid selections and cancellation.

- [ ] 复制链接应提示无图片；复制单图后重试；多图不发送，同一张的多种格式只发送一次。
- [ ] Check text-only rejection, single-image retry, multi-image rejection and one image with multiple formats.

- [ ] 弹窗选择、拖入、粘贴单张图片；核对 25 MB 限制及默认直搜及预览确认说明。
- [ ] 23 个来源站、8 个目标站；加拿大站手选、取消不发送、单次选择不改默认值。
- [ ] Verify both locales, toolbar uploads, manual choice on unsupported sites, cancellation and unchanged defaults.
