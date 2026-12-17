/**
 * @description 课节的可选讲解视频，以 YouTube 隐私增强模式嵌入；字幕由 YouTube 提供。
 */
export interface Video {
  /** YouTube 视频 ID：11 位 `[A-Za-z0-9_-]` 字符，即 `watch?v=` 后的部分。 */
  youtubeId: string
  /** 作为 iframe 的 title，供屏幕阅读器识别嵌入内容。 */
  title: string
  durationSeconds?: number
  transcript?: string
}

export interface Lesson {
  id: string
  title: string
  minutes: number
  intro: string
  video?: Video
  sections: { title: string; body: string }[]
  language: string
  code: string
  explanation: string
  task: string
  solution: string
  quiz: {
    question: string
    options: string[]
    correct: number
    reason: string
  }
  resource: { name: string; url: string }
}
