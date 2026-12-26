import { lazy, Suspense, StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Header } from './Header'
import { AssessmentPage } from './Assessment'
import { Home } from './Home'
import { Reader } from './Reader'
import { Notes, Project, Review } from './Workspace'
import { StudyContext, useProgress } from './study'
import { findLesson } from './content/course'
import './index.css'
import './site.css'

const LabPage = lazy(() => import('./LabPage').then(({ LabPage }) => ({ default: LabPage })))

export function App() {
  const [hash, setHash] = useState(location.hash)
  const state = useProgress()
  const [, page = '', id = '', step = ''] = hash.split('/')
  const lesson = page === 'lesson' ? findLesson(id) : undefined
  useEffect(() => {
    const title =
      page === 'labs'
        ? '交互实验室'
        : page === 'assessment'
          ? '能力诊断'
          : (lesson?.title ?? 'AI 全栈工程师成长路线')
    document.title = `${title} · 栈途 StackPath`
    if (page === 'project' && step === 'kit') {
      const kit = document.querySelector<HTMLElement>('main .kit')
      kit?.focus({ preventScroll: true })
      kit?.scrollIntoView({ block: 'start' })
    }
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
        {lesson ? (
          <Reader lesson={lesson} key={id} />
        ) : page === 'labs' ? (
          <Suspense fallback={<p role="status">正在加载实验室…</p>}>
            <LabPage id={id} />
          </Suspense>
        ) : page === 'assessment' ? (
          <AssessmentPage retake={id === 'new'} />
        ) : page === 'notes' ? (
          <Notes saved={id === 'saved'} />
        ) : page === 'review' ? (
          <Review />
        ) : page === 'project' ? (
          <Project key={hash} stageId={id} step={Number(step)} />
        ) : (
          <Home />
        )}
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
