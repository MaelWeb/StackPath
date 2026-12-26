import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import {
  ArrowUpRight,
  BookOpenCheck,
  Download,
  FolderKanban,
  FlaskConical,
  Map,
  Moon,
  NotebookPen,
  Search,
  Sun,
  Upload,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { lessons, stages } from './content/course'
import { parseBackup, useStudy } from './study'

const menu = [
  { path: '', title: '学习路线', icon: Map },
  { path: 'project', title: '实战项目', icon: FolderKanban },
  { path: 'labs', title: '实验室', icon: FlaskConical },
  { path: 'review', title: '复习中心', icon: BookOpenCheck },
  { path: 'notes', title: '我的笔记', icon: NotebookPen },
]

const searchIndex = lessons.map((l, i) => ({
  id: l.id,
  title: l.title,
  stage: stages[Math.floor(i / 6)],
  text: [
    l.title,
    stages[Math.floor(i / 6)].title,
    l.intro,
    ...l.sections.flatMap((s) => [s.title, s.body]),
    l.task,
    l.code,
  ]
    .join(' ')
    .toLowerCase(),
}))

function CourseSearch() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const trigger = useRef<HTMLButtonElement>(null)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        if (!open && !document.querySelector('[role=dialog]')) trigger.current?.click()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])
  const term = query.trim().toLowerCase()
  const results = searchIndex
    .filter((l) => l.text.includes(term))
    .sort(
      (a, b) =>
        Number(b.title.toLowerCase().includes(term)) - Number(a.title.toLowerCase().includes(term)),
    )
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setOpen(value)
        setQuery('')
      }}
    >
      <DialogTrigger ref={trigger} className="search-trigger" aria-label="搜索课程">
        <Search size={17} />
        <span>搜索课程...</span>
        <kbd>⌘ K</kbd>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg" initialFocus={input}>
        <DialogTitle>搜索课程</DialogTitle>
        <Input
          aria-label="课程关键词"
          placeholder="搜索课程、概念或代码，例如 Stream"
          ref={input}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing && results.length) {
              location.hash = `/lesson/${results[0].id}`
              setOpen(false)
              setQuery('')
            }
          }}
        />
        <DialogDescription>{term ? `找到 ${results.length} 节课` : '全部课程'}</DialogDescription>
        <div className="results">
          {results.map((l) => (
            <a
              href={`#/lesson/${l.id}`}
              key={l.id}
              onClick={() => {
                setOpen(false)
                setQuery('')
              }}
            >
              <small>{l.stage.number}</small>
              {l.title}
              <ArrowUpRight size={15} />
            </a>
          ))}
          {!results.length && <p>没有匹配的课程。试试「检索」「事件循环」或其他关键词。</p>}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function Settings() {
  const { data, setData } = useStudy()
  const input = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(false)
  async function loadFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.currentTarget.files?.[0]
    e.currentTarget.value = ''
    if (!file) return
    setLoading(true)
    try {
      const next = parseBackup(await file.text())
      if (
        window.confirm(
          `导入 ${next.completed.length} 节已完成课程和 ${Object.values(next.notes).filter(Boolean).length} 条笔记？当前学习数据将被覆盖。`,
        )
      ) {
        setData(next)
        setStatus('备份已导入。')
      } else setStatus('已取消导入。')
    } catch {
      setStatus('导入失败，请选择从栈途导出的 JSON 备份。')
    } finally {
      setLoading(false)
    }
  }
  function download() {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }))
    a.download = 'stackpath-progress.json'
    a.click()
    URL.revokeObjectURL(a.href)
  }
  return (
    <Dialog onOpenChange={() => setStatus('')}>
      <DialogTrigger aria-label="学习设置与备份" title="学习设置与备份" className="avatar">
        <img src="./hiker.svg" alt="" />
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>学习设置</DialogTitle>
        <DialogDescription>
          学习进度、笔记、实验和求职记录仅保存在当前浏览器。完整备份包含这些记录。请在清除缓存或换设备前导出备份。
        </DialogDescription>
        <div className="spread">
          <span>课程正文字号</span>
          <Button variant="outline" onClick={() => setData({ ...data, large: !data.large })}>
            {data.large ? '大号' : '标准'} · 切换
          </Button>
        </div>
        <div className="flex gap-3">
          <Button onClick={download}>
            <Download />
            导出备份
          </Button>
          <Button variant="outline" onClick={() => input.current?.click()} disabled={loading}>
            <Upload />
            {loading ? '读取中…' : '导入备份'}
          </Button>
          <input ref={input} type="file" accept=".json" hidden onChange={loadFile} />
        </div>
        {status && <p role="status">{status}</p>}
      </DialogContent>
    </Dialog>
  )
}

export function Header({ page }: { page: string }) {
  const { data, setData, failed } = useStudy()
  return (
    <>
      <header className="site-header">
        <div className="wrap">
          <a href="#/" className="logo">
            <img src="./mark.svg" alt="" />
            栈途<span>StackPath</span>
          </a>
          <nav aria-label="学习导航">
            {menu.map(({ title, path, icon: Icon }) => (
              <a
                key={path}
                href={`#/${path}`}
                aria-current={
                  (page === 'lesson' || page === 'assessment' || page === 'map' ? '' : page) ===
                  path
                    ? 'page'
                    : undefined
                }
              >
                <Icon />
                {title}
              </a>
            ))}
          </nav>
          <div className="utilities">
            <CourseSearch />
            <Button
              variant="ghost"
              size="icon"
              title={data.dark ? '切换浅色模式' : '切换深色模式'}
              aria-label={data.dark ? '切换浅色模式' : '切换深色模式'}
              onClick={() => setData({ ...data, dark: !data.dark })}
            >
              {data.dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
            </Button>
            <Settings />
          </div>
        </div>
      </header>
      {failed && (
        <p className="alert" role="alert">
          无法保存本地记录，请点击头像导出学习备份。
        </p>
      )}
    </>
  )
}
