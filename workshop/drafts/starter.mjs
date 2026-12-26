export function propose({ subject, order }) {
  // TODO 1 缺少有效订单号时应追问，保留结构化输出。
  return { intent: subject, order: order ?? 'O-000', missing: [], draft: '已收到您的来信。' }
}

export function reduce(state, event) {
  // TODO 2 补齐终态和明确采用。生成的候选与人工正文分开保存。
  // TODO 3 检查工单、请求和当前状态，阻止迟到消息。
  switch (event.type) {
    case 'start':
      return { ...state, status: '生成中', request: event.request, preview: '' }
    case 'chunk':
      return { ...state, text: state.text + event.text }
    case 'finish':
      return { ...state, status: '已完成' }
    case 'edit':
      return { ...state, text: event.text }
    default:
      return state
  }
}
