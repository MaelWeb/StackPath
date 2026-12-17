import type { Lesson } from './types'

export const agent: Lesson[] = [
  {
    id: 'agent-1',
    title: 'Agent Loop 还是固定工作流？',
    minutes: 16,
    intro: '一封邮件只问发票怎么开，另一封却说“上次答应的还没到账”，两封都要让模型自己规划吗？',
    sections: [
      {
        title: '先看谁来决定下一步',
        body: '固定工作流像前端路由表，分支可以很多，但通往哪里由代码决定。模型给邮件分类，程序按类别检索文档、生成草稿，这仍是工作流。只有当模型读完本轮结果，再决定查哪个工具、是否继续时，才需要用循环把决策权交给它。',
      },
      {
        title: '让观察结果改变计划',
        body: '开票问题按固定步骤检索开票指南即可。“上次答应的”缺少指代，助手可以先查同一会话的历史，发现上次承诺退款，再查对应工单。若历史里说的是补开发票，就不该查退款。每次工具返回的事实都可能改变下一步，这才是循环带来的收益。',
      },
      {
        title: '把停止条件留在程序里',
        body: '循环和轮询一样，不能只等对方说结束。模型可能反复请求同一条记录，也可能在信息不足时提前作答。程序要限制轮次、耗时和可用工具，核对关键证据后才接受草稿。预算用完仍无结论时，保留查询记录，请人工接手，不要把最后一次猜测当成答案。',
      },
    ],
    language: 'TypeScript',
    code: `const tools = { history: '关联工单 T7', ticket: 'T7 退款审核中' }
type Step = keyof typeof tools | 'finish'
function decide(notes: string[]): Step {
  if (notes.length === 0) return 'history'
  return notes.length === 1 && notes.includes('关联工单 T7') ? 'ticket' : 'finish'
}
function runLoop(limit: number) {
  const notes: string[] = []
  for (let i = 0; i < limit; i++) {
    const step = decide(notes)
    if (step === 'finish') return notes.includes('T7 退款审核中') ? '可起草' : '转人工'
    notes.push(tools[step])
  }
  return '转人工'
}`,
    explanation: '这里用确定性函数模拟模型决策，两条字符串模拟只读工具。传入 3 时，前两轮分别取得工单号和审核状态，第三轮请求结束，程序核对证据后返回“可起草”。传入 2 时还没等到结束信号就触及上限。真实模型返回的工具名和参数还要在运行时校验。',
    task: '让历史工具返回“未找到关联工单”，再模拟决策器连续两次要求查历史。要求两种情况下都转人工，且同一份历史最多读取一次。',
    solution: '在 runLoop 内建一个 Set，处理完 finish 分支后检查集合；若已包含 step 就立即返回“转人工”，否则先记录再读工具。用数组记录实际读取顺序。原始数据运行三轮应读 history、ticket；空历史和连续查历史都只读 history 一次。真实工具带参数时，去重键还要包含规范化参数。',
    quiz: {
      question: '哪项需求最值得引入由模型决定下一步的循环？',
      options: ['每封邮件都要先分类再生成摘要', '历史记录可能引出不同线索，需要沿线索选择下一项查询', '工具偶尔超时，需要最多重试两次'],
      correct: 1,
      reason: '关键在于下一步是否依赖事先难以枚举的观察结果。固定顺序和有上限的重试用普通代码更容易预测和测试。',
    },
    resource: {
      name: 'LangGraph：工作流与智能体',
      url: 'https://docs.langchain.com/oss/javascript/langgraph/workflows-agents',
    },
  },
  {
    id: 'agent-2',
    title: '上下文工程与记忆',
    minutes: 15,
    intro: '客户刚改口说“不用退款了”，助手却根据昨天的摘要继续起草退款说明，问题出在哪？',
    sections: [
      {
        title: '上下文是一次调用的视图',
        body: '把一次模型调用看成组件的一次渲染。数据库里保存完整状态，选择器只取当前组件需要的字段。上下文工程也要做选择：这次起草需要当前来信、有效规则和相关证据，不必塞进整条会话。没有再次提供的内容，不能指望模型凭上次调用自动记得。',
      },
      {
        title: '区分事实、偏好与临时笔记',
        body: '退款是否撤销要读工单的最新状态；用户偏好简短回复，可以经确认后跨会话保存；本轮查过哪些文档，通常只对当前任务有用。给记忆标明归属、来源和更新时间，先按租户、用户或会话限定范围，再按相关性挑选，避免把别人的偏好带进来。',
      },
      {
        title: '摘要也会过期',
        body: '摘要像缓存，生成时正确不代表现在有效。给摘要附上它覆盖到的消息序号，再补入之后的新消息。如果摘要与权威记录冲突，先回查原文，不能靠重复次数投票。预算紧时先裁掉无关历史，给当前来信、必要规则和模型输出预留空间。',
      },
    ],
    language: 'TypeScript',
    code: `const summary = { through: 8, text: '此前申请退款' }
const messages = [
  { seq: 8, text: '请办理退款' },
  { seq: 9, text: '不用退款了，只需要发票' },
]
const context = {
  history: summary.text,
  updates: messages.filter(m => m.seq > summary.through),
  ticket: { id: 'T7', refund: '已撤销' },
}
console.log(context)`,
    explanation: '假设消息已按会话隔离并按序号升序读取。through 表示摘要已包含第八条，筛选时用严格大于，避免重复。第九条保留原话；工单状态单独提供，便于区分“客户提出撤销”和“系统完成撤销”。',
    task: '补入第十条“发票请开电子版”，尝试把摘要推进到第九条。检查更新前后，助手分别能看到哪些原话。',
    solution: '初次运行时，updates 的序号应为 9、10。再把摘要改为“原申请退款，后来改为只要发票”，同时把 through 改成 9，重跑应只剩第十条，工单状态仍为已撤销。存入 PostgreSQL 时在同一次更新中写入摘要与序号，否则先推进序号会丢掉尚未总结的消息。',
    quiz: {
      question: '摘要说退款已申请，客户新邮件要求撤销，但工单仍显示审核中，草稿中应如何表述？',
      options: ['以最新邮件为准，告知已撤销', '以摘要为准，不提撤销要求', '确认收到撤销要求，说明当前记录仍为审核中'],
      correct: 2,
      reason: '用户意图和业务执行结果是两类事实。新邮件能改变意图，但不能证明后台操作已经完成。',
    },
    resource: {
      name: 'LangChain：智能体上下文工程',
      url: 'https://docs.langchain.com/oss/javascript/langchain/context-engineering',
    },
  },
  {
    id: 'agent-3',
    title: '状态机与断点恢复',
    minutes: 20,
    intro: 'Node 进程在生成草稿之后重启，怎样判断该重新起草、等待审核，还是继续投递？',
    sections: [
      {
        title: '把进度写成合法的迁移',
        body: '前端用多个布尔值控制加载、完成和失败，很容易出现既成功又失败的组合。工单也一样。给每次任务一个固定编号，用一个状态字段表示当前位置，再列出允许的迁移。例如起草中只能进入待审核或起草失败，不能直接进入已投递。',
      },
      {
        title: '检查点要能支撑下一步',
        body: '只存“待审核”还不够，审核人还需要看到确切的草稿。把状态、草稿和版本号放在同一次数据库更新里，提交后才算走完这一步。进程恢复时按任务编号读回检查点，待审核就展示已存草稿，仍在起草中才考虑重新领取任务。',
      },
      {
        title: '本地提交不等于远端完成',
        body: '数据库可以阻止两个工作进程同时覆盖同一版草稿，却不能替邮件服务回滚投递。若邮件已被接收，回执还没落库就断线，直接重试可能发两封。给一次投递固定的操作编号，优先用服务方支持的幂等机制；不能确认结果时先核对记录。',
      },
    ],
    language: 'SQL',
    code: `UPDATE ticket_runs
SET state = 'review',
    draft = $1,
    version = version + 1
WHERE run_id = $2
  AND state = 'drafting'
  AND version = $3
RETURNING run_id, state, version;`,
    explanation: '假设 run_id 是主键。Node 按顺序绑定草稿、任务编号和读取时的版本号。只有仍在起草且版本未变的行会被更新。返回一行说明写入成功，事务提交后可恢复；零行说明前置条件不再满足或任务不存在，需要重读，不能直接覆盖。',
    task: '在练习库准备任务 R7，状态为 drafting，版本为 3。模拟两个进程读到同一版，各自用不同草稿执行一次更新，再模拟重启。',
    solution: '依次绑定 [草稿甲, R7, 3] 与 [草稿乙, R7, 3]，分别提交。第一次应返回 review 和版本 4，第二次返回零行。按 run_id 查询应仍为草稿甲。恢复分支遇到 review 时只展示草稿，不调用生成函数；用调用计数为零验证。不要把第二次的版本直接改成 4 重试。',
    quiz: {
      question: '两个进程都读到版本 3，其中一个已提交版本 4。另一个进程的条件更新返回零行，该怎么处理？',
      options: ['重读当前记录，再根据状态决定是否仍需处理', '仅保留任务编号条件再写一次', '把零行当作数据库超时，循环提交原语句'],
      correct: 0,
      reason: '零行表示没有匹配的记录，不是超时信号。重读才能分辨任务已前进、被取消还是不存在。',
    },
    resource: {
      name: 'LangGraph：持久化与检查点',
      url: 'https://docs.langchain.com/oss/javascript/langgraph/persistence',
    },
  },
  {
    id: 'agent-4',
    title: '人工确认与操作边界',
    minutes: 18,
    intro: '客服点过“确认发送”后，助手又改了收件人，先前那次确认还能算数吗？',
    sections: [
      {
        title: '按后果分配操作权限',
        body: '读取当前工单、保存内部草稿和向外发信的后果不同。像前端把编辑与提交拆开，助手可以在授权范围内查资料、写草稿，但发信只能由专门的执行流程完成。模型提出操作建议，服务端根据当前身份、资源归属和操作类型判断是否允许。',
      },
      {
        title: '批准的是一份确定的内容',
        body: '审核页要展示收件人、主题、正文和附件。把这些内容存成不可变的草稿版本，确认请求只引用任务编号和审核时看到的版本。只要内容变更就创建新版本并重新审核。这样点击确认与后台保存发生交错时，也不会把旧批准套用到新内容上。',
      },
      {
        title: '一次点击只产生一项待办',
        body: '禁用按钮可以改善交互，但网络重试或多个窗口仍会提交两次。服务端应在一个事务里校验审批资格和当前版本，把待审核任务原子地改成待投递，记下审批人。投递进程只读取获批的版本，重复确认不能产生第二项待办。',
      },
    ],
    language: 'SQL',
    code: `UPDATE ticket_runs AS r
SET state = 'queued', approved_by = $1,
    approved_version = r.version, approved_at = now()
WHERE r.run_id = $2 AND r.version = $3
  AND r.state = 'review'
  AND EXISTS (
    SELECT 1 FROM reviewers AS a
    WHERE a.tenant_id = r.tenant_id
      AND a.user_id = $1 AND a.can_send
  )
RETURNING r.run_id, r.approved_version;`,
    explanation: '这里约定租户审核员能审核本租户全部工单，$1 来自服务端已验证的身份，$2 和 $3 是任务及预览版本。EXISTS 检查资格，状态条件保证只有首次确认能入队。queued 只是待投递；投递进程必须按 approved_version 读取不可变快照。',
    task: '用两名虚构审核员和一张待审核工单演练过期确认、跨租户确认与重复确认，全程不接邮件服务。',
    solution: '让甲有当前租户的发送权限，乙只有其他租户权限。把 R7 的预览从版本 4 更新到 5。甲提交版本 4、乙提交版本 5 都应返回零行；甲提交版本 5 应返回一行，再提交一次返回零行。最后核对记录只保留甲与版本 5，状态为 queued，页面显示“已排队”。',
    quiz: {
      question: '审核人看过版本 5，期间附件被替换为版本 6。哪种处理能保证审核内容与实际投递一致？',
      options: ['沿用原批准，因为正文没变', '发送时再取最新附件，保留版本 5 的审批记录', '拒绝旧版本确认，展示版本 6 并重新审核'],
      correct: 2,
      reason: '附件属于对外发送内容。旧版审批不能覆盖未展示的新附件，重新确认后还要固定投递版本。',
    },
    resource: {
      name: 'LangGraph：中断、审核与恢复',
      url: 'https://docs.langchain.com/oss/javascript/langgraph/interrupts',
    },
  },
  {
    id: 'agent-5',
    title: '用 MCP 接入工单工具',
    minutes: 18,
    intro: '网页助手和桌面助手都要查工单，怎样让它们共用工具定义，又不把业务判断交给协议？',
    video: {
      youtubeId: 'yjBUnbRgiNs',
      title: 'MCP终极指南 - 从原理到实战，带你深入掌握MCP（基础篇）',
      durationSeconds: 1626,
    },
    sections: [
      {
        title: '分清模型、宿主和工具服务',
        body: '工具调用解决模型如何提出请求，模型上下文协议（MCP）解决宿主应用如何发现和调用外部能力。可以把它类比为编辑器与语言服务之间的接口。助手是宿主，内部的客户端负责协议通信，工单服务端提供查询，模型不需要知道数据库放在哪里。',
      },
      {
        title: '先发现，再按约定调用',
        body: '客户端完成初始化并确认服务支持工具后，用 tools/list 获取名称、说明与输入约束。宿主挑出本次允许使用的工具交给模型。模型提出查询后，宿主核对参数并用 tools/call 调用，服务端再检查参数和访问范围，只返回起草所需的状态。',
      },
      {
        title: '收到响应也可能查询失败',
        body: '就像网络请求成功不代表订单创建成功，协议错误和工具执行错误也要分开。未知方法可能返回协议层错误；工具成功接到请求却找不到工单，可以在结果里标记执行失败。宿主要分别处理，还应检查成功结果的结构，不能把错误说明当工单事实。',
      },
    ],
    language: 'JSON',
    code: `{
  "jsonrpc": "2.0",
  "id": 17,
  "method": "tools/call",
  "params": {
    "name": "lookup_ticket",
    "arguments": { "ticketId": "T7" }
  }
}`,
    explanation: '这是初始化之后的一条请求，不是整个连接流程。id 用来匹配响应，method 指定协议操作，name 才是发现阶段公布的业务工具名。arguments 必须符合该工具的 inputSchema。把 T7 换成别的工单时，请求编号和业务编号仍各有用途。',
    task: '为这条请求手写两份模拟响应：一份返回审核中，一份表示找不到工单。设计宿主的分支，让后一份绝不进入正常起草流程。',
    solution: '两份响应都设置 "jsonrpc": "2.0" 和 "id": 17。第一份 result.content 为 [{"type":"text","text":"审核中"}]；第二份把文本改成“未找到工单”，并设 result.isError 为 true。先核对 id，若顶层有 error 就报告协议错误，否则再判断 isError。验收时只有第一份能提取状态，第二份提示核对工单号。',
    quiz: {
      question: '客户端发现了 lookup_ticket 工具，这能证明什么？',
      options: ['当前用户可以读取任意工单', '服务公布了该工具及其调用约定', '工具的每次响应一定包含有效工单'],
      correct: 1,
      reason: '发现提供的是接口描述。具体工单是否可读由服务端决定，调用后还要检查协议错误、工具错误和返回内容。',
    },
    resource: {
      name: 'MCP 规范：工具发现与调用',
      url: 'https://modelcontextprotocol.io/specification/2025-06-18/server/tools',
    },
  },
  {
    id: 'agent-6',
    title: '多 Agent 的取舍与协作',
    minutes: 16,
    intro: '邮件同时问退款进度和发票抬头，把助手拆成两个专家，真的会更快、更准吗？',
    sections: [
      {
        title: '先把简单基线跑通',
        body: '拆智能体和拆前端应用类似，边界清楚才值得承担通信成本。如果只是查两张表，程序并行调用两个工具就够了。只有当退款和开票各自需要多轮判断、不同资料或独立权限，单个助手又经常混淆规则时，才值得尝试让两个智能体分工。',
      },
      {
        title: '交接结论，也交接依据',
        body: '协调者把退款问题交给账务助手，把开票问题交给票据助手。每个助手只接收自己需要的上下文，返回主题、结论和证据编号，不共享整段对话。协调者检查是否覆盖所有问题，再统一起草。并行适合互不依赖的任务，后一步依赖前一步时仍需串行。',
      },
      {
        title: '缺席和分歧都不能算通过',
        body: '如果账务助手超时，票据助手不能替它推断退款已完成。两个助手对同一事实给出不同答案时，也不能按措辞自信程度选赢家。先回查权威记录，仍无法确定就转人工。拿同一批邮件比较遗漏率、延迟和总费用，再决定是否保留拆分。',
      },
    ],
    language: 'TypeScript',
    code: `type Finding = {
  topic: 'refund' | 'invoice'
  conclusion: string
  source: string
}
function mergeFindings(items: Finding[]) {
  const topics = new Set(items.map(item => item.topic))
  if (items.length !== 2 || topics.size !== 2) return '转人工'
  if (items.some(item => !item.source.trim() || !item.conclusion.trim())) {
    return '转人工'
  }
  return items.map(item => item.conclusion + '（' + item.source + '）').join('；')
}`,
    explanation: '这个合并器只用于已确认含两个主题的邮件。假设输入已经过运行时类型校验，先查数量和主题是否完整，再查结论和引用是否为空，最后保留来源拼成内部笔记。引用非空只证明字段存在，开始起草前仍需核验引用能否支持结论。',
    task: '用两条假结论测试合并器，然后模拟票据助手超时和账务助手重复返回。不要用空字符串补齐缺失的结果。',
    solution: '准备 refund、审核中、T7 和 invoice、可改抬头、规则 F2 两组字段。正常合并应包含 T7 和规则 F2。用 Promise.allSettled 收集两个已设置超时的任务，只取成功且通过校验的结果。仅传第一条或传两条 refund 都应返回“转人工”，且不能调用后续起草函数。',
    quiz: {
      question: '两个问题各用一次固定查询就能得到结论，当前瓶颈是串行等待。优先尝试什么？',
      options: ['并行执行相互独立的查询，由一个流程合并结果', '为每个查询各建一个能独立规划的智能体', '让两个智能体互相复核每一步再汇总'],
      correct: 0,
      reason: '瓶颈来自等待而非决策复杂度。并行查询已经能缩短等待，增加智能体还会引入额外调用和交接成本。',
    },
    resource: {
      name: 'LangChain：多智能体架构与选择',
      url: 'https://docs.langchain.com/oss/javascript/langchain/multi-agent',
    },
  },
  {
    id: 'ship-1',
    title: '评测集与 Prompt 回归',
    minutes: 18,
    intro: '改了提示词后，十封普通邮件都分对了，为什么客服却发现“不要退款”也被分到了退款队列？',
    sections: [
      {
        title: '先定义什么叫答对',
        body: '评测集像一组带验收条件的前端测试用例。每条包含稳定编号、假来信、必要的工单快照和期望行为。分类可直接比对标签，草稿则要检查是否忠于事实、有没有擅自承诺。只要语义和业务结果正确，不必要求问候语与参考答案逐字相同。',
      },
      {
        title: '让新旧版本做同一张卷子',
        body: '给常见请求、否定表达、缺少信息和多意图邮件分别留样本。固定模型版本、检索资料和模拟工具返回，只替换提示词，按样本编号比较新旧结果。除了汇总准确率，还要列出从对变错的样本，因为一种问题的改善可能刚好掩盖另一种问题的退步。',
      },
      {
        title: '别把考试题当练习题',
        body: '如果每次都围着同几封邮件改提示词，分数会越来越好，却未必能处理新说法。留一组独立样本做发布检查，把日常调试放在开发集上。对于偶尔才出错的关键场景，要重复运行并记录失败频率，一次通过不能证明风险已经消失。',
      },
    ],
    language: 'TypeScript',
    code: `const cases = [
  { id: 'A', mail: '退款到哪了', expected: '退款' },
  { id: 'B', mail: '不要退款，只开发票', expected: '开票' },
  { id: 'C', mail: '麻烦处理一下', expected: '澄清' },
]
const oldRun: Record<string, string> = { A: '退款', B: '开票', C: '退款' }
const newRun: Record<string, string> = { A: '退款', B: '退款', C: '澄清' }
const regressions = cases.filter(({ id, expected }) =>
  oldRun[id] === expected && newRun[id] !== expected
)
console.log(regressions.map(item => item.id))`,
    explanation: '用两份预录分类结果代替真实调用。两个版本都答对三题中的两题，但筛选条件只保留旧版正确、新版错误的编号，因此输出 B。C 是修复项，不能用来抵消 B 的退步。实际评测还应保留对应的提示词版本，方便复现。',
    task: '加一条“发票收到了，还没收到退款”的样本 D，期望为退款。让旧版答对，新版缺失这条结果，并同时列出修复项和退步项。',
    solution: '给 cases 追加 D，在 oldRun 增加 D 对应的退款标签，newRun 不填 D。缺失值与期望不同，原筛选器应得到 B、D。另加筛选条件 oldRun[id] !== expected 且 newRun[id] === expected，应只得到 C。把 D 标为未返回，单独排查调用失败，不要从总样本数里删去它。',
    quiz: {
      question: '两版总准确率相同，怎样判断新版是否引入了新的关键错误？',
      options: ['只比较两版输出的平均长度', '只检查新版答错的总数是否增加', '按样本编号找出由对变错的记录，核查其业务影响'],
      correct: 2,
      reason: '汇总值看不出错误发生了转移。逐条比较才能发现新版修好一个普通样本，却弄错一个关键样本的情况。',
    },
    resource: {
      name: 'OpenAI：评测最佳实践',
      url: 'https://developers.openai.com/api/docs/guides/evaluation-best-practices',
    },
  },
  {
    id: 'ship-2',
    title: '链路追踪与故障排查',
    minutes: 17,
    intro: '一次起草耗时八秒，模型服务却只记录了两秒，另外六秒该从哪儿找？',
    sections: [
      {
        title: '把瀑布图延伸到服务端',
        body: '浏览器网络面板能看出哪次请求最慢，却看不到请求进入服务端后发生了什么。一条追踪记录（Trace）串起一次操作，里面的每个跨度（Span）记录一个步骤的起止时间和状态。共享追踪编号可以关联日志，父子编号则描述哪一步触发了哪次查询或模型调用。',
      },
      {
        title: '沿着完成时间倒推',
        body: '助手先并行查工单和检索规则，两项都完成后才起草。工单查询花两秒，规则检索花六秒，并行阶段就要等六秒，再加起草两秒，总共八秒。此时把工单查询缩短一半，页面仍然要等八秒。优先检查真正拖住下一步的那条路径。',
      },
      {
        title: '给失败留下足够的线索',
        body: '把重试的每次尝试分开记录，标注阶段、次数、错误类别与版本。经过任务队列时也要传递追踪上下文，否则消费端会像一条无关请求。排查慢请求通常不需要邮件正文和完整提示词，使用内部随机编号关联记录即可，避免日志成为另一份邮箱。',
      },
    ],
    language: 'TypeScript',
    code: `const spans = [
  { id: 'ticket', start: 0, end: 2000 },
  { id: 'search', start: 0, end: 6000 },
  { id: 'draft', start: 6000, end: 8000 },
]
const work = spans.reduce((sum, s) => sum + s.end - s.start, 0)
const elapsed = Math.max(...spans.map(s => s.end))
  - Math.min(...spans.map(s => s.start))
console.log({ work, elapsed })`,
    explanation: '这三段模拟记录来自同一条追踪，时间以请求开始为零点，单位是毫秒。各段时长之和为 10000，但首段开始到末段结束只过了 8000。这里刚好覆盖整个请求；要计入网络和页面渲染，需在客户端从点击开始计时，直到草稿可见。',
    task: '假设规则检索优化到三秒，起草需要等两条查询都结束。调整时间线，再加一秒排队，算出用户的新等待时间。',
    solution: '保留 ticket 的 0 到 2000，把 search 改为 0 到 3000，新增 queue 为 3000 到 4000，draft 移到 4000 到 6000。打印结果应为 work 8000、elapsed 6000。若仍看到八秒等待，检查是否只改了检索耗时却忘了移动下游步骤。',
    quiz: {
      question: '两条同时开始的查询分别耗时两秒和六秒，必须都结束后才能起草。只把前一条优化到一秒，有何影响？',
      options: ['起草仍要等六秒', '起草能提前一秒', '两条查询共需七秒后才能起草'],
      correct: 0,
      reason: '并行汇合点等待最后完成的分支。较短分支节省了资源，但没有改变最长分支的完成时间。',
    },
    resource: {
      name: 'OpenTelemetry：追踪与跨度',
      url: 'https://opentelemetry.io/docs/concepts/signals/traces/',
    },
  },
  {
    id: 'ship-3',
    title: '成本优化与模型路由',
    minutes: 18,
    intro: '把所有邮件都切到便宜模型后，单次调用降价了，为什么每张合格工单的成本反而变高？',
    sections: [
      {
        title: '先把分母选对',
        body: '就像前端关心完成一次下单要下载多少资源，助手也要看完成一次有效任务的总消耗。按各模型的输入和输出单价分别核算用量，再计入重复调用、工具费和失败尝试。用整批费用除以通过验收的工单数，同时看通过率，才知道钱花得是否值得。',
      },
      {
        title: '把升级条件写成可检查的规则',
        body: '分类明确、证据完整的单一问题可以先走轻量模型；多意图或规则冲突的邮件直接走能力更强的模型。轻量结果缺少必要引用时可以升级一次，仍无依据就转人工。路由阈值要用评测集校准，不能只凭模型自称“非常确定”就放行。',
      },
      {
        title: '升级会重复付费',
        body: '先便宜后昂贵并不总能省钱。若大部分邮件都要升级，两次调用重复读取相同历史，还会增加串行等待。分组比较直达和升级两种路径的成本、质量与延迟。优先精简重复引用和无关历史，不要为了减少输入就删掉决定退款资格的关键规则。',
      },
    ],
    language: 'TypeScript',
    code: `function costPerPass(total: number, escalated: number, passed: number) {
  const lightCost = 1
  const strongCost = 5
  const spent = total * lightCost + escalated * strongCost
  return passed === 0 ? null : spent / passed
}
console.log(costPerPass(100, 20, 80))
console.log(costPerPass(100, 90, 80))`,
    explanation: '假设每封邮件先调用一次轻量模型，升级时再调用一次强模型，费用用虚构单位表示。第一批花 200，平均每张合格工单 2.5；第二批花 550，平均 6.875。若没有一张合格，返回 null 表示无法计算，而不是免费。',
    task: '同样处理一百封邮件并通过八十封，对比直接使用强模型与先用轻量模型。算出升级多少封时两种方案刚好同价。',
    solution: '直接用强模型花 100 × 5 = 500，平均每张合格工单 6.25。令 100 + 5 × 升级数 = 500，得到 80。把第二个参数分别换成 79、80、81，结果应依次低于、等于、高于 6.25。如果强模型通过数不同，需改用各自的合格数重算。',
    quiz: {
      question: '轻量模型常把多意图邮件漏掉一半，校验后几乎都要升级，优先验证哪种改动？',
      options: ['取消完整性校验来降低升级次数', '让可识别的多意图邮件直接走强模型并比较合格成本', '让轻量模型多试几次，只统计最后一次费用'],
      correct: 1,
      reason: '高升级率意味着前一次调用经常成为额外成本。按场景对比直达路线，同时保持验收标准，才能判断是否真的省钱。',
    },
    resource: {
      name: 'OpenAI：成本优化',
      url: 'https://developers.openai.com/api/docs/guides/cost-optimization',
    },
  },
  {
    id: 'ship-4',
    title: '灰度发布与降级',
    minutes: 19,
    intro: '新版提示词只给一成工单试用，为什么同一封邮件点两次重试却看到了两套回复逻辑？',
    video: {
      youtubeId: 'AWVTKBUnoIg',
      title: 'Top 5 Most-Used Deployment Strategies',
      durationSeconds: 600,
    },
    sections: [
      {
        title: '让同一任务稳定分组',
        body: '灰度发布像给部分用户打开前端功能开关。每次请求临时抽签会让重试跨组，既影响体验也污染对照数据。用稳定的工单编号计算分桶，首次处理时把选中的提示词、模型和工具版本写入任务记录。后续恢复沿用记录，不受扩量影响。',
      },
      {
        title: '放量前先约定何时停止',
        body: '先在假邮件上回放新版，再给少量真实任务生成仅供审核的草稿。同期比较新旧组的事实错误率、转人工比例和尾部延迟，同时检查两组邮件类型是否接近。样本太少时零错误不代表可靠；出现越过审核的操作则应立即停止相关执行流程。',
      },
      {
        title: '回滚版本和降级能力不同',
        body: '新版提示词出现回归，可以让新任务回到旧版；两版共用的模型服务不可用时，切版本没有帮助。此时保留工单查询和人工编辑，停用自动起草。紧急停用开关要优先于已保存的分组，已经投递的邮件也不会因为开关关闭而自动撤回。',
      },
    ],
    language: 'TypeScript',
    code: `import { createHash } from 'node:crypto'
type Version = 'stable' | 'trial'
function selectMode(id: string, percent: number, isOnline: boolean, saved?: Version) {
  if (!isOnline) return 'manual'
  if (!Number.isInteger(percent) || percent < 0 || percent > 100) {
    throw new RangeError('无效的灰度比例')
  }
  if (saved !== undefined) return saved
  const hash = createHash('sha256').update(id).digest()
  const bucket = hash.readUInt32BE(0) % 100
  return bucket < percent ? 'trial' : 'stable'
}`,
    explanation: '在线开关优先，关闭时连已分组任务也转人工。在线时先校验比例，再复用已存版本。新任务用哈希值分到 0 至 99 的桶，比例为 10 时仅 0 至 9 入选。小批量中实际占比不一定正好一成。保存首次选择由调用方负责。',
    task: '模拟把灰度比例从 0 调到 100，再关闭服务。验证老任务、新任务和紧急停用分别走哪条路径。',
    solution: '先调用 selectMode("T7", 0, true)，应得到 stable。把它作为第四个参数传给比例为 100 的调用，仍应得到 stable；未保存版本的新工单 T8 应得到 trial。最后传入 false 和已存 trial，必须返回 manual。注意把比例改回 0 只会阻止新入组，不能代替紧急停用。',
    quiz: {
      question: '新旧版本依赖同一模型服务，当前服务持续超时，最合适的临时处理是什么？',
      options: ['只把新版比例调到零，所有请求继续等旧版模型', '每次重试重新抽签选择版本', '停止自动起草，保留工单查询和人工编辑'],
      correct: 2,
      reason: '共享依赖故障会同时影响两版。降级需要绕开故障依赖，保留仍可用的业务路径。',
    },
    resource: {
      name: 'Google SRE 工作手册：金丝雀发布',
      url: 'https://sre.google/workbook/canarying-releases/',
    },
  },
  {
    id: 'ship-5',
    title: 'Electron 进程边界与性能',
    minutes: 22,
    intro: '把工单助手装进 Electron 后，长邮件一到，连窗口拖动和输入都开始卡顿，该把工作放在哪里？',
    sections: [
      {
        title: '按能力划分三个位置',
        body: '渲染进程负责列表、编辑器和交互，主进程管理窗口与本地能力，预加载脚本在隔离环境中暴露少量明确的方法。把这层桥看成页面调用的专用接口，页面只传工单编号，不直接操作文件或数据库。远程模型调用与业务权限判断仍留在服务端。',
      },
      {
        title: '异步通信不等于后台计算',
        body: '页面通过异步进程通信请求摘要，等待网络时可以继续输入。但主进程若同步解析大附件，仍会占住事件循环，影响所有窗口。把密集计算交给工作线程或独立进程，主进程负责调度。仅给同步解析函数套上一层异步函数不会让计算换线程。',
      },
      {
        title: '减少跨进程搬运',
        body: '进程间传递普通对象需要序列化和复制。打开列表就传一千封邮件的完整正文，即使查询很快，复制和渲染也会拖慢首屏。先取本页的标题和状态，选中工单后再取详情。对流式草稿合并小片段再刷新，切换工单时丢弃旧请求的迟到结果。',
      },
    ],
    language: 'TypeScript',
    code: `import { contextBridge, ipcRenderer } from 'electron'
contextBridge.exposeInMainWorld('tickets', {
  async readStatus(id: string): Promise<string> {
    if (typeof id !== 'string' || !/^T[0-9]+$/.test(id)) {
      throw new Error('工单编号无效')
    }
    const status: unknown = await ipcRenderer.invoke('ticket:status', id)
    if (typeof status !== 'string') throw new Error('状态格式异常')
    return status
  },
})`,
    explanation: '这是开启上下文隔离、关闭页面 Node 集成时的预加载片段。页面只能调用 window.tickets.readStatus，不能任选通信通道。主进程用 ipcMain.handle 注册对应处理器，仍要验证来源窗口与框架、参数及访问权限。桥上的校验用于尽早报错，不能代替服务端授权。',
    task: '模拟快速从 T7 切换到 T8：让前者延迟返回，后者立即返回，保证页面最终显示 T8 的状态，不会被迟到的 T7 覆盖。',
    solution: '在渲染组件实例中保存请求序号，每次选中工单先递增并捕获当前序号，显示加载态。成功、失败及结束加载前都比较序号，只有仍相等才更新界面；卸载时再次递增。模拟先返回 T8 的“已解决”，再返回 T7 的“审核中”或错误，页面都应保持“已解决”。',
    quiz: {
      question: '把主进程中耗时的同步附件解析放进 async 处理器，窗口仍卡顿，原因最可能是什么？',
      options: ['同步计算仍占用主进程事件循环，需要移到工作线程等位置', '异步通信必须等页面停止渲染才会开始', '上下文隔离让所有工作自动转移到渲染线程'],
      correct: 0,
      reason: 'async 改变返回值和等待方式，不改变同步代码运行的线程。要隔离计算开销，需要真正把任务交给其他线程或进程。',
    },
    resource: {
      name: 'Electron：性能优化建议',
      url: 'https://www.electronjs.org/zh/docs/latest/tutorial/performance',
    },
  },
  {
    id: 'ship-6',
    title: '选修：用 Python 与 FastAPI 迁移服务',
    minutes: 23,
    intro: '团队要试用只提供 Python 接口的分类库，已有的 Node 工单服务和前端都得重写吗？',
    sections: [
      {
        title: '只迁移有明确收益的部分',
        body: '可以先把邮件分类拆成无副作用的接口。原有服务继续负责用户身份、工单存储与审批，只把分类需要的文本交给新服务，收到标签后仍按原来的规则分流。这样前端不用改调用方式。若现有库已经够用，额外网络延迟和部署成本可能不值得。',
      },
      {
        title: '从类型提示走到运行时校验',
        body: '熟悉前端类型系统的人容易把类型声明当成数据校验。普通 Python 类型提示也不会自动拦住非法请求。这里由 FastAPI 读取函数签名，再交给数据模型校验请求体。响应模型同样限制输出字段和标签集合，接口文档也能从这些声明生成。',
      },
      {
        title: '先比对，再切换',
        body: '固定一批假邮件，同时送给新旧分类器，只比较返回值，不重复创建工单。除了正常标签，还要比较字段命名、空白输入和错误响应。接入时由原服务设置超时，必要时转回旧分类器。若新库计算密集，单把函数改成异步并不能提升并发能力。',
      },
    ],
    language: 'Python',
    code: `from typing import Literal
from fastapi import FastAPI
from pydantic import BaseModel, ConfigDict, Field
app = FastAPI()

class Mail(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    text: str = Field(min_length=1, max_length=2000)

class Result(BaseModel):
    label: Literal["开票", "澄清"]

@app.post("/classify", response_model=Result)
def classify(mail: Mail) -> Result:
    return Result(label="开票" if "发票" in mail.text else "澄清")`,
    explanation: '以 Pydantic 2 为例。Mail 先去除文本首尾空白，再限制长度并拒绝额外字段。Result 用 Literal 表达类似 TypeScript 字面量联合的约束。路由只用关键词模拟分类，方便验证接口，无需模型账号；它还不能理解否定语义。',
    task: '为新旧服务准备三份契约样本：“请补开发票”、全空格文本和“不要发票，只查退款”。分别写下接口应该怎样响应，以及哪一项暴露了业务差异。',
    solution: '把三段文本分别放入仅含 text 的请求体。第一份应返回 200 和 {"label":"开票"}；全空格经清理后长度为零，默认返回 422；第三份当前会误报开票。约定非开票请求转澄清后，先为“不要发票”加优先判断，再回放三份样本，确认第三份改为澄清而前两份不变。切换前还要用更多否定说法检验。',
    quiz: {
      question: '在迁移过程中，哪一步最能证明新分类服务可以替换旧实现？',
      options: ['保证两边的函数名和变量名相同', '回放相同请求，对比成功结果、校验错误和业务分流', '生成接口文档后直接切换全部流量'],
      correct: 1,
      reason: '调用方依赖的是可观察的接口行为，不是内部语言或命名。文档能说明结构，但无法证明业务判断和错误处理一致。',
    },
    resource: {
      name: 'FastAPI：请求体与数据模型',
      url: 'https://fastapi.tiangolo.com/zh/tutorial/body/',
    },
  },
]
