# 阶段 02 · 可恢复的工单系统

接着阶段 01 的导入任务，用 PostgreSQL 17 保存邮件、工单和操作记录。你要证明重复投递只有一张工单，并发认领只有一位赢家，重启后仍能找回相同结果。

## 运行

解压整个 ZIP，保留父目录中的 inbox.json 和 reference.mjs。它们是上一阶段的模拟邮件和导入器。使用普通用户、Node.js 24.2+ 和 npm，在含 package.json 的 tickets 目录运行下列命令。

```sh
npm ci
npm start
npm test
```

首次安装需联网获取 pg 和当前平台的 PostgreSQL 二进制文件。无需预先安装数据库或 Docker。请勿使用 root 运行。每次命令在本机回环地址和随机端口启动独立的临时数据库，在一次运行内复用数据目录重启。结束时清理本次实例，下一次从空库开始。只使用模拟数据。此处组织由练习脚本指定，真实服务应从已认证的会话取得组织身份。

先读 npm start 的输出。它会导入 6 封来信，再模拟提交成功但丢失响应，重启数据库并重发第二封。观察返回编号、认领成功人数、跨组织查询结果和事件表。初始版本故意存在问题，npm test 应显示三项未通过并以退出码 1 结束。

## 修改 starter.mjs

1. 在 setup 中建立组织内唯一的邮件和工单。给 emails 添加 (org, message) 联合主键。tickets 同时约束 (org, message) 与 (org, id)，用带 org 的外键连接到 emails。events 的 (org, ticket) 必须对应同组织的工单。find 只返回本组织的工单，找不到返回 null。
2. 让 deliver 在一个事务里保存邮件、工单和 created 日志。使用 PostgreSQL 的 ON CONFLICT 处理唯一冲突。并发重试只返回原工单，保留原负责人，不重复写 created。可以使用 database.mjs 提供的 transaction(pool, async db => ...)。事务内查询须全部通过 db 执行。
3. 在 claim 里用一次带组织、编号和 owner IS NULL 条件的 UPDATE 尝试认领。只有更新一行才写入 claimed 日志并返回 true，其他情况返回 false。日志写入失败时回滚业务变更并重新抛出异常。不可用内存锁代替数据库约束。

每修一处就运行 npm test。将 tickets-result.json 导入栈途阶段 02。报告只有版本与三项布尔值，不包含数据库内容。测试覆盖多个数据库连接、事务回滚、正常关库再启动，不涵盖断电或跨机故障。

## 排错与复盘

- 安装时报缺少平台包，确认 npm 没有忽略 optional 依赖，且当前系统支持 embedded-postgres 的二进制包。设置 PG_DEBUG=1 可查看数据库日志。
- 出现 23505 时检查写入冲突是否被处理。出现 23503 时检查外键是否包含组织。测试主动触发 23514 模拟认领日志异常，检查回滚后 owner 是否仍为空。
- 对照运行 npm run reference 和 npm start -- --reference。参考实现为 solution.mjs，不会覆盖你的代码或生成个人报告。主键序列可能跳号，请依据返回的工单编号和记录数判断重复。
- 复盘时给出两条证据。哪条数据库约束阻止重复工单？为何认领与日志必须使用同一条连接？
