import type { Lesson } from './types'

export const backend: Lesson[] = [
  {
    id: 'node-1',
    title: 'Node.js 运行时与事件循环',
    minutes: 15,
    intro: '智能邮件工单助手正在整理一批模拟邮件，为什么连只返回一个数字的未读计数接口也变慢了？',
    video: {
      youtubeId: '8aGhZQkoFbQ',
      title: 'What the heck is the event loop anyway?',
      durationSeconds: 1613,
    },
    sections: [
      {
        title: '一次长任务，影响多个请求',
        body: '浏览器主线程忙着执行脚本时，点击事件只能排队。一个普通的 Node.js 进程也有一条执行应用代码的主线程，但这里排队的是许多用户的请求。即使数据库已经返回结果，处理结果的回调也得等当前这段同步代码跑完。',
      },
      {
        title: '区分等待和计算',
        body: '读取邮件时，运行时可以把网络等待交给操作系统，把部分文件操作交给线程池。等待期间，主线程能处理其他工单。拿到正文后逐字清洗、分词就不同了：这些计算仍占用主线程，给函数加上异步声明不会把计算移走。',
      },
      {
        title: '把执行机会还给事件循环',
        body: '可以像分批渲染长列表一样，每处理一小批邮件就主动让出执行权。连续等待已经完成的 Promise，只会不断安排微任务，仍可能耽误网络回调。这里把后续计算交给事件循环调度；若单封邮件就很耗时，应考虑工作线程池。',
      },
    ],
    language: 'TypeScript',
    code: `import { setImmediate as yieldLoop } from 'node:timers/promises'

async function countUrgent(subjects: string[]) {
  let count = 0
  for (let i = 0; i < subjects.length; i++) {
    if (subjects[i]?.includes('紧急')) count++
    if ((i + 1) % 500 === 0) await yieldLoop()
  }
  return count
}`,
    explanation: '先引入返回 Promise 的 setImmediate。循环每扫过 500 个主题就暂停，给事件循环处理其他回调的机会，恢复后沿用原来的计数。500 是实验起点，不是固定的时间预算。',
    task: '生成一百万个交替为“紧急”和“咨询”的主题。在计数前安排一次 setImmediate 打印“收到请求”，比较保留和移除让出操作时的日志顺序。',
    solution: '用 Array.from 按索引奇偶生成主题，在同一个异步函数中先注册日志回调，再等待 countUrgent 并打印结果。两版都应得到 500000。分批版先打印“收到请求”，不分批版先打印计数。再缩小批次，观察总耗时是否因调度次数增多而上升。',
    quiz: {
      question: '把同步分词循环放进 async 函数后，计数接口仍卡顿，最直接的原因是什么？',
      options: ['数据库连接必须等到分词完成才会建立', '循环仍在主线程执行，其他回调只能等待', '异步函数会把所有请求排成串行队列'],
      correct: 1,
      reason: 'async 改变返回值和暂停方式，不改变计算所在的线程。应先判断时间花在等待还是计算上。',
    },
    resource: {
      name: 'Node.js：事件循环、定时器与 nextTick',
      url: 'https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick',
    },
  },
  {
    id: 'node-2',
    title: '异步任务与并发控制',
    minutes: 16,
    intro: '为两百封模拟邮件生成摘要时，逐封等待太慢，一起发出又触发了服务限流，怎样控制在途请求数？',
    sections: [
      {
        title: '等待一组结果不等于安排任务',
        body: '前端批量上传图片时，通常会限制同时上传的文件数。处理邮件摘要也一样。对整个数组调用映射函数时，请求往往已经发出了。随后调用 Promise.all 只是等待这些结果，并没有给请求划分批次，更不会自动限制并发。',
      },
      {
        title: '让空闲的执行者领下一封',
        body: '假设同时允许四个请求。把邮件硬分成每组四封，组里最慢的一封会让其他三个位置空等。换成四个持续取件的执行者，谁先完成谁就领取下一封。只要领取动作中间没有暂停，同一事件循环里的执行者就不会取到同一个位置。',
      },
      {
        title: '并发上限和频率上限不同',
        body: '四个位置限制的是同一时刻还没结束的请求数。若每次只需十毫秒，一秒仍可能发出几百次请求。遇到按秒限制请求次数的服务，还要控制启动频率。另一个容易忽略的细节是，一个任务失败并不会自动取消其他已启动的请求。',
      },
    ],
    language: 'TypeScript',
    code: `async function summarizeBatch(
  ids: string[], summarize: (id: string) => Promise<string>
) {
  const results: PromiseSettledResult<string>[] = []
  const pending = ids.entries()
  async function work() {
    for (const [index, id] of pending) {
      const [result] = await Promise.allSettled([summarize(id)])
      results[index] = result
    }
  }
  await Promise.all(Array.from({ length: 4 }, work))
  return results
}`,
    explanation: '四次调用 work 共享同一个迭代器，每次先同步取出索引和编号，再等待异步摘要。allSettled 把被拒绝的请求也变成一条结果，执行者可以继续取件。按原索引写入，让返回顺序与输入一致。',
    task: '用十个编号和一个延迟不同的模拟摘要函数，记录同时执行的峰值。让第 3 封抛出错误，检查第 10 封是否仍能完成。',
    solution: '把模拟函数写成 async，进入时将 active 加一，用 Math.max 更新 peak，在 finally 中将 active 减一。等待短暂延迟后仅对编号 3 抛错。验收时 peak 应为 4，最终 active 为 0，十条结果按输入排列，只有索引 2 的状态为 rejected。',
    quiz: {
      question: '摘要服务规定每秒最多启动十次请求。把并发数设为四后，还需要什么？',
      options: ['把结果按输入顺序排序', '每四个请求改用一次 Promise.all', '按时间窗口限制请求的启动次数'],
      correct: 2,
      reason: '并发数约束在途任务，频率约束单位时间内新启动的任务。请求完成得越快，两者的差别越明显。',
    },
    resource: {
      name: 'MDN：Promise.allSettled 的结果与顺序',
      url: 'https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Promise/allSettled',
    },
  },
  {
    id: 'node-3',
    title: 'Stream 与背压',
    minutes: 15,
    intro: '把几千封模拟邮件的附件打包归档时，为什么读得越快，进程占用的内存反而越高？',
    sections: [
      {
        title: '从整份文件改成一连串数据块',
        body: '在浏览器里，下载大文件时可以逐块读取响应体。服务端也能把读取、压缩和写入串成管道，让前一段的输出成为后一段的输入。第一块数据还在写入时，后面的块可以陆续到达，不必先在内存里凑齐整份附件。',
      },
      {
        title: '让慢的一端决定速度',
        body: '想象读盘每秒能提供一百兆字节，压缩后写盘却跟不上。如果只管往下游塞，积压就会变成内存占用。可写流返回假值表示当前块已经接收，但缓冲达到阈值。此时应暂停写入，等排空通知再送下一块，这就是背压。',
      },
      {
        title: '缓冲阈值不是内存上限',
        body: '每一段流都可能有自己的缓冲，压缩器也需要工作空间。即使单条管道很节制，同时启动几百条仍可能耗尽内存。优先用管道工具传递背压和错误，外层再限制同时归档的附件数。中途失败时，还要处理磁盘上的半成品。',
      },
    ],
    language: 'TypeScript',
    code: `import { createReadStream, createWriteStream } from 'node:fs'
import { pipeline } from 'node:stream/promises'
import { createGzip } from 'node:zlib'

async function archiveAttachment() {
  await pipeline(
    createReadStream('sample.txt'),
    createGzip(),
    createWriteStream('sample.txt.gz', { flags: 'wx' })
  )
}`,
    explanation: '读取流提供原始块，压缩流转换内容，写入流接收压缩结果。pipeline 负责协调快慢，并在出错时拒绝返回的 Promise。wx 要求新建文件，避免同名归档被悄悄覆盖。',
    task: '把归档改成先写临时文件，压缩完成后才让最终文件可见。用存在和不存在的输入文件各试一次。',
    solution: '为每次归档分配唯一编号，在同一目录先写“编号.gz.part”。等待 pipeline 成功后，用 node:fs/promises 的 rename 改为“编号.gz”；失败时用 rm 清理本次临时文件并重新抛错。成功时解压内容应与原文一致，失败时不应留下本次的正式文件或临时文件。',
    quiz: {
      question: '手动调用 writable.write(chunk) 返回 false，下一步该怎么做？',
      options: ['暂停后续写入，等 drain 再写下一块', '等 drain 后重新写入刚才那一块', '立即结束流，因为当前块已被丢弃'],
      correct: 0,
      reason: '返回 false 是缓冲压力信号，不是拒收当前块。重复发送同一块会造成数据重复。',
    },
    resource: {
      name: 'Node.js：理解流中的背压',
      url: 'https://nodejs.org/en/learn/modules/backpressuring-in-streams',
    },
  },
  {
    id: 'node-4',
    title: 'HTTP 接口与参数校验',
    minutes: 14,
    intro: '前端已把工单优先级限定为三个选项，为什么服务端仍会收到字符串“1”或空值？',
    sections: [
      {
        title: '把网络当作类型边界',
        body: '前端的类型检查只覆盖参与编译的代码。旧版客户端、导入脚本和新版表单可能发送不同形状的数据，网络上传来的字节也不会附带类型证明。服务端先把解析结果当成未知值，通过运行时检查后再交给业务函数。',
      },
      {
        title: '为写操作约定清晰的输入',
        body: '假设更新工单优先级的接口只接收低、中、高三个字符串。校验时既要看字段是否存在，也要检查值是否属于允许集合。像把表单状态转换成提交参数一样，返回一个只含已验证字段的新对象，不要把整份请求直接传给数据库。',
      },
      {
        title: '区分格式错误和业务冲突',
        body: '若请求体连合法的 JSON 都不是，可以返回状态码 400。格式正确但优先级不在允许范围内，这里约定返回 422，并指出出错字段，方便前端在对应输入框显示提示。若优先级有效，但工单已经归档不允许修改，则属于资源状态冲突，可以返回 409。',
      },
    ],
    language: 'TypeScript',
    code: `function parsePriority(input: unknown) {
  if (typeof input !== 'object' || input === null ||
      !('priority' in input)) return null
  const value = input.priority
  if (value !== 'low' && value !== 'normal' && value !== 'high') {
    return null
  }
  return { priority: value } as const
}`,
    explanation: '先排除基本类型和 null，再判断字段是否存在。三个字面量比较把未知值收窄到允许集合。调用方拿到 null 时返回字段错误，否则只使用新对象中的 priority。这里的 as const 用来保留字面量类型，不承担校验。',
    task: '为修改优先级的路由补上请求解析和错误响应。分别提交破损的 JSON、数字优先级以及带额外字段的合法对象。',
    solution: '只在读取 request.json() 时捕获 JSON 语法错误并返回 400。将结果交给 parsePriority，返回 null 就响应 422 和字段名 priority。用模拟保存函数记录入参，前两次不应调用；提交 {"priority":"high","extra":1} 时应只保存 {"priority":"high"}，成功返回 204 和空响应体。',
    quiz: {
      question: '哪种做法能确保传给保存函数的优先级确实属于三个允许值？',
      options: ['给解析结果加上接口类型断言', '只要 JSON 解析成功就使用原对象', '在运行时逐个比对允许值，再构造保存参数'],
      correct: 2,
      reason: '解析成功只证明语法有效。类型断言会在编译后消失，只有运行时检查能验证实际收到的值。',
    },
    resource: {
      name: 'TypeScript 手册：类型收窄',
      url: 'https://www.typescriptlang.org/docs/handbook/2/narrowing.html',
    },
  },
  {
    id: 'node-5',
    title: 'SSE 流式响应与取消',
    minutes: 20,
    intro: '回复草稿已经逐字出现在页面上，但用户关掉工单后，为什么后台还在生成剩余内容？',
    sections: [
      {
        title: '在一次响应里发送多条事件',
        body: '草稿生成主要是服务器向页面单向推送，适合使用服务器发送事件。浏览器用 EventSource 发起长连接，服务端返回事件流类型的响应。每个事件以空行结束，浏览器据此分帧。一次网络读取可能只拿到半条事件，也可能拿到好几条。',
      },
      {
        title: '让取消信号沿调用链传递',
        body: '前端卸载组件时会清理订阅，服务端也需要对称的清理动作。页面关闭连接后，监听响应关闭事件，用取消控制器通知生成器停止。上游若在等待模型接口，还必须把同一个信号传给实际的网络请求，否则只是停止了展示。',
      },
      {
        title: '正常完成也需要一个约定',
        body: '浏览器的事件源默认可能在连接中断后重连。若把连接结束直接当成草稿完成，客户端可能再次触发生成。可以先发送一个命名的完成事件，让页面收到后主动关闭事件源。若要支持断线续传，还需保存事件编号和相应片段。',
      },
    ],
    language: 'TypeScript',
    code: `import { once } from 'node:events'
import type { ServerResponse } from 'node:http'

async function sendDraft(res: ServerResponse, draft: (s: AbortSignal) => AsyncIterable<string>) {
  const controller = new AbortController()
  const { signal } = controller
  res.once('close', () => controller.abort())
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' })
  res.flushHeaders()
  for await (const text of draft(signal)) {
    const frame = 'data: ' + JSON.stringify(text) + '\\n\\n'
    if (!res.write(frame)) await once(res, 'drain', { signal })
  }
  res.end('event: done\\ndata: {}\\n\\n')
}`,
    explanation: '先订阅响应关闭并立即发出响应头，再逐段读取草稿。JSON 编码保留正文换行，末尾两个换行用于分帧。写缓冲满时等待 drain，断开也能取消等待。路由调用方须捕获拒绝：断开导致的取消正常收尾，其他错误记录后关闭响应。',
    task: '用可取消的定时器每隔一小段时间生成一行模拟草稿，在页面加入停止按钮，分别验证中途停止和自然结束。',
    solution: '在异步生成器中调用 node:timers/promises 的 setTimeout(200, undefined, { signal })，每次等待后记录序号并产出一行，共十行。页面在按钮点击和 done 事件中都调用 source.close()。第三行点停止后，服务端序号应停止增长；自然结束应显示十行，网络面板中不再出现新连接。',
    quiz: {
      question: '页面已停止接收草稿，生成服务却仍持续工作，最应检查哪一环？',
      options: ['是否为每条消息加上了事件编号', '响应关闭时是否取消了上游实际执行的请求', '是否把每个文本片段拆成了单个字符'],
      correct: 1,
      reason: '客户端关闭连接只影响传输。上游任务必须收到取消信号并响应它，才会真正停止计算或等待。',
    },
    resource: {
      name: 'MDN：使用服务器发送事件',
      url: 'https://developer.mozilla.org/zh-CN/docs/Web/API/Server-sent_events/Using_server-sent_events',
    },
  },
  {
    id: 'node-6',
    title: '服务部署与故障排查',
    minutes: 22,
    intro: 'Docker 中的工单服务上传大附件后偶尔重启，滚动更新时还会丢掉进行中的草稿，该从哪里查起？',
    sections: [
      {
        title: '先把重启放回时间线',
        body: '像排查页面崩溃一样，先对齐故障前后的请求量、附件大小、错误日志和容器退出记录。退出码 137 常见于进程被强制终止，但单看它不能断定内存不足。还要核对容器的内存限制、峰值以及平台是否记录了内存耗尽事件。',
      },
      {
        title: '堆内存只是进程的一部分',
        body: '定期采样进程内存。已用堆反映脚本对象占用，常驻内存还包括代码、原生分配和驻留的缓冲区。附件处理时若堆平稳而常驻内存和数组缓冲一起上涨，先看在途附件数。若相同负载下回收后的堆基线不断抬升，再查长期引用。',
      },
      {
        title: '退出也有先后顺序',
        body: '用 Docker 的执行形式直接启动 Node，让停止信号能到达应用。收到信号后先撤掉就绪状态，停止接收新请求，再等待在途请求结束，最后关闭数据库连接池。长连接可能一直不结束，应主动通知它们收尾，并给整个过程设定期限。',
      },
    ],
    language: 'TypeScript',
    code: `import type { Server } from 'node:http'
function registerShutdown(server: Server, closePool: () => Promise<void>) {
  process.once('SIGTERM', () => {
    setTimeout(() => process.exit(1), 8000).unref()
    server.close(async (error) => {
      try {
        if (error) throw error
        await closePool()
      } catch (cause) {
        console.error(cause)
        process.exitCode = 1
      }
    })
  })
}`,
    explanation: '这里假定服务已启动且没有独立消费任务。收到 SIGTERM 后停止监听，连接排空才关池。期限计时器不阻止进程自然退出，若仍有句柄拖住进程，八秒后强制退出。容器的停止宽限期要更长。生产服务还应同步更新就绪状态并结束活跃的事件流。',
    task: '用 Docker 运行一个带两秒延迟接口的模拟工单服务，记录收到停止信号、响应完成和连接池关闭的顺序，再对比附件处理前后的内存采样。',
    solution: '在镜像中用 CMD ["node","dist/server.js"] 启动，注册退出函数，用模拟 closePool 打印关池日志。请求发出后执行 docker stop -t 12 加容器名。应先收到信号，再完成响应，最后关池并正常退出。另一次启动时记录 process.memoryUsage() 的 rss、heapUsed 和 arrayBuffers，比较单个与并发附件的峰值，不把三个值相加。',
    quiz: {
      question: '收到停止信号时，一条已接收的工单请求还要写数据库，应该如何处理？',
      options: ['停止接收新请求，等在途请求完成后再关池', '立即关闭连接池，等所有请求自行重试', '先调用 process.exit(0)，再在退出回调中异步写库'],
      correct: 0,
      reason: '在途请求仍依赖连接池。立即退出不会等待异步清理，提前关池则可能让本可完成的请求失败。',
    },
    resource: {
      name: 'Node.js：进程信号、内存统计与退出',
      url: 'https://nodejs.org/api/process.html',
    },
  },
  {
    id: 'db-1',
    title: '数据建模与 SQL 查询',
    minutes: 18,
    intro: '一张工单可以来回回复多次，怎样让工单列表既显示邮件数，又不把同一张工单排成多行？',
    sections: [
      {
        title: '先决定一行代表什么',
        body: '在页面上，一张工单卡片里嵌套着邮件列表，但数据库不必照搬组件树。工单表每行记录一个处理流程，保存主题、状态和所属团队；邮件表每行记录一封来信或回复。这样追加邮件不需要重写整段对话，也能单独查询某封邮件。',
      },
      {
        title: '用约束表达表之间的关系',
        body: '这里把一个团队称为一个租户。工单编号全局唯一，邮件同时保存租户和工单编号。可在工单表为这两列建立联合唯一约束，再让邮件表用相同的两列建立外键。这样数据库不仅检查工单是否存在，还检查邮件和工单是否属于同一团队。',
      },
      {
        title: '先关联，再回到工单粒度',
        body: '工单与邮件关联后，一张工单可能展开成多行。用左连接可以保留刚创建、尚无邮件的工单，再按工单分组统计。没有匹配项时，右表字段为空，但左边仍有一行，所以要数邮件的非空编号，不能直接数连接后的行数。',
      },
    ],
    language: 'SQL',
    code: `SELECT t.id, t.subject, COUNT(m.id) AS message_count
FROM tickets AS t
LEFT JOIN messages AS m
  ON m.tenant_id = t.tenant_id
 AND m.ticket_id = t.id
WHERE t.tenant_id = $1
GROUP BY t.id, t.subject
ORDER BY t.id DESC
LIMIT 20;`,
    explanation: '将当前租户作为第一个绑定参数。关联条件同时对齐租户与工单编号，分组把多封邮件收回同一行。COUNT 忽略空编号，因此没有邮件的工单得到零。最后按编号倒序取二十张工单。',
    task: '准备三张模拟工单，分别有零封、一封和三封邮件。把查询改为只统计收到的来信，仍需显示只有回复的工单。',
    solution: '把一封邮件设为回复，三封里设两封来信、一封回复。在 LEFT JOIN 的 ON 条件中增加 AND m.direction = \'inbound\'，不要放在 WHERE 中。按三张工单的编号核对计数应为 0、0、2，且列表仍有三行。切换绑定的租户后不应出现这些工单。',
    quiz: {
      question: '左连接后，没有邮件的工单却显示一封，最可能是哪一处写错了？',
      options: ['按工单编号和主题同时分组', '用 COUNT(*) 统计连接后的行数', '在关联条件中比较了两边的租户编号'],
      correct: 1,
      reason: '左连接会保留一行右侧全为空的记录。COUNT(*) 会计入这行，而 COUNT(m.id) 不会。',
    },
    resource: {
      name: 'PostgreSQL：表表达式、连接与分组',
      url: 'https://www.postgresql.org/docs/current/queries-table-expressions.html',
    },
  },
  {
    id: 'db-2',
    title: '索引与慢查询分析',
    minutes: 19,
    intro: '工单列表只取最新二十条待处理记录，数据积累后为什么仍要扫描和排序大量历史工单？',
    sections: [
      {
        title: '从查询形状倒推索引',
        body: '把索引想成一本预先排好序的目录。页面先限定团队，再按更新时间倒序查看待处理工单。把租户放在目录第一列，同一团队的记录就会靠在一起；紧接着按时间和编号排序，数据库有机会顺着目录取够二十条就停下。',
      },
      {
        title: '只给高频子集建目录',
        body: '若绝大多数历史工单都已关闭，可以只把待处理记录纳入部分索引。它更小，但查询条件必须能让规划器确认结果一定落在这个子集里。若页面还要查全部状态，这个索引就无法覆盖。状态切换和更新时间变化也会增加维护成本。',
      },
      {
        title: '看实际执行，不靠猜测',
        body: '像读浏览器性能记录一样，先找耗时和工作量集中的步骤。执行计划会列出扫描方式、估算行数和实际行数，还能展示缓冲区访问情况。小表顺序扫描可能更快，看到它不必立刻加索引。带实际分析的命令会真的执行查询。',
      },
    ],
    language: 'SQL',
    code: `CREATE INDEX tickets_open_feed_idx
ON tickets (tenant_id, updated_at DESC, id DESC)
WHERE status = 'open';

EXPLAIN (ANALYZE, BUFFERS)
SELECT id, subject, updated_at
FROM tickets
WHERE tenant_id = 'demo' AND status = 'open'
ORDER BY updated_at DESC, id DESC
LIMIT 20;`,
    explanation: '示例假设租户编号为文本，更新时间非空。索引只收录 open 工单。时间相同时按唯一编号打破平局，让排序稳定。读取计划时，观察 Limit 下是否仍有大范围排序，以及为返回二十行实际读了多少数据。',
    task: '在模拟表里准备多个租户和大量已关闭工单。先执行下半段查询，再创建索引并重复查询，比较执行计划。',
    solution: '先用 ANALYZE tickets 更新统计信息。记录建索引前后的扫描节点、Sort 节点、被过滤行数和缓冲区读数。确认两次返回的编号顺序一致。数据量较大且待处理记录占比较低时，通常能看到索引扫描直接向 Limit 供数；若仍顺序扫描，先检查数据分布和表大小。',
    quiz: {
      question: '哪条查询不能只靠示例的部分索引找到全部候选工单？',
      options: ['限定租户和 open 状态，取最近十条', '限定租户和 open 状态，再筛选某个主题', '限定租户但不限制状态，取最近二十条'],
      correct: 2,
      reason: '部分索引不含已关闭工单。额外筛选主题可以在候选行上继续判断，但不限制状态时会漏掉整个子集。',
    },
    resource: {
      name: 'PostgreSQL：阅读 EXPLAIN 执行计划',
      url: 'https://www.postgresql.org/docs/current/using-explain.html',
    },
  },
  {
    id: 'db-3',
    title: '事务与并发一致性',
    minutes: 20,
    intro: '两位客服同时点了“领取”，两边都提示成功，刷新后却只有一位负责人，怎样让结果可信？',
    sections: [
      {
        title: '前端禁用按钮管不到另一台设备',
        body: '页面可以防止同一个人连续点击，却无法阻止另一个页面同时提交。若两个请求都先查询工单，发现负责人为空，再按编号直接写入，后一次写入就可能覆盖前一次。即使每个请求都包在事务里，默认隔离级别下仍可能出现这个问题。',
      },
      {
        title: '把前提和修改放进同一条语句',
        body: '让数据库只修改仍无人领取的开放工单。默认的读已提交隔离级别下，若目标行正被其他事务修改，更新会等待。对方提交后，数据库会对新版本重新检查条件。若负责人已有值，等待者就改不到这行，可以据此告诉页面领取失败。',
      },
      {
        title: '业务上不可拆的写入要一起提交',
        body: '一次领取既要更新负责人，也要留下操作记录。把两次写入放进同一事务，可以避免日志写入失败却已经换了负责人。事务期间应复用同一条数据库连接，并尽快提交；不要拿着行锁等待生成摘要或发送邮件等外部操作。',
      },
    ],
    language: 'SQL',
    code: `WITH claimed AS (
  UPDATE tickets
  SET assignee_id = $3, updated_at = now()
  WHERE tenant_id = $1 AND id = $2
    AND status = 'open' AND assignee_id IS NULL
  RETURNING tenant_id, id, assignee_id
)
INSERT INTO ticket_events (tenant_id, ticket_id, actor_id, action)
SELECT tenant_id, id, assignee_id, 'claimed'
FROM claimed
RETURNING ticket_id;`,
    explanation: '依次绑定租户、工单和当前客服编号。更新成功的行通过 RETURNING 传给日志插入，两步在一条语句内原子完成。返回一行才代表领取成功；零行也可能意味着目标不存在或已关闭，页面应刷新可见工单状态。',
    task: '打开两个数据库会话，给同一张未领取工单绑定不同客服编号，分别执行示例，观察第二个会话何时返回。',
    solution: '在会话甲用 BEGIN 开启事务，执行替换好模拟参数的语句但先不提交。会话乙对同一行执行领取，应进入等待。甲执行 COMMIT 后，乙应返回零行；查询确认负责人为甲且只有一条领取日志。换一张工单重试，让甲执行 ROLLBACK，这次乙应成功。',
    quiz: {
      question: '为什么把“先查是否空闲，再无条件更新”放进普通事务仍不够？',
      options: ['两次读取都可能看到空闲，后续写入没有重查前提', '事务只保护查询，不能保护更新', '事务中的更新提交前会被其他会话直接读到'],
      correct: 0,
      reason: '事务保证一组写入一起生效，但不会自动把之前读到的业务条件附加到后续更新。这里需要条件更新或显式加锁。',
    },
    resource: {
      name: 'PostgreSQL：事务隔离与读已提交',
      url: 'https://www.postgresql.org/docs/current/transaction-iso.html',
    },
  },
  {
    id: 'db-4',
    title: '幂等与任务队列',
    minutes: 21,
    intro: '邮件接入服务因响应超时重复投递同一封模拟邮件，怎样避免创建两份摘要任务，又不漏掉第一次任务？',
    sections: [
      {
        title: '先定义什么叫同一件事',
        body: '用户双击提交时，前端常把同一个请求标识带到重试里。邮件接入也要有稳定身份。假设上游只保证同一邮箱里的邮件编号唯一，就把租户、邮箱和上游编号一起作为去重键。主题相同不代表邮件相同，每次随机生成新键也无法识别重试。',
      },
      {
        title: '让邮件和待办任务一起落库',
        body: '如果先保存邮件，再向独立队列投递，进程恰好在两步之间退出，就会留下一封永远没有摘要的邮件。小规模服务可以先用数据库表记录待办任务。通过唯一约束判断是否首次写入，再在同一条语句中为新增邮件创建任务。',
      },
      {
        title: '入队一次不等于只执行一次',
        body: '消费者可能已经生成摘要，却在标记完成前退出。给任务设置领取期限，过期后允许其他消费者重试，能减少任务丢失，却可能发生重复计算。因此保存摘要也要有稳定的唯一键，并把结果写入和任务完成放进同一事务。',
      },
    ],
    language: 'SQL',
    code: `WITH received AS (
  INSERT INTO messages (tenant_id, mailbox_id, external_id, ticket_id, body)
  VALUES ($1, $2, $3, $4, $5)
  ON CONFLICT (tenant_id, mailbox_id, external_id) DO NOTHING
  RETURNING tenant_id, id
)
INSERT INTO jobs (tenant_id, message_id, kind, status)
SELECT tenant_id, id, 'summarize', 'pending'
FROM received
RETURNING message_id;`,
    explanation: '前提是三个去重字段均非空，并已建立联合唯一约束。第一次插入返回邮件编号，外层据此新建任务。重复投递时 received 为空，不再入队。若任务写入失败，邮件写入也会回滚，下一次投递仍可重试。',
    task: '为模拟邮件表补上去重约束，连续提交两次相同的五个参数。再只改变邮箱编号，观察邮件数和任务数。',
    solution: '确认三列均为 NOT NULL 后执行 ALTER TABLE messages ADD UNIQUE (tenant_id, mailbox_id, external_id)。用 BEGIN 开启测试事务。前两次合计应新增一封邮件和一条任务，第二次返回零行；换成同租户的另一个邮箱后，两表应各新增一行。最后用 ROLLBACK 撤销测试数据。',
    quiz: {
      question: '邮件和任务已经原子写入，为什么摘要结果仍需要去重？',
      options: ['因为消费任务时需要重新分配邮件编号', '因为消费任务成功后、确认完成前可能中断', '因为重复投递时，外层插入仍会创建新任务'],
      correct: 1,
      reason: '入队去重保护的是创建任务这一刻。消费与确认之间仍有中断窗口，重试时要让重复写入产生相同的业务结果。',
    },
    resource: {
      name: 'PostgreSQL：INSERT 与 ON CONFLICT',
      url: 'https://www.postgresql.org/docs/current/sql-insert.html',
    },
  },
  {
    id: 'db-5',
    title: 'Redis 缓存策略',
    minutes: 17,
    intro: '每次切换工单都要重新统计团队待处理数，能否让侧栏更快，又让客服知道数字何时可能过期？',
    video: {
      youtubeId: 'dGAgxozNWFE',
      title: 'Cache Systems Every Developer Should Know',
      durationSeconds: 348,
    },
    sections: [
      {
        title: '先约定能容忍多旧的数据',
        body: '前端查询库会给不同数据设置不同的新鲜期，服务端缓存也应从业务容忍度出发。团队侧栏的待处理数晚几秒通常可以接受，但点击领取时必须以数据库当前状态为准。缓存适合加速重复读取，不应代替决定写入能否发生的判断。',
      },
      {
        title: '读时填充，写后失效',
        body: '读取时先查缓存，命中就返回，未命中才查数据库并写入带过期时间的结果。工单状态变更提交后删除对应缓存，下次访问再计算。若删除失败，过期机制还能让旧值被淘汰。缓存键必须覆盖影响结果的条件，包括租户和可见范围。',
      },
      {
        title: '失效并不保证立刻一致',
        body: '一次慢查询可能先读到旧数字，恰好在另一个请求提交并删除缓存后，才把旧数字重新写回。过期时间只能限制这次写回后的存活时长，不能消除竞态。若热点键过期时大量请求同时回源，可在单个进程内合并相同键的在途查询。',
      },
    ],
    language: 'TypeScript',
    code: `async function getOpenCount(tenantId: string) {
  const key = 'tickets:open:v1:' + tenantId
  try {
    const cached = await redis.get(key)
    if (cached !== null) return Number(cached)
  } catch (error) {
    console.warn('缓存读取失败', error)
  }
  const count = await countOpenInDb(tenantId)
  await redis.set(key, String(count), { EX: 15 }).catch((error: unknown) => {
    console.warn('缓存写入失败', error)
  })
  return count
}`,
    explanation: '这里假设同一团队成员看到相同计数，redis 是已连接的 node-redis 客户端，数据库函数返回数字。用 null 区分未命中，字符串“0”也是有效结果。缓存读写失败时仍使用数据库结果，数据库查询失败则交给调用方处理。',
    task: '将缓存期限缩短为两秒，给模拟数据库函数加调用计数。在关闭工单的事务提交后删除对应键，检查命中、失效和过期。',
    solution: '把键生成逻辑提成共用函数，提交成功后调用 redis.del 并记录删除失败。首次读取租户甲应查库一次，两秒内再次读取不增加次数。关闭一张工单并删除缓存后再读，次数应变为两次且结果少一；等待过期后再读应变为三次。租户乙首次读取应独立查库。',
    quiz: {
      question: '工单关闭后已经删过缓存，为什么侧栏仍可能短暂显示旧数字？',
      options: ['Redis 删除键后会自动恢复上一个版本', '缓存过期时间会延迟数据库事务提交', '较早启动的查询可能在删除后才写回旧值'],
      correct: 2,
      reason: '数据库查询和缓存写入不是同一个原子操作。先读旧值、后删缓存、再写回旧值的顺序完全可能发生。',
    },
    resource: {
      name: 'Redis：SET 命令与过期选项',
      url: 'https://redis.io/docs/latest/commands/set/',
    },
  },
  {
    id: 'db-6',
    title: '权限与多租户隔离',
    minutes: 22,
    intro: '同一位客服在两个团队任职，切换工作区后，怎样保证工单列表、详情和后台摘要都只处理当前团队的数据？',
    sections: [
      {
        title: '分开判断身份、范围和动作',
        body: '前端路由守卫能隐藏入口，却不能决定服务端允许哪些操作。先从已验证的会话识别当前成员，再核对成员与所选团队的关系，最后检查角色是否允许执行领取或归档。页面传来的团队编号只是选择意图，不能直接当成授权结果。',
      },
      {
        title: '给每次数据库操作明确的上下文',
        body: '工单列表和详情都应显式限定租户，还可以用数据库行级安全策略再加一层约束。把已确认的团队编号设置在当前事务内，策略据此判断哪些行可读、哪些新值可写。连接池会复用连接，所以事务结束后不能让团队上下文继续生效。',
      },
      {
        title: '隔离范围不止一张表',
        body: '工单表的策略不会自动传播给邮件表、缓存或队列。后台生成摘要时，也要从已保存的任务恢复租户上下文，按租户与邮件编号一起查询。验证策略时要使用普通应用角色，表所有者通常不受策略约束，不能代表线上应用的实际行为。',
      },
    ],
    language: 'SQL',
    code: `ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;
CREATE POLICY tickets_by_tenant ON tickets
  USING (tenant_id = current_setting('app.tenant_id', true))
  WITH CHECK (tenant_id = current_setting('app.tenant_id', true));

BEGIN;
SELECT set_config('app.tenant_id', 'demo', true);
SELECT id, subject FROM tickets WHERE tenant_id = 'demo';
COMMIT;`,
    explanation: '前四行由迁移角色执行一次，假定 tenant_id 是非空且非空串的文本。USING 限制已有行，WITH CHECK 检查写入后的行。后半段由受策略约束的应用角色在同一连接执行，最后一个 true 使设置仅在事务内有效。实际请求用已授权的租户参数替换 demo。',
    task: '准备两个模拟团队，各放两张工单。用同一个普通应用连接连续开启两个事务，分别设置不同团队，检查可见行和写入限制。',
    solution: '使用具备所需表权限、非表所有者且不能绕过行级策略的应用角色。第一个事务设为 demo，直接统计工单表应为两行，提交后第二个事务设为另一个团队，应只见它的两行。尝试把可见工单的租户改为 demo，应被写入检查拒绝并回滚。新事务不设置租户时应查不到工单。',
    quiz: {
      question: '为什么要在事务中使用 set_config 的局部设置，并让所有语句复用同一连接？',
      options: ['让当前查询共享租户上下文，事务结束后不把它带给下一位使用者', '让同一租户的所有请求自动共享数据库事务', '让数据库自动判断成员是否拥有归档权限'],
      correct: 0,
      reason: '局部设置属于当前连接上的当前事务。它负责限定上下文的生命周期，成员关系和具体动作权限仍需单独判断。',
    },
    resource: {
      name: 'PostgreSQL：行级安全策略',
      url: 'https://www.postgresql.org/docs/current/ddl-rowsecurity.html',
    },
  },
]
