import { lazy, Suspense, StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Header } from './Header'
import { AssessmentPage } from './Assessment'
import { Home } from './Home'
import { Reader } from './Reader'
import { StudyContext, useProgress } from './study'
import { findLesson } from './content/course'
import './index.css'
import './site.css'

const Knowledge = lazy(() => import('./Knowledge'))
const Career = lazy(() => import('./Career').then(({ Career }) => ({ default: Career })))
const Notes = lazy(() => import('./Workspace').then(({ Notes }) => ({ default: Notes })))
const Project = lazy(() => import('./Workspace').then(({ Project }) => ({ default: Project })))
const Review = lazy(() => import('./Workspace').then(({ Review }) => ({ default: Review })))
const LabPage = lazy(() => import('./LabPage').then(({ LabPage }) => ({ default: LabPage })))

export function App() {
  const [hash, setHash] = useState(location.hash)
  const state = useProgress()
  const [, page = '', id = '', step = ''] = hash.split('/')
  const lesson = page === 'lesson' ? findLesson(id) : undefined
  useEffect(() => {
    const pages: Record<string, string> = {
      map: '前端知识图谱',
      career: '作品与求职',
      labs: '交互实验室',
      assessment: '能力诊断',
      project: '实战项目',
      notes: '我的笔记',
      review: '复习中心',
    }
    const title = lesson?.title ?? pages[page] ?? 'AI 全栈工程师成长路线'
    document.title = `${title} · 栈途 StackPath`
    if (lesson && step === 'lab') {
      const lab = document.querySelector<HTMLElement>('main .lab')
      lab?.focus({ preventScroll: true })
      lab?.scrollIntoView({ block: 'center' })
    }
  }, [lesson, page, step, id])
  useEffect(() => {
    function navigate() {
      setHash(location.hash)
      window.scrollTo(0, 0)
      document.querySelector('main')?.focus({ preventScroll: true })
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  return (
    <StudyContext.Provider value={state}>
      <Header page={page} />
      <main className="wrap" tabIndex={-1}>
        <Suspense fallback={<p role="status">正在加载…</p>}>
          {lesson ? (
            <Reader lesson={lesson} key={id} />
          ) : page === 'map' ? (
            <Knowledge id={id} />
          ) : page === 'career' ? (
            <Career tab={id} stageId={step} />
          ) : page === 'labs' ? (
            <LabPage id={id} />
          ) : page === 'assessment' ? (
            <AssessmentPage retake={id === 'new'} />
          ) : page === 'notes' ? (
            <Notes saved={id === 'saved'} />
          ) : page === 'review' ? (
            <Review />
          ) : page === 'project' ? (
            <Project key={hash} stageId={id} step={step} />
          ) : (
            <Home />
          )}
        </Suspense>
      </main>
    </StudyContext.Provider>
  )
}
const root = document.getElementById('root')
if (root)
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
