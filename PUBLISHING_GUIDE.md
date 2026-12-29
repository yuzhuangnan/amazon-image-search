# Chrome / Edge 发布与更新指南

文档基线：V3.5.0。核对日期：2026-12-29。
这是操作指南，不是商店已上传、已审核或已发布的证明。

常规更新请先看[自动发布流程](AUTOMATION.md)。自动送审后不要重复手动提交。

## 1. 固定入口与资料

| 项目 | 位置 |
| --- | --- |
| Chrome 控制台 | https://chrome.google.com/webstore/devconsole |
| Chrome 商店项目 | https://chromewebstore.google.com/detail/mdblocedlglimbgfngdmoahedmpmhplb |
| Edge 控制台 | https://partner.microsoft.com/dashboard/microsoftedge/overview |
| Edge 商店项目 | https://microsoftedge.microsoft.com/addons/detail/ododnlnfecpbhohjnlpjdialjodhiefk |
| 代码与发行包 | https://github.com/yuzhuangnan/amazon-image-search |
| 中英文商店文案 | [STORE_LISTING.md](STORE_LISTING.md) |
| 提交前逐项核对 | [STORE_SUBMISSION_CHECKLIST.md](STORE_SUBMISSION_CHECKLIST.md) |
| Edge 专项指南 | [EDGE_PUBLISHING_GUIDE.md](EDGE_PUBLISHING_GUIDE.md) |
| 隐私政策源文 | [中文](PRIVACY.md) / [English](PRIVACY_EN.md) |

已有商店项目应在原项目更新，不要因版本更新重复创建同名项目。

## 2. 版本和安装包

当前源码的 manifest 版本为 `3.5.0`。对应商店包命名为
`amazon-image-search-v3.5.0-store.zip`；上传前仍需验证实际 ZIP 存在且内容正确。
根目录必须有 `manifest.json`，包含它引用的全部脚本、样式、图标及 `_locales`。
只包含运行文件，不纳入 Git、证件、软著联系人、文档审阅包、缓存或调试日志。
不要上传 GitHub 自动生成的 Source code ZIP，也不要直接拿带外层目录的本地安装包提交。

更新运行代码、清单或包内资源时，版本号应高于商店上一提交版本。
若商店已经使用 `3.5.0`，下次代码更新应另定更高版本，不覆盖旧标签或假装降版。
仅补充仓库文档不需要改运行版本；商店详情或隐私字段变化应在原项目同步并按控制台流程审核。
本次稳定包与商店包内容相同。检查 popup.html、popup.js、popup.css 和 image-utils.js 均已包含。

## 3. Chrome 更新流程

1. 登录原开发者账号，打开上述原项目。
2. 需要更新包时，在 Package 上传更高版本的完整商店 ZIP。
3. 在 Store listing 分别核对简体中文和 English，不把两种语言混放进同一个摘要。
4. 同步 Privacy practices、权限理由、单一用途、隐私网址及测试说明。
5. 保持已确认的发布范围；本项目意向为 Public，不因本指南自动改成 Unlisted。
6. 核对必填项后提交审核；自动发布或审核后手动发布由实际发布计划决定。
7. 区分草稿、审核中、审核通过待发布、已发布；更新提交不代表用户已经收到新版本。
8. 发布后从商店安装，核对扩展版本与功能，并记录证据。

首次注册、身份核验、费用或账号要求以控制台为准；不在此写死费用与审核时长。
交易者/非交易者按实际经营身份如实申报，不为省验证选择不符合事实的类型。

## 4. Edge 更新流程

进入原项目，依次核对 Packages、Availability、Properties、Privacy 和各语言详情，
再补充认证测试说明并发布。完整操作及隐私 URL 排查见 [Edge 专项指南](EDGE_PUBLISHING_GUIDE.md)。

## 5. 隐私政策网址

仓库的 Pages 源页为 `docs/index.html`，发布目标地址为：
https://yuzhuangnan.github.io/amazon-image-search/

该地址是部署目标，不是本轮已验证可访问的结果。提交前用未登录窗口检查 HTTPS、
最终响应及中英文正文。不要误填不存在的 `/privacy.html`，不要填本地路径。
若不可访问，先检查 GitHub Pages 实际发布分支、目录和部署结果，再在控制台重试。
不要把 GitHub 代码查看页能打开，等同于商店已经通过隐私网址验证。

## 6. 素材与测试

现有 `store-assets/raw-runtime` 为 3.0.3 历史取证，不能改标成 3.5.0。
`store-assets/screenshots` 是排版后的宣传图，不等同当前真机验收。
当前版本取证、商店尺寸和文字应分别核查；软著裁剪图不能不检查尺寸就直接上传商店。
中英文名称和提示以 `_locales` 与当前代码为准。

测试至少覆盖：Amazon CDN 在线搜索、站外图片定位与框选、剪贴板、国家站选择、
提示关闭、明确错误与在线确认超时。在线超时仅表示未确认，不能标记成确定失败。
识别 23 个来源站，仅提供 8 个搜索目标。

## English summary

This guide targets source version 3.5.0, not a claim about either store's live version.
Update the existing store item, verify the complete package, and maintain separate Chinese
and English listings. Repository documentation changes do not create a new runtime release.
Confirm the public privacy page and the store's actual review/publication state before release.

## 官方依据

- [Chrome：更新原商店项目](https://developer.chrome.com/docs/webstore/update)
- [Chrome：图片规格](https://developer.chrome.com/docs/webstore/images)
- [Edge：发布流程、隐私和多语言详情](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension)
- [Edge：更新及认证状态](https://learn.microsoft.com/en-us/microsoft-edge/extensions/update/update-extension)

以上链接于 2026-11-04 核对；最终按当时控制台字段执行。

## V3.5.0 验收 / Acceptance

- [ ] 默认直搜；预览可换图、重新粘贴、灰边起拖、移动和缩放。无效选区禁用搜索，取消不发送。
- [ ] Check direct search, image replacement, dragging from the margins, moving, resizing, invalid selections and cancellation.

- [ ] 复制链接应提示无图片；复制单图后重试；多图不发送，同一张的多种格式只发送一次。
- [ ] Check text-only rejection, single-image retry, multi-image rejection and one image with multiple formats.

- [ ] 弹窗选择、拖入、粘贴单张图片；核对 25 MB 限制及默认直搜及预览确认说明。
- [ ] 23 个来源站、8 个目标站；加拿大站手选、取消不发送、单次选择不改默认值。
- [ ] Verify both locales, toolbar uploads, manual choice on unsupported sites, cancellation and unchanged defaults.
