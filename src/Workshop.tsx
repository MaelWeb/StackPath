import { useRef, useState, type ChangeEvent } from 'react'
import { ArrowRight, Download, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { checks, validReceipt } from './workshop'
import { useStudy } from './study'

export function Workshop() {
  const { data, setData } = useStudy()
  const input = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  async function load(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setLoading(true)
    try {
      if (file.size > 4096) throw new Error()
      const receipt: unknown = JSON.parse(await file.text())
      if (!validReceipt(receipt)) throw new Error()
      setData((prev) => ({ ...prev, receipt }))
      setMessage('已更新本地验收结果，手动进度保持不变。')
    } catch {
      setMessage('无法读取。请选择 node check.mjs 生成的 result.json，原记录未变。')
    } finally {
      setLoading(false)
    }
  }
  return (
    <section className="panel scenario kit">
      <span className="eyebrow">阶段 01 · 本地工程</span>
      <h3>运行你的第一批邮件</h3>
      <p>
        解压后用 Node.js 24.2+ 运行 <code>node server.mjs</code>
        ，打开终端显示的本地地址。试试同时导入两批邮件，只取消其中一批。
      </p>
      <p>
        另开终端运行 <code>node check.mjs</code>。初始三项都应失败。按 README 修改
        starter.mjs，重新运行后导入 result.json。
      </p>
      <div className="plan-links">
        <a className="plan-link" download href="./mail-workshop.zip">
          <Download size={16} />
          下载实战工程 ZIP
        </a>
        <Button
          variant="outline"
          size="sm"
          onClick={() => input.current?.click()}
          disabled={loading}
        >
          <Upload />
          导入验收结果
        </Button>
        <input ref={input} type="file" accept=".json" hidden onChange={load} />
      </div>
      <p role="status">{message}</p>
      {data.receipt && (
        <div className="plan-links">
          {data.receipt.passed.map((pass, i) => (
            <a className="plan-link" key={checks[i]} href={`#/project/01/${i + 1}`}>
              {checks[i]} · {pass ? '通过' : '未通过'} <ArrowRight size={14} />
            </a>
          ))}
        </div>
      )}
      <small>
        本地自测仅检查处理逻辑，界面、接口与退出日志需自行验证。导入不会自动勾选实战任务。
      </small>
      <a className="deep-link" href="#/labs/review">
        配套练习 · 用 AI 评审并发建单代码 <ArrowRight size={15} />
      </a>
    </section>
  )
}
