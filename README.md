# 栈途

面向前端开发者的中文 AI 全栈学习站。36 节短课包含示例、练习、解析与自测。六个实战里程碑串起一个智能邮件工单助手。示例是教学片段，不在浏览器内执行，不需要模型密钥或数据库。

## 本地运行

使用 Node.js 24 和 npm，在项目根目录执行 `npm ci`，然后执行 `npm run dev`。`npm run lint` 检查源码，`npm run build` 执行类型检查并构建到 `dist/`，`npm run preview` 在本地预览静态构建。

## 免费部署到 GitHub Pages

1. 在 GitHub 创建空的公开仓库，把本项目（包括 `.github/workflows/pages.yml`）推到 `main`。公开前确认源码不含私人笔记或内部项目资料。
2. 打开仓库 Settings → Pages，在 Build and deployment 下选择 GitHub Actions。
3. 如果首次推送时还没启用 Pages，在 Actions → GitHub Pages → Run workflow 选择 `main` 重新运行。后续推送到 `main` 将自动检查、构建并发布；网址见成功的 deploy 任务。

使用相对资源路径和哈希路由，不需要自定义域名、服务器或重写规则。进度、笔记和偏好仅写入当前浏览器的本地存储；清除站点数据会丢失记录。切换设备、浏览器或站点地址前，点击头像导出备份，在新站点导入。不要记录凭据或机密信息。
