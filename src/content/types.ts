/**
 * @description 课节视频的字幕轨道，对应一个 WebVTT 文件。
 * 字幕文件与站点不同源时，浏览器要求其返回 CORS 头且 video 设置 crossorigin，
 * 否则字幕会被静默丢弃，因此优先把 .vtt 与站点同源部署。
 */
export interface VideoCaption {
  /** BCP 47 语言标签，如 `zh-CN`。 */
  lang: string
  /** 在播放器字幕菜单中显示的名称。 */
  label: string
  src: string
}

/**
 * @description 课节的可选讲解视频。地址与托管服务无关，只要求是 https 链接。
 */
export interface Video {
  src: string
  poster?: string
  durationSeconds?: number
  /** 无障碍要求：设置视频时至少提供一条字幕。 */
  captions: VideoCaption[]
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
