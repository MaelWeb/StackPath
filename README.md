# 栈途

面向前端开发者的中文 AI 全栈学习站。36 节短课包含示例、练习、解析与自测。六个实战里程碑串起一个智能邮件工单助手。示例是教学片段，不在浏览器内执行，不需要模型密钥或数据库。

后续方向、建议优先级和分期验收目标见[产品路线图](docs/roadmap.md)。

## 本地运行

使用 Node.js 24 和 npm，在项目根目录执行 `npm ci`，然后执行 `npm run dev`。`npm run lint` 检查源码，`npm run build` 执行类型检查并构建到 `dist/`，`npm run preview` 在本地预览静态构建。

## 部署到 Vercel

站点由 Vercel 托管，GitHub Actions 只负责检查，不再发布。

1. 在 Vercel 导入本 GitHub 仓库。框架预设选择 Vite，构建命令为 `npm run build`，输出目录为 `dist`，Node.js 版本选择 24。
2. 推送到 `main` 后，Vercel 自动构建并发布生产环境；每个拉取请求会得到独立的预览地址，网址见 Vercel 控制台或拉取请求中的 Vercel 评论。
3. `.github/workflows/ci.yml` 在拉取请求和推送到 `main` 时运行 `npm run lint`、`node --test` 与 `npm run build`。建议在仓库分支保护中把它设为必需检查。

使用相对资源路径和哈希路由，不需要服务器重写规则或环境变量。进度、笔记和偏好仅写入当前浏览器的本地存储；清除站点数据会丢失记录。切换设备、浏览器或站点地址前，点击头像导出备份，在新站点导入。不要记录凭据或机密信息。
