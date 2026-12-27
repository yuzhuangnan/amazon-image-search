# 自动发布 / Release automation

## V3.4.0 首次实发记录 · 2026-12-27

- 仓库 `yuzhuangnan/amazon-image-search`，标签 `v3.4.0`，提交 `45ec0e65f96f5580960a7070940438ded2c514b4`。[工作流记录](https://github.com/yuzhuangnan/amazon-image-search/actions/runs/52074585853) · [正式发行页](https://github.com/yuzhuangnan/amazon-image-search/releases/tag/v3.4.0)。
- 自动检查通过。stable.zip（手动安装）与 store.zip（商店提交）均含 31 个运行文件，SHA-256 同为 `3640fcc9a6a2efd85795c4b4bb7e76d5584c39fe6d3df41e595d4ea7926fb19b`。另附 SHA256SUMS.txt。
- Edge 返回提交成功。Chrome 首次身份校验失败，修正后仅重试 Chrome，返回 `PENDING_REVIEW`。这是送审时的记录，不表示已经上架。

## 下次发版操作顺序

1. 在开发分支修改代码和 manifest 版本。新增运行文件同步加入 [打包白名单](scripts/package.mjs)。在 CHANGELOG.md 新增独立的 `## X.Y.Z`，含 `### 简体中文` 和 `### English`，更新安装包名。核对双语 README、商店说明、截图及隐私披露。
2. 在干净副本中运行下列命令。dist 已存在时用新副本，不覆盖旧包。解压 stable.zip，在 Chrome、Edge 加载并验收。检查中英文、右键、框选、剪贴板、弹窗及不支持站点的取消路径。

```sh
node tests/smoke.cjs
node tests/verification-test.cjs
node tests/publish.test.mjs
node tests/queue.test.mjs
node scripts/package.mjs
```

3. 验收后合入 main；在 [Actions](https://github.com/yuzhuangnan/amazon-image-search/actions/workflows/release.yml) 选 main → Run workflow 预检。对照[提交清单](STORE_SUBMISSION_CHECKLIST.md)确认没有待审版本或需保留的草稿，目标版本高于两店已提交版本。商店文案、截图、隐私声明不随 ZIP 更新，按需先在后台处理。
4. 仅在确认正式发布时执行。以下为模板，X.Y.Z 替换成实际版本。确认仓库、账号有写权限，工作区干净，HEAD 等于已验收的 origin/main，远端无同名标签。任一步异常就停止，不强推或移动旧标签。

```sh
gh auth status
git remote -v
git switch main
git pull --ff-only origin main
git status --short
git rev-parse HEAD origin/main
node -p 'require("./manifest.json").version'
git ls-remote origin refs/tags/vX.Y.Z
# 核对后才执行下一行：直接触发正式发布
git push origin HEAD:refs/tags/vX.Y.Z
```

5. 查看 [release.yml](.github/workflows/release.yml)：check → release → Chrome 与 Edge 并行，Edge 分为 edge-upload 和 edge-submit。检查两个 ZIP 与校验文件，再分别记录商店回执。跳过不算提交；审核通过后还要核对两个公开商店的版本。

## 审核排队（可选，默认关闭）

仅适用于包含新版工作流的标签。不要重跑原 v3.4.1 的旧任务。一次性标签 v3.4.1-queue 仅用于接入原版本：验证原标签提交和商店 ZIP 的 SHA-256，不创建 Release，不重传 Edge 草稿，只查询 Chrome 再按需上传、提交，以及尝试提交已核对的 Edge 草稿。该标签不是新安装版本，请勿移动或重复创建。后续正常版本仍使用 vX.Y.Z。

1. 合入 main 后设置仓库变量 `REVIEW_QUEUE_ENABLED=true`。在 Actions → Store review queue → Run workflow 选 main，只预览，不送审。定时任务每 6 小时检查一次，仅使用 GitHub Actions 权限，不直接读取商店密钥。
2. 只考虑最近一次标签发布，核对最新正式 Release 版本和触发标签的提交。新版本取代旧任务，不逐个补发。目标任务须在 `WAITING_FOR_PREVIOUS_REVIEW` 步骤失败；因此排队时原运行显示红色。每次最多重跑一个商店，均等待时轮流处理，满 21 天或已重跑 84 次后停止。
3. Chrome：更早版本在审则等待；同版或更新版本已上线或在审则不上传。已批准待发布、拒审、状态不明等需人工检查。不要在排队期间另建或修改草稿。
4. Edge：仅当上传已成功且送审明确返回 InProgressSubmission，才允许重试送审。核对后台草稿后将 `EDGE_QUEUE_TAG` 设为该标签（含 v）。微软提交的是当前草稿，无法保证它未被人工替换。排队期间不要修改草稿；修改前先清空该变量并确认没有正在执行的任务。未设置时 Edge 不自动重试。
5. 紧急暂停：将 REVIEW_QUEUE_ENABLED 设为 false，检查已启动的任务。遇到未知错误请看后台，不要盲目重跑。队列只重试送审，不撤审、不代替商店审核、不保证上一版已公开上线。

[Chrome 状态](https://developer.chrome.com/docs/webstore/api/reference/rest/v2/publishers.items/fetchStatus) · [Edge 错误码](https://learn.microsoft.com/en-us/microsoft-edge/extensions/update/api/addons-api-reference) · [GitHub 单任务重跑](https://docs.github.com/en/rest/actions/workflow-runs#re-run-a-job-from-a-workflow-run)

## 已启用的配置与故障处理

- 仓库变量 `CHROME_ENABLED=true`、`EDGE_ENABLED=true`。两个同名小写发布环境 chrome、edge 仅允许标签 `v*.*.*`。工作流检查标签与 manifest 一致且提交属于 main 历史，不保证是最新提交。
- Chrome：身份池 `ais-release`，提供方 `github`；GitHub 使用短期身份，不保存 Google 私钥。Chrome 开发者后台已绑定专用服务账号。Google 校验的主体为 `repo:yuzhuangnan@72691901/amazon-image-search@1319211716:environment:chrome`，通过后映射到原授权主体 `repo:yuzhuangnan/amazon-image-search:environment:chrome`。同时限制仓库和所有者编号、push 事件、版本标签及该标签下的 .github/workflows/release.yml。
- 若 Google 提示 attribute condition 拒绝，先用 `gh api repos/yuzhuangnan/amazon-image-search/actions/oidc/customization/sub` 核对实际前缀、环境及映射，不要移除验证条件。
- Edge：本次 API 密钥记录到期日 **2027-03-09**，到期前在 Partner Center 轮换，更新 edge 环境的密钥；核实新凭据有效后再停用旧凭据。
- 失败先查相应后台。如果已送审，不重复提交；如果已有上传草稿，先核对包再决定是否从后台继续。只有确认未上传时才在 Actions 重跑失败的商店任务，不重建 Release。需要改运行代码时发新版本。

## 初次配置与恢复

只在 main 合入并验收后，由维护者推送与 manifest.json 一致的正式标签（例如 v3.4.0）。普通提交不发布。Actions → Extension release → Run workflow 只运行本地模拟测试和打包，不创建 Release 或送审。

1. 同步版本号、中英文更新记录、隐私政策和商店资料。确认两个后台没有其他待审提交或需保留的草稿。
2. 保护 main、v* 标签和发布工作流。设置 chrome 和 edge 环境只允许受保护的正式标签，建议要求人工审批。不要对外部贡献者的代码开放发布密钥。
3. Google Cloud：启用 Chrome Web Store API 和 IAM Credentials API。使用专用服务账号、GitHub OIDC 工作负载身份联合，仅允许仓库 ID 1319211716、所有者 ID 72691901、refs/tags/v 开头的正式标签、chrome 环境及本发布工作流。只授予此身份对该服务账号的 Workload Identity User，不授项目管理权限。开发者后台授权该服务账号后，chrome 环境填写 GCP_PROVIDER 和 GCP_SERVICE_ACCOUNT 变量。
4. Edge：Partner Center 的发布 API v1.1 生成凭据。edge 环境设置 EDGE_CLIENT_ID 变量和 EDGE_API_KEY 密钥。记录到期日，轮换时不要把密钥写入日志、聊天或版本库。
5. 准备完成后分别设置仓库变量 CHROME_ENABLED 和 EDGE_ENABLED 为 true。未启用的商店将跳过，不能视为已提交。发布后在后台核对审核状态，失败前先核对是否已经上传或送审，不重复提交。
6. 打包白名单在 scripts/package.mjs；新增运行文件须同步更新。使用干净目录运行 node scripts/package.mjs；输出 dist/，若存在则停止。商店详情、图片和合规声明仍需单独维护。

Only matching version tags on main history publish. Manual runs are checks only. Store jobs are opt-in and independent. A successful submission is not approval. Verify the live version in both dashboards. Do not commit credentials.

[Chrome API](https://developer.chrome.com/docs/webstore/using-api) · [Edge API](https://learn.microsoft.com/en-us/microsoft-edge/extensions-chromium/publish/api/using-addons-api) · [GitHub OIDC](https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-google-cloud-platform)
