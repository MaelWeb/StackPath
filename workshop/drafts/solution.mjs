// 模拟结构化输出。只使用来信已提供的订单号，不自行承诺退款。
export function propose({ subject, order }) {
  const intent = subject.includes('退') ? '退货咨询' : '订单咨询'
  if (typeof order !== 'string' || !/^O-\d+$/.test(order)) {
    return {
      intent,
      order: null,
      missing: ['订单号'],
      draft: '您好，请提供订单号，以便核对订单和适用条款。',
    }
  }
  return {
    intent,
    order,
    missing: [],
    draft: `您好，已收到订单 ${order} 的${intent}。我们将核对订单信息后回复您。`,
  }
}

// 每个工单单独保存状态。request 是单调递增的请求序号。
export function reduce(state, event) {
  if (event.ticket !== state.ticket) return state
  if (event.type === 'start') {
    if (event.request <= state.request) return state
    return { ...state, request: event.request, status: '生成中', preview: '' }
  }
  if (event.type === 'edit') return { ...state, status: '人工修改', text: event.text, preview: '' }
  if (event.type === 'accept' && state.status === '已完成') {
    return { ...state, text: state.preview, preview: '', status: '已采用' }
  }
  if (state.status !== '生成中' || event.request !== state.request) return state
  switch (event.type) {
    case 'chunk':
      return { ...state, preview: state.preview + event.text }
    case 'finish':
      return { ...state, status: '已完成' }
    case 'cancel':
      return { ...state, status: '已取消', preview: '' }
    case 'timeout':
      return { ...state, status: '已超时', preview: '' }
    case 'error':
      return { ...state, status: '模型不可用', preview: '' }
    default:
      return state
  }
}
