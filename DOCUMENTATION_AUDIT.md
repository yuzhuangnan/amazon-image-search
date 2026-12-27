# V3.4.1 文档同步检查 · 2026-12-27

- 同步双语 README、下载链接、更新说明、商店文案、隐私政策及网页、发布指南和检查单。自动发布只提交安装包，后台文案不自动同步。
- Chrome 和 Edge 实测：复制图片地址被拦截，改为复制图片后原页重试成功；弹窗也返回相似商品。多图片项和单项多格式由双语模拟测试覆盖，未作实机多图验证。
- 未新增权限。商店送审及上架状态以各自后台为准。以下保留历史记录。

# V3.4.0 文档同步检查 · 2026-12-27

- 中英文 README、商店文案、双语隐私页、更新记录、发布指南及检查单已按 23 个来源站、8 个目标站和弹窗搜图同步。
- 运行 `node tests/smoke.cjs` 和 `node tests/verification-test.cjs`；模拟测试不代替实机验收。安装包只包含扩展运行文件。
- 版本说明不是商店上线证明。以下为历史记录。

# V3.3.0 文档同步检查

日期：2026-11-04。范围：本地仓库文档；不修改运行代码、不提交商店、不自动推送 GitHub。

## 已同步

| 资料 | 修订 |
| --- | --- |
| PUBLISHING_GUIDE.md | 从 V3.0.5/Chrome 首次上架说明改为 V3.3.0 双商店更新流程 |
| EDGE_PUBLISHING_GUIDE.md | 补充 Edge 原项目、包、Public 意向、隐私验证、两语言、认证状态排查 |
| STORE_SUBMISSION_CHECKLIST.md | 移除 3.0.3 当前版标记及跨版本已通过勾选，按本次提交重新核查 |
| STORE_LISTING.md | 中英文同步国家站、在线超时、关闭提示、无自动回退、站点设置保存及审核步骤 |
| README.md / README_EN.md | 统一当前检测语义、资料导航、英文名称；移除未经逐版本测试的最低版本承诺 |
| CHANGELOG.md | 补充 3.3.0 中英文当前行为说明，保留历史版本与改进记录 |
| PRIVACY.md / PRIVACY_EN.md | 补齐英文政策、首选/最近站点保存及确认后清理边界 |
| docs/index.html | 从两份政策源文生成中英文页面，修复网页与 Markdown 内容漂移 |
| docs/generate_privacy.py | 提供可重复生成政策网页的方法，无外部依赖 |
| store-assets/raw-runtime/README.md | 明确 3.0.3 原始截图不可重标成 3.3.0 |

## 不得混同的状态

1. 源码 manifest 当前为 3.3.0，不等于两家商店当前公开版本均为 3.3.0。
2. 包内中英文资源已存在，不等于后台两种语言详情均已保存或上线。
3. 23 个配置域名，不等于 23 个站点搜图都可用或均已回归通过。
4. 在线观察超时为无法确认；没有自动截图回退；本地上传仍可能显示确认失败原因。
5. 不保存检测历史，不等于不保存临时任务或国家站设置。
6. 仓库文档修订不等于新运行版本，不覆盖历史 Release 安装包，也不重标历史截图。

## 仍需核对

- 本轮未进入两家商店后台，未核实当前上传、认证和发布状态。
- 公共 Pages 部署目标为 https://yuzhuangnan.github.io/amazon-image-search/ 。本轮网页读取工具无法访问，不能认定可达或已失败；需部署后另行验证。
- 新英文隐私网页为本地修订，须同步部署后才能视为对外可见。
- 当前商店宣传图片的版本一致性、英文图片及各店尺寸尚未重新验收；历史图不修改像素或冒充新证据。
- 现有发布 ZIP 是否与对应源码完全一致需在下一次上传前检查，本次不重打包。
- 本轮不改变软著已确认截图及原运行源码，不声称完整回归测试已通过。

## 官方资料

- [Chrome 更新原项目](https://developer.chrome.com/docs/webstore/update)
- [Edge 发布、隐私及语言详情](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension)
- [Edge 更新与认证状态](https://learn.microsoft.com/en-us/microsoft-edge/extensions/update/update-extension)

以上于 2026-11-04 查询。具体字段按实际控制台为准。

## 以后更新

修改任一政策 Markdown 后运行 `python3 docs/generate_privacy.py`，一并审阅生成页。
更新软件功能时先核对清单和语言资源，再同步两份 README、商店文案、隐私源文、
生成页和版本记录。后台发布结果另行留证，不提前勾选完成。
