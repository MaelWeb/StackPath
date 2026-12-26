import { findLesson, stages } from './content/course.ts'

export const experience = ['主要做前端', '写过后端接口', '独立交付过全栈项目']
export const roles = ['AI 全栈工程师', 'AI 产品前端工程师', 'AI Agent 应用工程师']

export const scenarios = [
  {
    area: '前端工程',
    lesson: 'llm-5',
    lab: '流式草稿与取消',
    question: '从工单 A 切到 B 后，A 的草稿才返回。如何避免覆盖 B 的编辑？',
    options: ['切换时清空输入框', '写入前核对工单、请求和编辑版本', '把切换按钮防抖 300 毫秒'],
    correct: 1,
    reason: '迟到的响应仍可能到达。更新界面前要确认请求仍有效，且用户没有修改草稿。',
  },
  {
    area: '后端开发',
    lesson: 'node-1',
    lab: '事件循环',
    question: '批量解析邮件时，连健康检查都超时了。如何让其他请求有机会执行？',
    options: [
      '把同步解析函数声明为 async',
      '延长健康检查的超时时间',
      '分批解析，每批后让出事件循环',
    ],
    correct: 2,
    reason: '同步计算会占用主线程。分批让出执行机会，其他请求才能及时得到处理。',
  },
  {
    area: '数据库',
    lesson: 'db-4',
    lab: '重复投递',
    question: '邮件已入库，但响应丢失。多个客户端同时重试，怎样避免重复建单？',
    options: [
      '用组织和邮件编号做唯一约束，冲突时返回原工单',
      '每次重试都生成新编号',
      '每个客户端在提交前先查询一次',
    ],
    correct: 0,
    reason: '并发查询可能同时查到空记录。让数据库约束同一组织内的邮件编号，重试时复用结果。',
  },
  {
    area: '大模型应用',
    lesson: 'llm-4',
    question: '模型返回的 JSON 可以解析，但订单号是数组。进入业务逻辑前该怎么做？',
    options: [
      '声明 TypeScript 类型',
      '按约定校验字段和类型，失败时请求补充',
      '把数组转成字符串继续处理',
    ],
    correct: 1,
    reason: '能解析 JSON 只说明语法有效。模型输出仍需在运行时验证业务字段。',
  },
  {
    area: 'RAG 检索',
    lesson: 'rag-6',
    question: '回复引用了已失效的售后条款，怎样定位问题出在哪一步？',
    options: [
      '先增加输出长度',
      '只看最终答案是否通顺',
      '对照购买日期，检查召回条款和最终引用的版本',
    ],
    correct: 2,
    reason: '分别核对检索结果与生成引用，才能区分没找到有效条款和找到了却用错。',
  },
  {
    area: 'Agent 工程',
    lesson: 'agent-4',
    lab: '转派与重试',
    question: '用户审批转派期间，工单负责人变了。工具执行前应做什么？',
    options: [
      '服务端复核权限和版本，冲突时重新确认',
      '沿用审批时的页面状态',
      '让模型自行决定是否覆盖',
    ],
    correct: 0,
    reason: '确认只适用于当时的操作和数据。写入时服务端还要检查权限及记录版本。',
  },
  {
    area: '生产实践',
    lesson: 'ship-1',
    lab: '回归评测',
    question: '新版提示词在调试样本上表现更好，怎样判断是否值得发布？',
    options: ['继续用调试样本打分', '在独立样本上比较新旧结果、错误承诺和成本', '只比较平均延迟'],
    correct: 1,
    reason: '独立样本有助于发现回归。还要同时关注高风险错误和资源开销。',
  },
]

export interface Assessment {
  experience: number
  role: number
  answers: number[]
  start?: string
}

export function validAssessment(value: unknown): value is Assessment {
  const a = value as Assessment
  return (
    !!a &&
    Number.isInteger(a.experience) &&
    !!experience[a.experience] &&
    Number.isInteger(a.role) &&
    !!roles[a.role] &&
    Array.isArray(a.answers) &&
    a.answers.length === scenarios.length &&
    a.answers.every((v, i) => v === -1 || (Number.isInteger(v) && !!scenarios[i].options[v])) &&
    (a.start === undefined || stages.some((s) => s.number === a.start))
  )
}

export function result(answer: number, correct: number) {
  if (answer === -1) return '待验证'
  return answer === correct ? '答对' : '需练习'
}

export function taskFor(id: string) {
  const stage = stages.find((s) => s.lessons.some((l) => l.id === id))!
  const step = stage.stepLessons.findIndex((ids) => ids.includes(id))
  return {
    stage,
    step,
    id: `${stage.number}-${step}`,
    href: `#/project/${stage.number}/${step + 1}`,
  }
}

interface Progress {
  completed: string[]
  tasks: string[]
  assessment?: Assessment
}

export function today({ completed, tasks, assessment: a }: Progress, currentId: string) {
  function target(id: string, reason: string) {
    const task = taskFor(id)
    if (completed.includes(id) && tasks.includes(task.id)) return
    const lesson = findLesson(id)!
    const lab = scenarios.find((s) => s.lesson === id)?.lab
    return { ...task, lesson, reason, lab, practice: completed.includes(id) }
  }

  function stageTarget(number: string, reason: string) {
    const stage = stages.find((s) => s.number === number)!
    for (const lesson of stage.lessons) {
      const next = target(lesson.id, reason)
      if (next) return next
    }
  }

  if (a) {
    if (a.start) {
      const manual = stageTarget(a.start, '优先学习你指定的阶段。')
      if (manual) return manual
    }

    // 优先补错题，再验证不确定的领域。同等情况下按经验和目标岗位排序。
    const priorities = [
      ...['node-1', 'db-4'].slice(a.experience),
      ['db-4', 'llm-5', 'agent-4'][a.role],
      ...scenarios.map((s) => s.lesson),
    ]
    const order = [...new Set(priorities)]
    for (const status of ['需练习', '待验证']) {
      for (const id of order) {
        const i = scenarios.findIndex((s) => s.lesson === id)
        const s = scenarios[i]
        if (result(a.answers[i], s.correct) !== status) continue
        const next = target(id, `${s.area}${status}。${s.reason}`)
        if (next) return next
      }
    }
    const preferred = stageTarget(
      ['02', '03', '05'][a.role],
      `按「${roles[a.role]}」目标安排实战。`,
    )
    if (preferred) return preferred
  }

  const current = target(currentId, '接着上次的学习进度，完成一节课和对应的实战。')
  if (current) return current
  for (const stage of stages) {
    const next = stageTarget(stage.number, '继续完成剩余课程和实战。')
    if (next) return next
  }
}
