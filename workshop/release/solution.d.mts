interface Metrics {
  total: number
  correct: number
  unsafe: number
  cost: number
  p95: number
}
export function route(
  metrics: Metrics,
  healthy: boolean,
  bucket: number,
  percent: number,
): 'manual' | 'rag'
