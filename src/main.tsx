import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Header } from './Header'
import { Home } from './Home'
import { Reader } from './Reader'
import { Notes, Project, Review } from './Workspace'
import { StudyContext, useProgress } from './study'
import { findLesson } from './content/course'
import './index.css'
import './site.css'

export function App() {
  const [hash, setHash] = useState(location.hash)
  const state = useProgress()
  const [, page = '', id = ''] = hash.split('/')
  const lesson = page === 'lesson' ? findLesson(id) : undefined
  useEffect(() => {
    document.title = `${lesson?.title ?? 'AI 全栈工程师成长路线'} · 栈途 StackPath`
  }, [lesson])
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
        ) : page === 'notes' ? (
          <Notes saved={id === 'saved'} />
        ) : page === 'review' ? (
          <Review />
        ) : page === 'project' ? (
          <Project key={id} stageId={id} />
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
