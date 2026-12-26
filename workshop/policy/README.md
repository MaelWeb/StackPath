# 阶段 04 · 用购买日期选择政策

Node.js 24.2+，无需安装依赖。在解压根目录运行 `node policy/demo.mjs` 看两组检索结果，`node policy/check.mjs` 验收，导入 policy-result.json。给命令加 --reference 可对照参考实现。初始三项应失败。

只改 policy/starter.mjs。data.mjs 含两版虚构政策和 20 个已标注问题。先检查退货条款的边界，再实现检索和回复。

1. active 只接受真实日历日期 YYYY-MM-DD。购买日满足 from ≤ date < until 才返回条款，日期无效时返回空数组。
2. search 返回带 score 的正分候选，按分数降序取前三名。keyword 只匹配 keyword 字段。hybrid 叠加同义概念相似度。每个主题是一维，问题命中 N 个主题时与各命中主题的余弦为 1/√N。此处用词典模拟向量，不需要外部服务。比较命中数，禁止在检索时读取 expected。
3. answer 只有唯一候选时返回 {status:'draft',text:原文,citation:{id,version}}。无依据、多意图或条款冲突时返回 {status:'manual',text:转人工说明,citation:null}。grounded 严格核对草稿、编号和版本，转人工不算有依据的草稿。

排错时区分两种情况。若 R2 未进入候选，先查日期过滤和召回。若命中 R2 却输出 90 天，检查最终生成与原文的差异。记录各一个失败样例。小样本上的命中率不可推断实际售后准确率。
