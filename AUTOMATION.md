# 自动发布 / Release automation

只在 main 合入并验收后，由维护者推送与 manifest.json 一致的正式标签（例如 v3.4.0）。普通提交不发布。Actions → Extension release → Run workflow 只运行本地模拟测试和打包，不创建 Release 或送审。

1. 同步版本号、中英文更新记录、隐私政策和商店资料。确认两个后台没有其他待审提交或需保留的草稿。
2. 保护 main、v* 标签和发布工作流。设置 chrome 和 edge 环境只允许受保护的正式标签，建议要求人工审批。不要对外部贡献者的代码开放发布密钥。
3. Google Cloud：启用 Chrome Web Store API 和 IAM Credentials API。使用专用服务账号、GitHub OIDC 工作负载身份联合，仅允许仓库 ID 1319211716、所有者 ID 72691901、refs/tags/v 开头的正式标签、chrome 环境及本发布工作流。只授予此身份对该服务账号的 Workload Identity User，不授项目管理权限。开发者后台授权该服务账号后，chrome 环境填写 GCP_PROVIDER 和 GCP_SERVICE_ACCOUNT 变量。
4. Edge：Partner Center 的发布 API v1.1 生成凭据。edge 环境设置 EDGE_CLIENT_ID 变量和 EDGE_API_KEY 密钥。记录到期日，轮换时不要把密钥写入日志、聊天或版本库。
5. 准备完成后分别设置仓库变量 CHROME_ENABLED 和 EDGE_ENABLED 为 true。未启用的商店将跳过，不能视为已提交。发布后在后台核对审核状态，失败前先核对是否已经上传或送审，不重复提交。
6. 打包白名单在 scripts/package.mjs；新增运行文件须同步更新。使用干净目录运行 node scripts/package.mjs；输出 dist/，若存在则停止。商店详情、图片和合规声明仍需单独维护。

Only matching version tags on main history publish. Manual runs are checks only. Store jobs are opt-in and independent. A successful submission is not approval. Verify the live version in both dashboards. Do not commit credentials.

[Chrome API](https://developer.chrome.com/docs/webstore/using-api) · [Edge API](https://learn.microsoft.com/en-us/microsoft-edge/extensions-chromium/publish/api/using-addons-api) · [GitHub OIDC](https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-google-cloud-platform)
