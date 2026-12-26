export function splitText(text: string, size: number, overlap: number) {
  if (!Number.isInteger(size) || !Number.isInteger(overlap) || size <= overlap || overlap < 0)
    throw new RangeError('切片参数无效')
  const chunks = []
  for (let start = 0; start < text.length; start += size - overlap) {
    chunks.push(text.slice(start, start + size))
    if (start + size >= text.length) break
  }
  return chunks
}

export function batchStats(concurrency: number) {
  // 同时到达的 24 个请求，4 条上游通道，单次耗时 200 ms。
  const width = Math.min(concurrency, 4)
  const finishes = Array.from({ length: 24 }, (_, i) => Math.ceil((i + 1) / width) * 200)
  const elapsed = finishes[23]
  return { elapsed, rate: 24000 / elapsed, mean: finishes.reduce((a, b) => a + b, 0) / 24 }
}

export function charge(
  input: number,
  output: number,
  count: number,
  inputPrice: number,
  outputPrice: number,
) {
  return ((input * inputPrice + output * outputPrice) * count) / 1_000_000
}
