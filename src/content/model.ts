import type { Lesson } from './types'

export const model: Lesson[] = [
  {
    id: 'llm-1',
    title: '大模型与 Token 预算',
    minutes: 15,
    intro: '同一封“续费扣了两次”的邮件，为什么加上整串历史转发，助手就写不完回复了？',
    sections: [
      {
        title: '模型每次往后写一小步',
        body: '分词器先把文字切成叫作 Token 的小片段，再把片段映射成编号。生成时，模型根据已有内容计算下一个编号的概率，选出一个，再把它接回上下文继续预测。它能接出很自然的“退款已到账”，却没有因此查过账单。',
      },
      {
        title: '给输入和输出分配空间',
        body: '可以把上下文窗口想成前端的首屏资源预算。角色指令、历史对话、当前邮件和参考条款都占空间，生成答案也要留位置。假设窗口能放四千个片段，输入已经用了三千七百个，即使接口允许输出八百个，剩下的空间也不够。',
      },
      {
        title: '不要按字符串长度计费',
        body: '一个汉字可能拆成多个片段，常见词也可能合成一个。前端字符串长度统计的是编码单元，不能拿来精确算用量。请求前用目标模型对应的分词器或计数接口估算完整请求，结束后按接口返回的实际用量核对，输入和输出还可能单价不同。',
      },
    ],
    language: 'TypeScript',
    code: `const windowSize = 4000
const outputReserve = 600
const fixed = 300 + 900 // 指令与本轮邮件的模拟计数
const turnCosts = [800, 600, 700, 400] // 从旧到新
let used = fixed
const kept: number[] = []
for (const cost of turnCosts.toReversed()) {
  if (used + cost + outputReserve > windowSize) break
  kept.unshift(cost)
  used += cost
}
console.log(kept, windowSize - used)`,
    explanation: '先保留指令、本轮邮件和输出空间，历史最多可用 2200 个 Token。从最近一轮向前累加，400、700、600 都放得下，再放 800 就超限。用 unshift 恢复时间顺序，最终保留 [600, 700, 400]，窗口还剩 1100，其中 600 留给输出。',
    task: '把输出预留改成 1200，再模拟一封长达 3100 个 Token 的新邮件。让程序在连固定内容都放不下时停止构造请求。',
    solution: '在循环前判断 fixed + outputReserve > windowSize，成立就抛出“请先精简邮件”。原邮件下只能保留 [700, 400]，剩余 1700；把 fixed 改为 300 + 3100 后应直接报错，不能只清空历史就发出请求。',
    quiz: {
      question: '助手读完来信后写出“退款已到账”，哪项最能说明这句话是否可信？',
      options: ['这句话在多次生成中都出现', '当前订单的权威记录确实显示到账', '给回复预留了足够多的 Token'],
      correct: 1,
      reason: '语言模型预测的是后续文字。稳定生成和足够的输出空间都不能代替对这笔订单的事实核验。',
    },
    resource: {
      name: 'OpenAI：计算请求的 Token 用量',
      url: 'https://developers.openai.com/api/docs/guides/token-counting',
    },
  },
  {
    id: 'llm-2',
    title: '提示词与上下文设计',
    minutes: 16,
    intro: '用户问“能马上退吗”，怎样让助手既回应诉求，又不把未经核实的扣款写成事实？',
    sections: [
      {
        title: '像写组件契约一样写任务',
        body: '只说“你是专业客服”，就像只给组件起名却没定义输入和输出。把任务缩小成起草一条待审核的回复，明确读者、需要覆盖的要点和不能作出的承诺。再写清资料不足时要怎么做，模型就有一条可执行的退路。',
      },
      {
        title: '把来信和已核实资料分开',
        body: '用户说扣了两次，只能证明他报告了这个现象。服务端查到“待核对”才是当前工单状态。把稳定规则放在指令里，把本次来信、状态和允许引用的条款分字段传入。这样即使两段话都提到退款，模型也能区分诉求和证据。',
      },
      {
        title: '用对照样本调整提示词',
        body: '塞进十封写得漂亮的旧回信，可能让模型照搬其中的到账时间。示例要展示判断依据，尤其要覆盖证据缺失的情形。像做组件快照回归一样固定一组假邮件，每次只改一个条件，检查事实是否随证据变化，不必强求措辞完全一致。',
      },
    ],
    language: 'TypeScript',
    code: `const instructions = [
  '为客服起草两句中文回复，提交人工审核。',
  '先复述用户报告的问题，再根据已核实状态说明下一步。',
  '没有核实结果时只说需要核对，不承诺退款或到账日期。',
].join('\\n')
const context = {
  mail: '续费扣了两次，能马上退吗？',
  verifiedStatus: '待核对',
}
const request = { instructions, input: JSON.stringify(context) }
console.log(request)`,
    explanation: '第一段定义交付物和证据不足时的处理方式。第二段保留来信原话，另列服务端提供的状态。序列化后得到一份可检查的请求数据，尚未调用模型。可接受的草稿是“您反馈续费时出现了两笔扣款。我们还需要核对这两笔记录。”',
    task: '给请求增加一个已核实状态“第二笔只是预授权”，写出对应草稿，并为两种状态各定一条可判定的验收条件。',
    solution: '补充指令“已确认为预授权时说明第二笔的性质，不推断解除时间”。分别打印两份请求，确保只有状态不同。待核对版不应判定重复扣款；已核实版可写“您反馈续费时显示两笔记录。经核对，第二笔是预授权。”两版都不得给出到账日期。',
    quiz: {
      question: '来信里写着“上次客服说今天到账”，服务端没有对应记录，应该怎样构造上下文？',
      options: ['将今天到账作为已核实状态', '删掉整封来信，仅保留标准客服话术', '保留原话，另标明承诺尚未核实'],
      correct: 2,
      reason: '保留原话有助于回应用户的关切，单独标明核验结果则避免把转述当成正式承诺。',
    },
    resource: {
      name: 'OpenAI：提示词设计',
      url: 'https://developers.openai.com/api/docs/guides/prompt-engineering',
    },
  },
  {
    id: 'llm-3',
    title: '模型 API 与多轮对话',
    minutes: 18,
    intro: '客服在两个标签页分别处理工单，追问“那第二笔呢”时，助手该接着哪一轮回答？',
    sections: [
      {
        title: '界面记得，不等于接口记得',
        body: '聊天气泡存在页面状态里，远端接口却看不到它们。服务端可以每次重发整理过的历史，也可以在接口支持时传上一次响应的标识，让提供方续接上下文。前者方便删减旧消息，后者请求更简短，但依赖提供方对历史的保留策略。',
      },
      {
        title: '给每张工单单独保存进度',
        body: '把上一轮响应标识看成分页游标。工单甲收到第一轮答复后，下一次追问要带甲的游标；刚打开的工单乙则从空历史开始。实际服务应先核对工单归属，再按工作区和会话保存进度，而不是在整个进程里共用一个最近响应。',
      },
      {
        title: '续接并不代表所有配置都会继承',
        body: '以示例采用的响应接口为例，引用上一次响应时，上一轮的指令不会自动沿用，需要每轮显式发送。旧上下文也可能继续计入输入费用。同一会话若允许并发发送，两次请求还会从同一处岔开，最简单的处理是按会话排队。',
      },
    ],
    language: 'TypeScript',
    code: `const cursors = new Map<string, string>()
function buildTurn(ticket: string, input: string) {
  const previous = cursors.get(ticket)
  return {
    instructions: '只根据已核实记录起草回复。',
    input,
    ...(previous ? { previous_response_id: previous } : {}),
  }
}
console.log(buildTurn('T17', '续费扣了两次'))
cursors.set('T17', 'resp_demo_1')
console.log(buildTurn('T18', '如何改发票？'))
console.log(buildTurn('T17', '那第二笔呢？'))`,
    explanation: '示例只构造 Responses API 的对话字段，省略模型选择和网络层。第一次构造 T17 时没有前序标识，随后用假响应模拟成功回写。T18 依旧是首轮，最后的 T17 请求才指向 resp_demo_1。三次请求都包含相同的指令。',
    task: '模拟 T17 的第二轮请求失败后重试，再模拟成功返回 resp_demo_2。检查每一步的请求指向哪条历史。',
    solution: '失败时不要更新 Map，直接再次调用 buildTurn 并打印，重试仍应带 resp_demo_1。收到完整成功结果后再执行 cursors.set("T17", "resp_demo_2")，下一轮应带新标识。再次打印 T18，确认它仍不含前序标识。',
    quiz: {
      question: '两次追问几乎同时读到同一个上一轮标识，产品要求后一句能看到前一句的回答，怎么处理？',
      options: ['同一会话排队，上一轮成功后再构造下一轮', '同时发送，按气泡创建时间排序', '同时发送，用最后到达的响应覆盖游标'],
      correct: 0,
      reason: '显示顺序不会改变已经发出的上下文。要形成连续对话，后一轮必须在前一轮产生新标识后再构造。',
    },
    resource: {
      name: 'OpenAI：管理对话状态',
      url: 'https://developers.openai.com/api/docs/guides/conversation-state',
    },
  },
  {
    id: 'llm-4',
    title: '结构化输出与运行时校验',
    minutes: 20,
    intro: '助手偶尔把“账单”写成“财务问题”，怎样避免工单在分派看板里凭空消失？',
    sections: [
      {
        title: '把自然语言收敛成有限选项',
        body: '看板只认识账单和其他两个队列，适合让模型返回固定字段。支持严格结构化输出的接口能按声明的结构约束正常完成的结果，例如要求分类只能从枚举里选。仅要求返回合法的 JSON 还不够，合法的数组也可能完全不符合看板契约。',
      },
      {
        title: '服务端要检查真实值',
        body: '前端拿到接口响应时，写一个类型断言并不会让缺失字段出现。模型结果也一样：先区分拒绝、未完成和正常完成，再解析正常结果，把解析值视为未知类型。逐项检查对象形状和取值，只有通过的结果才能交给后面的分派逻辑。',
      },
      {
        title: '结构正确不等于判断正确',
        body: '即便每个字段的类型都正确，重复扣款也可能被分到其他队列。结构校验负责拦住不能使用的数据，分类质量要靠有标准答案的假邮件衡量。校验失败时让工单留在待审核列表，别默默填入默认队列，否则错误会被正常统计掩盖。',
      },
    ],
    language: 'TypeScript',
    code: `type Category = 'billing' | 'other'
function readCategory(raw: string): Category | null {
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return null
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return null
  if (!('category' in data) || Object.keys(data).length !== 1) return null
  const value = data.category
  return value === 'billing' || value === 'other' ? value : null
}
console.log(readCategory('{"category":"billing"}'))`,
    explanation: 'readCategory 只处理已完成的文本。先捕获解析失败，再排除空值、数组和非对象，要求对象只有 category 一个字段，最后检查枚举。返回 billing 才能进入账单队列；返回 null 表示无法采用，和有效分类 other 有意区分。',
    task: '让模型多返回一个必填布尔字段 needsReview。只有两个字段都合法时才返回整个对象，用三份假结果验证。',
    solution: '把返回类型改为 { category: Category; needsReview: boolean } | null。要求键数为 2 且两个字段都存在，检查分类枚举和 typeof data.needsReview === "boolean" 后再构造对象。传入 billing 和 false 应成功；把 false 改成字符串 "false" 或删掉该键都应返回 null。',
    quiz: {
      question: '模型对重复扣款返回了符合契约的 other，应该从哪里发现这类问题？',
      options: ['检查 JSON 是否能解析', '将分类与人工标注的邮件样本对比', '把 TypeScript 的返回类型改成只读'],
      correct: 1,
      reason: 'other 是合法枚举，结构检查无法发现语义误判。需要一组有预期分类的样本来观察分派质量。',
    },
    resource: {
      name: 'OpenAI：结构化模型输出',
      url: 'https://developers.openai.com/api/docs/guides/structured-outputs',
    },
  },
  {
    id: 'llm-5',
    title: '流式草稿与异常恢复',
    minutes: 20,
    intro: '回复写到“我们已为您”时连接断开，客服还能复制这段话吗，点重试又会发生什么？',
    sections: [
      {
        title: '把草稿当成有生命周期的对象',
        body: '收到第一段文字只能说明开始生成，不能说明回答可用。像处理文件上传一样，把等待、生成中、完成、中断和主动取消区分开。生成时允许阅读和停止，中断后保留可见的半成品并标注状态，只有收到明确完成事件才开放采用按钮。',
      },
      {
        title: '用一次请求的身份隔离增量',
        body: '用户中断后立即重试，旧请求的最后一段文字可能已经排进浏览器的事件队列。即使取消了网络请求，也要给每次生成分配独立编号。更新界面时同时核对编号和当前状态，避免旧文字混进新草稿，或者让迟到的完成事件重新点亮按钮。',
      },
      {
        title: '重新生成和断点续传不同',
        body: '重新发起模型请求会产生一份新答案，开头相同也不能保证后续一致。除非服务端保存了同一轮事件，支持按序号补发并去重，否则重试应另起草稿。页面切换或组件卸载时取消正在进行的读取，并清理等待计时器和事件监听。',
      },
    ],
    language: 'TypeScript',
    code: `type Draft = {
  id: number
  phase: 'writing' | 'ready' | 'failed' | 'stopped'
  text: string
}
type Update = { id: number } & (
  | { kind: 'delta'; text: string }
  | { kind: 'ready' | 'failed' | 'stopped' }
)
function reduceDraft(draft: Draft, event: Update): Draft {
  if (draft.id !== event.id || draft.phase !== 'writing') return draft
  if (event.kind === 'delta') return { ...draft, text: draft.text + event.text }
  return { ...draft, phase: event.kind }
}`,
    explanation: '示例从生成中开始，空文本时可显示“等待首字”。同一轮的 delta 追加文字，其他事件只更新状态，保留已有文本。网络层把未收到完成标记的意外断流映射为 failed，主动停止映射为 stopped。采用按钮只在 phase 为 ready 时可用。',
    task: '模拟第 1 轮收到“我们已”后中断，第 2 轮重试时又收到第 1 轮的完成事件。验证新草稿不会提前变成可采用。',
    solution: '从 { id: 1, phase: "writing", text: "" } 开始，依次把 delta 和 failed 的返回值作为新状态，确认仍显示“我们已”。重试时创建编号 2 的空草稿，传入 { id: 1, kind: "ready" } 应原样返回。只有编号 2 的文本和完成事件能让新内容进入 ready。',
    quiz: {
      question: '浏览器正常读到了流的末尾，但协议要求的完成事件没有出现，此时应怎样处理？',
      options: ['标记为中断，保留文本并允许重新生成', '将流结束视为成功，开放采用按钮', '重新请求并把新回答直接接在旧文本后面'],
      correct: 0,
      reason: '传输结束不能证明业务结果完整。重新生成也不是原流的剩余部分，直接拼接可能重复或改变原意。',
    },
    resource: {
      name: 'React：用状态描述交互',
      url: 'https://react.dev/learn/reacting-to-input-with-state',
    },
  },
  {
    id: 'llm-6',
    title: 'Function Calling 工具调用',
    minutes: 22,
    intro: '用户追问“核对到哪一步了”，如何让助手引用工单现状，而不是根据上一封回信猜进度？',
    video: {
      youtubeId: 'h8gMhXYAv1k',
      title: 'What is Tool Calling? Connecting LLMs to Your Data',
      durationSeconds: 297,
    },
    sections: [
      {
        title: '模型提出调用，应用执行查询',
        body: '把工具想成注册给模型的一组回调描述。你提供名称、用途和参数约束，模型可以返回一个调用请求，例如查询某张工单的状态。此时没有函数被自动执行，真正决定是否调用、用哪个数据源以及返回哪些字段的是你的服务端。',
      },
      {
        title: '用调用标识配对结果',
        body: '同一轮可能出现多个工具请求，先返回的未必是最先发出的。就像用请求编号匹配异步消息，工具结果要带回原调用标识。把结果连同原来的对话上下文交还模型后，它才能根据“待核对”起草回答，必要时还会请求下一次查询。',
      },
      {
        title: '给工具划定业务边界',
        body: '查询状态的工具只需要返回状态，不需要整封历史邮件。工具参数来自模型，服务端仍要校验，并以当前客服获准处理的工单为准。对失败结果明确返回无法核实，限制每轮调用次数。查询和实际退款是两种操作，不能用前者代替后者的审批。',
      },
    ],
    language: 'TypeScript',
    code: `type Call = { name: string; call_id: string; arguments: string }
function runTool(call: Call, allowed: ReadonlyMap<string, string>) {
  let args: unknown
  try { args = JSON.parse(call.arguments) }
  catch { args = null }
  let status: string | undefined
  if (call.name === 'get_status' && typeof args === 'object' && args !== null
    && 'ticket' in args && typeof args.ticket === 'string') {
    status = allowed.get(args.ticket)
  }
  const output = JSON.stringify({ status: status ?? '无法核实' })
  return { type: 'function_call_output', call_id: call.call_id, output }
}`,
    explanation: 'runTool 接收接口已识别的调用事件和服务端预先限定的工单表。先解析参数字符串，只接受指定工具和字符串工单号。查询不到时返回“无法核实”，再把精简结果编码成字符串，按 Responses API 的工具结果格式与原调用配对。',
    task: '准备只含 T17 的假工单表，模拟两次 get_status 调用，一次查 T17，一次查 T18，倒序处理并核对结果。',
    solution: '用 new Map([["T17", "待核对"]]) 作为 allowed。两次调用分别传 call_id 为 c1 和 c2，arguments 用 JSON.stringify({ ticket: "T17" }) 及对应的 T18 构造。先执行 c2 应得到“无法核实”，后执行 c1 应得到“待核对”，两次返回的 call_id 都应与各自请求一致。',
    quiz: {
      question: '模型返回了参数完整的 get_status 调用请求，下一步应该做什么？',
      options: ['把调用参数作为查询结果展示', '让模型再生成一次状态，取两次结果的交集', '由服务端校验并查询，再带原调用标识回传结果'],
      correct: 2,
      reason: '调用请求表达查询意图，只有服务端读取获准访问的数据并回传，模型才有本轮可用的事实依据。',
    },
    resource: {
      name: 'OpenAI：函数调用流程',
      url: 'https://developers.openai.com/api/docs/guides/function-calling',
    },
  },
  {
    id: 'rag-1',
    title: '从关键词基线理解 RAG',
    minutes: 16,
    intro: '重复扣款的处理规则刚刚更新，怎样让助手今天就按新条款起草回信？',
    video: {
      youtubeId: 'T-D1OfcDW1M',
      title: 'What is Retrieval-Augmented Generation (RAG)?',
      durationSeconds: 396,
    },
    sections: [
      {
        title: '先查资料，再组织语言',
        body: '检索增强生成简称 RAG。它类似页面先请求最新数据，再把数据交给组件渲染。服务端先从获准使用的知识库找出相关段落，连同问题一起提供给模型，要求回答有据可查。规则变动时更新资料和检索索引即可，不必为了改一句条款重新训练模型。',
      },
      {
        title: '先做一个能解释的对照组',
        body: '从少量假邮件人工提取关键词，在现行条款中做字面匹配，记录命中的段落编号。像“重复扣款”这样的规范用语很适合精确查找，客服还能看懂为什么命中。把这组结果固定下来，以后引入向量检索才知道多找回了哪些问题、又漏掉了哪些。',
      },
      {
        title: '区分没查到和没有规定',
        body: '用户说“续费扣了两次”，文档却只写“重复扣款”，整串查找自然落空。空结果只说明这次检索未找到证据，不能据此断言公司没有相关规定。先用少量同义词修补高频漏查，再评估更多表达是否值得引入语义检索。',
      },
    ],
    language: 'SQL',
    code: `WITH chunks(id, body) AS (
  VALUES ('B1', '重复扣款：先核对两笔交易状态。'),
         ('B2', '预授权记录不等同于已入账扣款。'),
         ('F1', '开具发票需确认抬头。')
), queries(term) AS (
  VALUES ('重复扣款'), ('扣了两次'), ('发票')
)
SELECT q.term, c.id
FROM queries AS q
LEFT JOIN chunks AS c ON strpos(c.body, q.term) > 0
ORDER BY q.term, c.id;`,
    explanation: '这条 PostgreSQL 查询用两组临时数据模拟资料和检索词。strpos 返回子串第一次出现的位置，找不到时为 0。左连接保留未命中的问题，因此能看到“重复扣款”对应 B1，“发票”对应 F1，“扣了两次”的编号为空。',
    task: '把前两个问题的标准答案都定为 B1，第三个定为 F1。给“扣了两次”补一个同义词映射，计算改动前后的命中题数。',
    solution: '将 strpos 的第二个参数改为 CASE WHEN q.term = \'扣了两次\' THEN \'重复扣款\' ELSE q.term END，输出仍保留 q.term。原来 3 题中有 2 题找到目标段落，改后应为 3 题。再加“被扣两回”会再次漏查，说明这次改动仅覆盖了已知表达。',
    quiz: {
      question: '资料库中有“重复扣款”条款，检索“扣了两次”却没有结果，最先检查什么？',
      options: ['生成回复的最大长度', '回复提示词中要求的语气', '检索词与原文是否存在字面差异'],
      correct: 2,
      reason: '生成尚未开始，问题就已经出在候选资料缺失。先比较检索词和原文，可以直接验证字面匹配的局限。',
    },
    resource: {
      name: 'PostgreSQL：字符串函数与操作符',
      url: 'https://www.postgresql.org/docs/current/functions-string.html',
    },
  },
  {
    id: 'rag-2',
    title: '文档清洗与语义切分',
    minutes: 18,
    intro: '助手引用了“可以发起复核”，却漏掉前一句“仅限两笔均已入账”，文档该怎么切？',
    sections: [
      {
        title: '检索单元要能独立读懂',
        body: '把整份手册当一个结果，检索到相关段落时也会带回许多不相干的内容。切得过碎又会丢掉主语和条件。像拆前端组件一样，先找有明确职责的边界。处理规则通常要把适用条件、结论和紧随其后的例外放在同一块里。',
      },
      {
        title: '先还原结构，再控制长度',
        body: '从网页或文档提取正文时，去掉重复导航和页脚，保留章节层级、表头和列表顺序。先按小节分组，遇到过长的小节再按段落或句子拆分。把父级标题带进每块检索文本，让“如何申请”这样的短标题也能说明它属于账单还是发票。',
      },
      {
        title: '给每一块留下回去的路',
        body: '相邻块适当重叠能保住跨段信息，但也可能让检索前几名全是重复句子。给每块记录文档标识、版本和原文锚点，展示时可合并相邻结果。不要只用数组下标当作永久编号，否则在开头插入一节，旧引用就会指向错误的段落。',
      },
    ],
    language: 'TypeScript',
    code: `const sections = [
  { anchor: 'charge', title: '重复扣款',
    lines: ['两笔均已入账时，可以发起复核。', '仅有预授权时不适用。'] },
  { anchor: 'hold', title: '预授权',
    lines: ['先核对交易状态，再说明记录性质。'] },
]
const chunks = sections.map(({ anchor, title, lines }) => ({
  id: ['billing', 'v3', anchor].join(':'),
  source: { doc: 'billing', version: 3, anchor },
  text: ['账单手册', title, ...lines].join('\\n'),
}))
console.log(chunks)`,
    explanation: '假设清洗后每个小节都在长度预算内，且原文锚点在同一版本内唯一。每节生成一个块，检索文本保留父标题和原句，来源单独保存。第一块的编号是 billing:v3:charge，正文同时包含复核条件和预授权例外。',
    task: '在手册最前面插入一个“账单下载”小节，再为下一版手册生成一组新块。验证原来的引用是否仍能准确定位。',
    solution: '新小节用 download 作为锚点。插入后按 id 查找 billing:v3:charge，原有两句应都还在。再把版本提取成常量，同时用于 id 和 source，分别传入 3 和 4 生成两组数据。新版对应 billing:v4:charge，旧版编号不变，查询时只取当前版本。',
    quiz: {
      question: '一条规则的结论和例外被固定长度切分到两块，回答常漏掉例外，优先怎么改？',
      options: ['把每块长度再减半，增加返回块数', '按条款边界重切，让结论和例外共同出现', '只保留每条规则的首句作为摘要'],
      correct: 1,
      reason: '缺失的是同一条规则的完整语义。把条件与例外一起索引，比期望两个独立片段恰好同时入选更可靠。',
    },
    resource: {
      name: 'Microsoft Learn：向量检索的文档分块策略',
      url: 'https://learn.microsoft.com/zh-cn/azure/search/vector-search-how-to-chunk-documents',
    },
  },
  {
    id: 'rag-3',
    title: 'Embedding 与向量相似度',
    minutes: 19,
    intro: '来信只说“同一笔钱划走两回”，没出现“重复扣款”四个字，怎么找到相关条款？',
    sections: [
      {
        title: '让近义表达靠得更近',
        body: '嵌入模型把一段文本编码成固定长度的数字数组，称为向量。可以想象把搜索框和文档都放到同一张地图上，表达相近的内容往往落在相近的位置。真实向量通常有很多维度，单个坐标没有明确的业务含义，不能直接读成某个类别的概率。',
      },
      {
        title: '用夹角衡量方向是否一致',
        body: '余弦相似度等于两个向量的点积除以各自长度的乘积。想象在画布上从原点画两支箭头，方向越接近，得分越接近一；垂直时为零，方向相反时为负一。只把一支箭头拉长一倍并不改变方向，所以这种比较不会奖励更长的箭头。',
      },
      {
        title: '相似不代表条款适用',
        body: '“可以复核”和“暂不可以复核”可能非常相似，因为它们谈的是同一件事。向量适合召回候选，具体结论仍要读原文和条件。查询与文档要使用兼容的编码空间，换了模型即使维数相同也不能直接混排，通常需要重新编码文档。',
      },
    ],
    language: 'TypeScript',
    code: `type Vec = [number, number]
function cosine([x, y]: Vec, [a, b]: Vec) {
  const scale = Math.hypot(x, y) * Math.hypot(a, b)
  if (scale === 0) throw new Error('零向量没有方向')
  return (x * a + y * b) / scale
}
const query: Vec = [1, 0]
console.log(cosine(query, [4, 3]))
console.log(cosine(query, [0, 2]))`,
    explanation: '用手写二维坐标模拟“划走两回”、重复扣款条款和发票条款，不需要调用嵌入模型。第一组点积是 4，长度分别为 1 和 5，得到 0.8；第二组点积为 0，得到 0。这个排序来自假坐标，只用于演示计算方法。',
    task: '把第一条文档向量换成 [8, 6]，再试 [-4, -3] 和 [0, 0]。先预测结果，再调用函数核对。',
    solution: '第一组点积和长度同时翻倍，相似度仍为 0.8。第二组方向反转，变成 -0.8。零向量会触发错误，放在最后运行，确认不会把无定义的结果混入排序。不要把 0.8 解读为有八成概率能回答问题。',
    quiz: {
      question: '换用新嵌入模型后，向量维度与旧模型相同，如何保证查询与文档可比较？',
      options: ['用新模型重算文档向量，验证后一起切换', '只用新模型计算查询，继续搜索旧向量', '把两批向量都归一化，就能直接混用'],
      correct: 0,
      reason: '维度相同只表示数组长度一致。归一化能调整长度，无法保证不同模型的坐标方向表示相同语义。',
    },
    resource: {
      name: 'OpenAI：向量嵌入与相似度',
      url: 'https://developers.openai.com/api/docs/guides/embeddings',
    },
  },
  {
    id: 'rag-4',
    title: 'pgvector 与近邻索引',
    minutes: 23,
    intro: '知识库从几页手册增长到几十万段，怎样在 PostgreSQL 里快速找出最接近来信的条款？',
    sections: [
      {
        title: '先得到精确搜索的参照结果',
        body: '安装并启用向量扩展后，文档块可以和向量、版本一起存在表里。没有近似索引时，数据库可以逐行计算距离再取前几名。它相当于把整个列表打分后排序，数据量小时简单可靠，也能作为后续衡量索引是否漏掉近邻的参照。',
      },
      {
        title: '距离越小，位置越靠前',
        body: '上一课的余弦相似度越大越好，而数据库的余弦距离等于一减去相似度。要按距离从小到大排，并限制返回条数。让排序直接使用距离操作符，索引也选择对应的余弦操作符类。若页面要显示相似度，可以在输出列换算，不要改写排序表达式。',
      },
      {
        title: '用内存和精度换查询速度',
        body: '分层近邻图索引会先在稀疏的上层找方向，再到下层细查，减少逐行计算的次数。代价是构建耗时、占用内存，还可能漏掉真正最近的条目。小表即使建了索引也可能走顺序扫描，应该结合执行计划、查询耗时和近邻重合率判断收益。',
      },
    ],
    language: 'SQL',
    code: `CREATE EXTENSION IF NOT EXISTS vector;
CREATE TEMP TABLE chunks (
  id text PRIMARY KEY,
  embedding vector(2) NOT NULL
);
INSERT INTO chunks VALUES
  ('B1', '[4,3]'), ('B2', '[3,4]'), ('F1', '[0,2]');
CREATE INDEX chunks_cosine ON chunks
  USING hnsw (embedding vector_cosine_ops);
SELECT id, 1 - (embedding <=> '[1,0]') AS similarity
FROM chunks
ORDER BY embedding <=> '[1,0]'
LIMIT 2;`,
    explanation: '在已安装 pgvector 且允许启用扩展的练习库中，建二维向量临时表，写入三个非零向量。HNSW 索引选择余弦距离，查询用 <=> 升序取两条。精确排序应先看到 B1 再看到 B2，相似度约为 0.8 和 0.6。',
    task: '先跳过建索引语句执行查询并记录编号，再建索引重查。给两次查询都加执行计划，判断数据库是否实际用了索引。',
    solution: '在同一连接里建表并写入一次。分别在建索引前后给 SELECT 加 EXPLAIN (ANALYZE, BUFFERS)，另执行原查询比较前两名。若计划出现 Seq Scan，说明仍在顺序扫描；出现 Index Scan using chunks_cosine 才使用该索引。三条数据不能证明加速效果，两个结果都含 B1、B2 时近邻重合率为 2/2。',
    quiz: {
      question: '已经建立余弦 HNSW 索引，哪种写法最符合按最近向量取前五名的索引查询形式？',
      options: ['按余弦距离降序并限制五条', '按一减余弦距离降序并限制五条', '按余弦距离操作符的结果升序并限制五条'],
      correct: 2,
      reason: '索引需要匹配的距离操作符、升序和条数限制。相似度降序在数学上等价，但改写表达式可能让规划器无法利用该索引排序。',
    },
    resource: {
      name: 'pgvector：HNSW 索引与距离操作符',
      url: 'https://github.com/pgvector/pgvector#hnsw',
    },
  },
  {
    id: 'rag-5',
    title: '混合检索、融合与重排',
    minutes: 22,
    intro: '来信既有精确的账单代号 B17，又用“划走两回”描述问题，应该信哪一路检索结果？',
    sections: [
      {
        title: '两路检索各自保留强项',
        body: '产品代号和条款编号适合字面匹配，口语改写则更适合语义检索。可以在同一授权范围和有效版本内分别取两路候选，用稳定的文档块编号合并。像合并两个来源的搜索建议一样，要先去掉重复项，再决定有限的展示位置留给谁。',
      },
      {
        title: '分数不可比时，先比名次',
        body: '关键词检索的原始得分可能是十几，余弦相似度却不会大于一，直接相加容易让一路压过另一路。倒数排名融合简称 RRF，每条结果在每个榜单按名次贡献一份权重，再把同一条的贡献相加。它不依赖原分数的量纲，但会忽略分差有多大。',
      },
      {
        title: '把精细判断留给少量候选',
        body: '融合只知道每一路排第几，没有一起读过问题和条款。可以把前几条交给重排模型，逐对阅读并判断相关性，或用明确的产品适用规则重排。候选越多，额外耗时越高；如果目标段落根本没进入候选，再好的重排也无法把它找回来。',
      },
    ],
    language: 'TypeScript',
    code: `const keyword = ['B1', 'B2', 'F1']
const semantic = ['B2', 'B3', 'B1']
const scores = new Map<string, number>()
for (const list of [keyword, semantic]) {
  list.forEach((id, index) => {
    const rank = index + 1
    const previous = scores.get(id) ?? 0
    scores.set(id, previous + 1 / (60 + rank))
  })
}
const ranked = [...scores].sort((a, b) => b[1] - a[1])
console.log(ranked.map(([id]) => id))`,
    explanation: '假设每个榜单内部已去重，名次从 1 开始。60 是示例平滑常数，越大时相邻名次的权重越接近。B2 的贡献是 1/62 加 1/61，略高于 B1 的 1/61 加 1/63，最终顺序为 B2、B1、B3、F1。这里完成的是融合，尚未重排。',
    task: '已知 B1 明确适用产品 B17，B2 和 B3 是通用条款。只对融合后的前三名做一次规则重排，优先展示明确匹配的条款。',
    solution: '用 const exact = new Set(["B1"]) 标记产品匹配，再执行 ranked.slice(0, 3).sort(([a], [b]) => Number(exact.has(b)) - Number(exact.has(a)))。稳定排序应得到 B1、B2、B3，通用条款保持原顺序。若只取前一名再重排，B1 不会出现。',
    quiz: {
      question: '正确条款排在两路检索的第十一名，每路只取前十条，重排后始终找不到它，应该先改哪里？',
      options: ['扩大候选范围或改善初次检索', '增加重排模型的输出精度', '把最终回复的字数上限调高'],
      correct: 0,
      reason: '目标条款没有进入候选集合。重排只能改变已有条目的先后，扩大召回范围后才有机会改善结果。',
    },
    resource: {
      name: 'Microsoft Learn：混合检索与倒数排名融合',
      url: 'https://learn.microsoft.com/zh-cn/azure/search/hybrid-search-ranking',
    },
  },
  {
    id: 'rag-6',
    title: '引用溯源与检索评测',
    minutes: 25,
    intro: '草稿末尾附着一条真实链接，但打开后发现是过期条款，怎么判断这次回答到底错在哪一步？',
    sections: [
      {
        title: '先确定这次允许使用哪些证据',
        body: '由服务端根据当前客服、工作区和生效时间限定检索范围，关键词与向量查询都要带同样的限制。旧版本可以保留供审计，却不能混进今天的答复。像给前端缓存设计键一样，缓存复用也要区分权限范围和版本，权限变动后重新核验。',
      },
      {
        title: '把每个结论连回原文',
        body: '让模型只返回本轮证据编号，由服务端核验编号并生成可打开的文档、版本和段落链接。链接存在还不够，原句必须支持对应结论。“两笔均已入账可复核”并不能证明本单两笔都已入账。缺少交易记录时应说明还需核对，不能替用户下结论。',
      },
      {
        title: '把检索失败和生成失败分开量',
        body: '给可回答的假邮件标注必需证据，计算前几条结果找回了其中多少，这就是指定截断位置的召回率。再逐句检查回答是否忠于证据。对没有适用资料的问题单独统计正确拒答率，同时记录误拒答和越权引用，别让平均分掩盖严重错误。',
      },
    ],
    language: 'TypeScript',
    code: `const allowed = new Set(['B1:v3', 'B2:v3', 'F1:v1'])
const required = new Set(['B1:v3', 'B2:v3'])
const results = ['B1:v3', 'F1:v1', 'B2:v3']
function evaluate(k: number, citations: string[]) {
  const top = new Set(results.slice(0, k))
  const hits = [...required].filter(id => top.has(id)).length
  const recall = required.size > 0 ? hits / required.size : null
  const isValid = citations.length > 0 && citations.every(id =>
    top.has(id) && allowed.has(id))
  return { recall, isValid }
}
console.log(evaluate(2, ['B1:v3']))
console.log(evaluate(3, ['B1:v2']))`,
    explanation: '假设 results 已经按权限和版本过滤，allowed 是当前可用编号。前两名只找回一条必需证据，召回率 0.5，引用编号有效；取前三名时召回率变成 1，但旧版 B1:v2 无效。isValid 只检查编号归属，不能证明原文支持结论，没有标准证据的题也不计入召回率。',
    task: '为“本单一定能退款吗”增加一条缺少交易记录的拒答案例，再加入一条有完整证据的可答题。分别检查拒答行为与引用权限。',
    solution: '给每题标记 shouldRefuse 和实际 didRefuse。第一题应只提示需核对，不许承诺退款；第二题设置成“复核需要哪些条件”，取前三名并引用 B1:v3 作答。预期正确拒答 1/1、误拒答 0/1。再把第二题引用改成未授权的 X1:v3，isValid 必须为 false；把引用换成 F1:v1 虽能通过编号检查，人工核对时仍应判为证据不支持。',
    quiz: {
      question: '前几名已包含所有必需条款，草稿却引用发票条款来证明可以退款，哪项检查最能定位问题？',
      options: ['继续提高检索召回率', '逐条核对引用原文是否支持对应结论', '检查引用链接是否可以打开'],
      correct: 1,
      reason: '召回完整只说明资料已送达。发票链接即使真实且有权访问，也不能支撑退款结论，问题出在证据选用和生成环节。',
    },
    resource: {
      name: 'Microsoft Learn：检索增强生成评估器',
      url: 'https://learn.microsoft.com/zh-cn/azure/foundry/concepts/evaluation-evaluators/rag-evaluators',
    },
  },
]
