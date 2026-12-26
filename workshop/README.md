# 工单助手 · 邮件导入与代码评审

使用 Node.js 24.2 或更高版本，在解压目录运行命令。无需安装依赖、密钥或数据库。只用模拟邮件。服务仅监听本机，任务保存在内存中，退出后清空。不要用于生产。

## 先复现，再修复

1. 运行 `node check.mjs`。初始版本故意缺少校验、异步进度和取消逻辑，预期三项失败，退出码为 1。
2. 运行 `node server.mjs`，打开 http://127.0.0.1:3030 。尝试缺少主题、超长主题和正常样本。观察任务是否瞬间显示完成。
3. 修改 starter.mjs，重启服务，每次只修一项。用另一终端再次运行 `node check.mjs`，将生成的 result.json 导入站点实战页。报告只含版本和三个布尔值，不含源代码或邮件。
4. 通过后运行 `node check.mjs --reference` 对照参考实现。运行 `node server.mjs --reference` 可手动验证参考版，先按 Ctrl+C 停止旧服务。参考版验收不会写入个人报告。

## 实现契约

- validate 接受 1 到 100 封邮件，每封 id、subject 均为非空字符串，去除空白后仍须有内容，原始长度不超过 80 个 JS 字符串单元。成功返回空字符串，否则返回错误说明。
- start 立即返回 job、done 和 cancel。job 包含唯一 id、total、count、status，初始为 running。按顺序等待 read(mail, signal)，成功后才增加 count。done 在处理结束后兑现。终态为 done、cancelled 或 failed。
- 每次读取完成及终止时调用 log，包含任务 id、耗时 elapsedMs、进度、状态和原因 reason。取消时传递 AbortSignal，区分 user 和 shutdown。已取消的读取即使晚到也不能增加计数。异常读取应记录 read-error。
- server.mjs 已实现 POST /imports（JSON 数组，202 或 400）、GET /imports/:id 和 DELETE /imports/:id。每次模拟读取耗时 600 毫秒。index.html 每 250 毫秒查询一次进度。

## 手动验收与排错

同时开始两批导入，其中一批到 2/6 时取消，另一批应继续到 6/6。再启动一批并按 Ctrl+C，确认终端出现 shutdown 日志后退出。自动验收覆盖处理逻辑，手动检查 HTTP、界面和进程信号。

如果进度直接跳到 100%，检查是否在 read 兑现之前就增加了 count。如果取消后计数还在增加，检查 signal 是否传入 read，以及等待返回后有没有再次检查信号。端口占用时先停止此前启动的服务。若断言没有结束，检查 done 是否能在取消和异常时结束。

## AI 辅助代码评审

运行 `node review.mjs`。先按注释添加并发断言，记录失败，再向 AI 请求两种修复建议。要求保留组织隔离，不引入服务依赖。单进程演示可以把最终查重和写入放在同一个无等待的代码段中。多进程下需要共享存储的联合唯一约束与冲突处理。记录你接受、拒绝的建议及复验结果。

<details>
<summary>写完自己的测试后，展开查看一组对照断言</summary>

把下面的代码加到 review.mjs 末尾，先观察未经修复的版本如何失败。若已经写了相同样本的测试，换一个未使用过的邮件编号。

```js
const before = tickets.length
const [left, right] = await Promise.all([create('A', 'M42'), create('A', 'M42')])
assert.equal(left.id, right.id)
assert.equal(tickets.length, before + 1)
assert.notEqual((await create('B', 'M42')).id, left.id)
```

修复提示：在异步等待结束后再次按组织和邮件号查找，命中就直接返回。在单个 JS 进程中，最终查询与写入之间不再让出执行权。换成真实数据库后，保留并发测试，在事务内依赖唯一约束处理竞争。

</details>
