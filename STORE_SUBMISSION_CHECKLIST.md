# Chrome / Edge 提交检查清单

源码基线：V3.5.0。文档核对：2026-12-29。
未勾选表示尚需在本次提交中验证，不等于已发现失败。
包内版本、GitHub Release、商店草稿、已发布版本和本机安装版本须分别记录。

常规更新请先看[自动发布流程](AUTOMATION.md)。自动送审后不要重复手动提交。

## 1. 包与版本

- [ ] 核对本次目标版本，必须高于商店上一软件包提交版本
- [ ] V3.5.0 对应商店包名 `amazon-image-search-v3.5.0-store.zip`，文件实际存在且来自对应源码
- [ ] ZIP 根目录直接有 manifest，所有引用脚本、样式、图标、语言资源均齐全
- [ ] 未包含外层目录、Git、缓存、凭据、软著文件、证件或联系人审阅包
- [ ] 上传原商店项目，而非重复新建；不把 Source code ZIP 当商店包
- [ ] 运行内容未变时，不为仓库文档更正改版本或替换历史 Release 安装包

## 2. 语言和素材

- [ ] 中文名“图片找同款 for Amazon”，英文名“Find Similar Images for Amazon”与包内语言资源一致
- [ ] 简体中文和 English 商店详情分别保存，摘要、详细说明、审核说明两种语言一致
- [ ] 素材文字、国家站设置、可关闭提示和当前功能一致
- [ ] 按各商店当前图片规格检查尺寸、数量、清晰度；不默认两店规格相同
- [ ] 未把 `store-assets/raw-runtime` 的 3.0.3 历史截图改标为 3.5.0
- [ ] 宣传排版/合成页与真实运行截图明确区分，不声称全部国家站或边界情况已经验证

现有宣传素材：`store-assets/screenshots/`、`store-assets/promo/`；源稿：`store-assets/source/`。
这些文件的存在不等于已完成 V3.5.0 和两种语言的重新验收。

## 3. 隐私和权限

- [ ] 隐私目标页 https://yuzhuangnan.github.io/amazon-image-search/ 在未登录窗口可正常打开
- [ ] Pages 实际部署内容与中英文政策源文一致；未使用不存在的 `/privacy.html`
- [ ] 披露主动处理网页图片、可见区域、本地文件和剪贴板图片，以及传给 Amazon 的网址或图片
- [ ] 披露临时图片/任务和首选/最近国家站设置，不把“不存检测历史”写成“不存任何状态”
- [ ] 七项权限逐项说明：activeTab、alarms、clipboardRead、contextMenus、scripting、storage、unlimitedStorage
- [ ] Amazon 主机权限与 manifest 的 23 个域名对应；不宣称各站搜图服务均可用
- [ ] 无远程 JavaScript；无广告、出售数据或与核心用途无关的数据使用
- [ ] 数据类别按当前控制台及真实处理勾选，不机械复制旧版勾选结果

## 4. 功能回归

- [ ] Amazon 列表/首页 CDN 缩略图规范化与详情图在线搜索
- [ ] 普通站外图片定位成功后裁剪上传
- [ ] 定位失败进入手动框选；受限页面给出可理解提示
- [ ] 框选确认/取消、前台切页保护
- [ ] 剪贴板有图/无图/拒绝权限/超大图
- [ ] 当前、固定、最近及地区推断站点，且不擅自切换站点
- [ ] 在线确认超时关闭提示，不误报确定失败、不自动截图回退
- [ ] 本地上传、真实结果、验证码/错误、关闭提示
- [ ] 中文/英文界面、默认无快捷键、临时图片清理

当前只具备已确认的部分实机截图，不据此勾选整套回归。

## 5. 分商店记录

| 字段 | Chrome | Edge |
| --- | --- | --- |
| 商店 ID | mdblocedlglimbgfngdmoahedmpmhplb | ododnlnfecpbhohjnlpjdialjodhiefk |
| 本次目标版本 | 提交时填写 | 提交时填写 |
| 后台当前发布版本 | 待核对 | 待核对 |
| 上传/保存/提交时间 | 待操作 | 待操作 |
| 两种语言保存状态 | 待核对 | 待核对 |
| 审核结果/上线时间 | 待核对 | 待核对 |
| 商店安装版本及验证 | 待核对 | 待核对 |

保持用户已确认的 Public 意向，不为更新文档擅自更改发布范围。
详见 [通用指南](PUBLISHING_GUIDE.md)、[Edge 指南](EDGE_PUBLISHING_GUIDE.md) 和 [中英文文案](STORE_LISTING.md)。

## V3.5.0 验收 / Acceptance

- [ ] 默认直搜；预览可换图、重新粘贴、灰边起拖、移动和缩放。无效选区禁用搜索，取消不发送。
- [ ] Check direct search, image replacement, dragging from the margins, moving, resizing, invalid selections and cancellation.

- [ ] 复制链接应提示无图片；复制单图后重试；多图不发送，同一张的多种格式只发送一次。
- [ ] Check text-only rejection, single-image retry, multi-image rejection and one image with multiple formats.

- [ ] 弹窗选择、拖入、粘贴单张图片；核对 25 MB 限制及默认直搜及预览确认说明。
- [ ] 23 个来源站、8 个目标站；加拿大站手选、取消不发送、单次选择不改默认值。
- [ ] Verify both locales, toolbar uploads, manual choice on unsupported sites, cancellation and unchanged defaults.
