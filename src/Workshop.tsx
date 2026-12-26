import { useRef, useState, type ChangeEvent } from 'react'
import { ArrowRight, Download, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { kits, kitStages, validReceipt, type KitStage } from './workshop'
import { useStudy } from './study'

export function Workshop({ stage }: { stage: KitStage }) {
  const kit = kits[stage]
  const { data, setData } = useStudy()
  const report = data[kit.field]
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
      if (!validReceipt(receipt, stage)) throw new Error()
      setData((prev) => ({ ...prev, [kit.field]: receipt }))
      setMessage('已更新本地验收结果，手动进度保持不变。')
    } catch {
      setMessage(`无法读取。请选择阶段 ${stage} 生成的 ${kit.result}，原记录未变。`)
    } finally {
      setLoading(false)
    }
  }
  return (
    <section className="panel scenario kit" tabIndex={-1}>
      <div className="kit-header">
        <span className="eyebrow">本地实战工程</span>
        <div className="kit-picker">
          {kitStages.map((key) => (
            <a
              key={key}
              href={`#/project/${key}/kit`}
              aria-current={key === stage ? 'page' : undefined}
            >
              {key} · {kits[key].title}
            </a>
          ))}
        </div>
      </div>
      {'demo' in kit ? (
        <>
          <h3>{kit.heading}</h3>
          <p>{kit.description}</p>
          <p>
            解压后在根目录用 Node.js 24.2+ 运行，无需安装依赖。先运行初始版本，再按 README 修改{' '}
            <code>{kit.source}</code>。
          </p>
          <ol className="kit-commands">
            <li>
              <code>{kit.demo}</code>运行演示
            </li>
            <li>
              <code>{kit.check}</code>生成 {kit.result}
            </li>
          </ol>
          <p>
            初始三项都应失败。命令末尾加 <code>--reference</code> 可对照参考实现。
          </p>
        </>
      ) : stage === '01' ? (
        <>
          <h3>运行你的第一批邮件</h3>
          <p>
            解压后用 Node.js 24.2+ 运行 <code>node server.mjs</code>
            ，打开终端显示的本地地址。试试同时导入两批邮件，只取消其中一批。
          </p>
          <p>
            另开终端运行 <code>node check.mjs</code>。初始三项都应失败。按 README 修改
            starter.mjs，重新运行后导入 result.json。
          </p>
        </>
      ) : (
        <>
          <h3>重试两次，应该有几张工单？</h3>
          <p>
            把上一阶段的 6 封来信写入 PostgreSQL
            17。重启后重投同一封邮件，让两位同事同时认领，检查是否只有一人成功。
          </p>
          <p>
            解压整个工程，在 <code>tickets</code> 目录用 Node.js 24.2+
            依次运行以下命令。首次安装需联网，练习会自动启动临时数据库。
          </p>
          <ol className="kit-commands">
            <li>
              <code>npm ci</code>安装练习依赖
            </li>
            <li>
              <code>npm start</code>观察并发建单与认领
            </li>
            <li>
              <code>npm test</code>生成 tickets-result.json
            </li>
          </ol>
          <p>
            初始三项都应失败。按 README 修改 starter.mjs，再运行测试。用{' '}
            <code>npm run reference</code> 对照参考实现。
          </p>
        </>
      )}
      <div className="plan-links">
        <a className="plan-link" download href={`./${kit.file}`}>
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
      {report && (
        <div className="plan-links">
          {report.passed.map((pass, i) => (
            <a className="plan-link" key={kit.checks[i]} href={`#/project/${stage}/${i + 1}`}>
              {kit.checks[i]} · {pass ? '通过' : '未通过'} <ArrowRight size={14} />
            </a>
          ))}
        </div>
      )}
      <small>
        {stage === '01'
          ? '本地自测仅检查处理逻辑，界面、接口与退出日志需自行验证。'
          : '报告只含版本与三项自测结果。'}
        导入不会自动勾选实战任务。
      </small>
      {'demo' in kit ? (
        <a className="deep-link" href={`#/labs/${kit.lab}`}>
          配套实验 · {kit.experiment}
          <ArrowRight size={15} />
        </a>
      ) : stage === '02' ? (
        <a className="deep-link" href="#/labs/db-3">
          配套实验 · 并发认领与回滚 <ArrowRight size={15} />
        </a>
      ) : (
        <a className="deep-link" href="#/labs/review">
          配套练习 · 用 AI 评审并发建单代码 <ArrowRight size={15} />
        </a>
      )}
    </section>
  )
}
