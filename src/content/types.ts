export interface Lesson {
  id: string
  title: string
  minutes: number
  intro: string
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
