import { validReceipt, type Receipt } from './workshop.ts'
import { today, validAssessment, type Assessment } from './route.ts'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type SetStateAction,
} from 'react'
import { findLesson, lessons, projectIds } from './content/course.ts'

export function dayKey(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-')
}

const storageKey = 'stackpath:progress:v1'
interface Progress {
  experiments?: Record<string, string>
  receipt?: Receipt
  ticketReceipt?: Receipt
  assessment?: Assessment
  completed: string[]
  saved: string[]
  mistakes: string[]
  tasks: string[]
  days: string[]
  notes: Record<string, string>
  last: string
  dark: boolean
  large: boolean
}
const initial: Progress = {
  completed: [],
  saved: [],
  mistakes: [],
  tasks: [],
  days: [],
  notes: {},
  last: '',
  dark: false,
  large: false,
}

function validList(data: unknown, allowed: (value: string) => boolean): data is string[] {
  return (
    Array.isArray(data) &&
    new Set(data).size === data.length &&
    data.every((value) => typeof value === 'string' && allowed(value))
  )
}

export function parseBackup(text: string): Progress {
  const data: unknown = JSON.parse(text)
  const obj = data as Partial<Progress>
  const hasLesson = (id: string) => Boolean(findLesson(id))
  if (
    !obj ||
    (obj.experiments !== undefined &&
      (!obj.experiments ||
        typeof obj.experiments !== 'object' ||
        Array.isArray(obj.experiments) ||
        !Object.entries(obj.experiments).every(
          ([key, value]) =>
            /^(review|[a-z]+-[0-9]+)-(prediction|reflection)$/.test(key) &&
            typeof value === 'string',
        ))) ||
    (obj.ticketReceipt !== undefined && !validReceipt(obj.ticketReceipt, '02')) ||
    (obj.receipt !== undefined && !validReceipt(obj.receipt)) ||
    (obj.assessment !== undefined && !validAssessment(obj.assessment)) ||
    typeof obj.dark !== 'boolean' ||
    typeof obj.large !== 'boolean' ||
    typeof obj.last !== 'string' ||
    (obj.last !== '' && !hasLesson(obj.last)) ||
    !validList(obj.days, (d) => /^\d{4}-\d{1,2}-\d{1,2}$/.test(d)) ||
    !validList(obj.tasks, (id) => projectIds.includes(id)) ||
    !validList(obj.completed, hasLesson) ||
    !validList(obj.mistakes, hasLesson) ||
    !validList(obj.saved, hasLesson) ||
    !obj.notes ||
    typeof obj.notes !== 'object' ||
    Array.isArray(obj.notes) ||
    !Object.entries(obj.notes).every(([id, note]) => hasLesson(id) && typeof note === 'string')
  ) {
    throw new Error('备份格式不正确')
  }
  return {
    ...(obj.ticketReceipt ? { ticketReceipt: obj.ticketReceipt } : {}),
    ...(obj.receipt ? { receipt: obj.receipt } : {}),
    ...(obj.experiments ? { experiments: obj.experiments } : {}),
    assessment: obj.assessment,
    dark: obj.dark,
    large: obj.large,
    last: obj.last,
    days: obj.days,
    tasks: obj.tasks,
    completed: obj.completed,
    mistakes: obj.mistakes,
    saved: obj.saved,
    notes: obj.notes,
  }
}

function loadProgress() {
  try {
    const raw = localStorage.getItem(storageKey)
    return { data: raw ? parseBackup(raw) : initial, failed: false }
  } catch {
    return { data: initial, failed: true }
  }
}

export function toggleItem(list: string[], id: string) {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id]
}

export function useProgress() {
  const [{ data, failed }, update] = useState(loadProgress)
  const latest = useRef(data)
  const setData = useCallback((action: SetStateAction<Progress>) => {
    const next = typeof action === 'function' ? action(latest.current) : action
    latest.current = next
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
      update({ data: next, failed: false })
    } catch {
      update({ data: next, failed: true })
    }
  }, [])
  useEffect(() => {
    document.documentElement.classList.toggle('dark', data.dark)
  }, [data.dark])
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key !== storageKey) return
      const loaded = loadProgress()
      latest.current = loaded.data
      update(loaded)
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  const unfinished = lessons.filter((lesson) => !data.completed.includes(lesson.id))
  const current = unfinished.find((l) => l.id === data.last) ?? unfinished[0] ?? lessons[0]
  return { data, setData, failed, current, next: today(data, current.id) }
}

export const StudyContext = createContext<ReturnType<typeof useProgress> | null>(null)
export function useStudy() {
  const ctx = useContext(StudyContext)
  if (!ctx) throw new Error('缺少学习进度上下文')
  return ctx
}
