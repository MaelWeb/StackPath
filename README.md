# 栈途

面向前端开发者的中文 AI 全栈学习站。36 节短课包含示例、练习、解析与自测。围绕「智能邮件工单助手」，六个可独立下载的实战工程提供 18 项任务。课程和浏览器实验无需配置数据库。阶段 02 和 05 的本地工程分别使用 PostgreSQL 和 SQLite。全程无需模型密钥。

首页「今日任务」可直达课程、关联实验和实战。进入「能力诊断」可选择开发经验和目标岗位，通过 7 个工单场景获得推荐与解析，也可手动指定优先阶段。诊断结果随学习进度在本地备份，支持导入旧版进度。

首页「课程目录」旁的「知识图谱」通往 `#/map`。从 8 个前端概念出发，查看类比的适用范围，进入对应的课程、实验、实战和面试追问。例如，在 `#/map/abort` 比较断线和主动取消，再用邮件导入日志检查服务端是否停止执行。

各期进度、走查步骤和后续方向见[产品路线图](docs/roadmap.md)。

## 实验与配套工程

- `#/labs` 提供 17 个本地实验。试试在政策检索中将召回数从 1 调到 2，然后模拟模型编造期限，比较检索与生成错误。预测和复盘会随进度备份。
- `#/labs/review` 提供并发代码评审和六步 AI 辅助开发训练。每一步可记录独立判断与复验结果。
- `#/project` 提供阶段 01 的 ZIP 和自测结果导入。使用 Node.js 24.2+，详见[邮件导入与代码评审练习](workshop/README.md)。阶段 01 无需安装依赖。
- `#/project/02/kit` 提供[阶段 02 工单工程](workshop/tickets/README.md)。下载并完整解压后，在 tickets 目录运行 `npm ci`、`npm start`、`npm test`。首次安装需要联网，工程使用本机临时 PostgreSQL 17。可在 `#/labs/db-3` 先模拟事务回滚。
- `#/project/03/kit` 提供[阶段 03 流式草稿工程](workshop/drafts/README.md)。在解压根目录运行 `node drafts/server.mjs` 演示，另开终端执行 `node drafts/check.mjs`。可在 `#/labs/llm-5` 验证手动接管。
- `#/project/04/kit` 提供[阶段 04 政策检索工程](workshop/policy/README.md)。在解压根目录运行 `node policy/demo.mjs` 和 `node policy/check.mjs`。导入 policy-result.json。
- `#/project/05/kit` 提供[阶段 05 审批转派工程](workshop/agent/README.md)。运行 `node agent/server.mjs` 和 `node agent/check.mjs`，导入 agent-result.json。
- `#/project/06/kit` 提供[阶段 06 评测与发布工程](workshop/release/README.md)。运行 `node release/demo.mjs` 和 `node release/check.mjs`，导入 release-result.json。
- 每阶段的验收结果分开保存。阶段 01 导入 result.json，阶段 02 导入 tickets-result.json，阶段 03 导入 drafts-result.json。导入不会自动勾选实战任务。
- 开发服务器和生产构建都通过 [workshop/build.ts](workshop/build.ts) 按文件清单生成各阶段 ZIP。运行 `node --test` 验证打包内容、无依赖工程的初始失败与参考实现，以及报告兼容性。运行 `npm ci --prefix workshop/tickets` 后执行 `node workshop/tickets/verify.mjs` 检查阶段 02 的 PostgreSQL 行为、退出码和报告。开发时请在解压目录练习，保留仓库内初始代码的预期失败行为。

## 作品与求职

首页可进入 `#/career` 填写并导出 Markdown 作品集，`#/career/roles` 做岗位关键词对照，`#/career/interview` 进行分阶段追问。岗位要求和面试回答随本地学习备份保存，不会加入作品集。导出前请检查个人填写的内容是否包含机密信息。

## 本地运行

使用 Node.js 24 和 npm，在项目根目录执行 `npm ci`，然后执行 `npm run dev`。`npm run lint` 检查源码，`npm run build` 执行类型检查并构建到 `dist/`，`npm run preview` 在本地预览静态构建。

## 部署到 Vercel

站点由 Vercel 托管，GitHub Actions 只负责检查，不再发布。

1. 在 Vercel 导入本 GitHub 仓库。框架预设选择 Vite，构建命令为 `npm run build`，输出目录为 `dist`，Node.js 版本选择 24。
2. 推送到 `main` 后，Vercel 自动构建并发布生产环境；每个拉取请求会得到独立的预览地址，网址见 Vercel 控制台或拉取请求中的 Vercel 评论。
3. `.github/workflows/ci.yml` 在拉取请求和推送到 `main` 时运行代码检查、站点测试、工单实战验收和生产构建。建议在仓库分支保护中把它设为必需检查。

使用相对资源路径和哈希路由，不需要服务器重写规则或环境变量。进度、笔记和偏好仅写入当前浏览器的本地存储；清除站点数据会丢失记录。切换设备、浏览器或站点地址前，点击头像导出备份，在新站点导入。不要记录凭据或机密信息。
