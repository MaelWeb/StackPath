import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown, Clapperboard, CloudOff, ExternalLink, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Video } from './content/types'

/**
 * 跨域 iframe 加载失败时浏览器通常仍会触发 load（加载的是错误页），onerror 也不可靠，
 * 因此用两路信号判定不可用：超时未 load 覆盖连接被挂起，缩略图探测的 onerror 覆盖 DNS 污染或连接重置。
 */
const LOAD_TIMEOUT_MS = 10_000

type EmbedPhase = 'idle' | 'loading' | 'ready' | 'failed'

/** 小数秒按四舍五入处理。 */
function formatDuration(totalSeconds: number) {
  const rounded = Math.max(0, Math.round(totalSeconds))
  const minutes = Math.floor(rounded / 60)
  const seconds = String(rounded % 60).padStart(2, '0')
  return minutes ? `${minutes} 分 ${seconds} 秒` : `${rounded} 秒`
}

function VideoFallback({ video, onRetry }: { video: Video; onRetry: () => void }) {
  return (
    <div className="video-fallback" role="status">
      <CloudOff size={22} aria-hidden="true" />
      <div>
        <strong>视频暂时无法加载</strong>
        <p>当前网络可能无法访问 YouTube，可以稍后重试，或直接前往 YouTube 观看。</p>
        <div className="video-fallback-actions">
          <a
            className="deep-link"
            href={`https://www.youtube.com/watch?v=${encodeURIComponent(video.youtubeId)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            在 YouTube 打开：{video.title} <ExternalLink size={15} aria-hidden="true" />
          </a>
          <Button variant="outline" size="sm" onClick={onRetry}>
            <RotateCcw />
            重试
          </Button>
        </div>
      </div>
    </div>
  )
}

/**
 * @description 课节讲解视频。使用 youtube-nocookie 域名，播放前不写入 YouTube Cookie；
 * 播放器进入视口附近才挂载，并在 YouTube 不可访问时降级为外链提示，不阻塞课程正文。
 * 切换视频时应以 youtubeId 作为 key 重新挂载，以重置加载状态。
 * @param video - 课节的视频配置。
 */
export function LessonVideo({ video }: { video: Video }) {
  const captionId = useId()
  const frameRef = useRef<HTMLDivElement>(null)
  const [phase, setPhase] = useState<EmbedPhase>('idle')
  const { youtubeId, title, durationSeconds, transcript } = video
  const isActive = phase === 'loading' || phase === 'ready'

  useEffect(() => {
    const frame = frameRef.current
    if (phase !== 'idle' || !frame) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        observer.disconnect()
        setPhase('loading')
      },
      { rootMargin: '200px' },
    )
    observer.observe(frame)
    return () => observer.disconnect()
  }, [phase])

  useEffect(() => {
    if (!isActive) return
    const timer = setTimeout(() => {
      setPhase((current) => (current === 'loading' ? 'failed' : current))
    }, LOAD_TIMEOUT_MS)
    const probe = new Image()
    // 即使 iframe 已触发 load，探测失败也说明那只是浏览器的错误页
    probe.onerror = () => setPhase('failed')
    probe.src = `https://i.ytimg.com/vi/${encodeURIComponent(youtubeId)}/default.jpg`
    return () => {
      clearTimeout(timer)
      probe.onerror = null
      probe.src = ''
    }
  }, [isActive, youtubeId])

  return (
    <figure className="lesson-video" aria-labelledby={captionId}>
      {phase === 'failed' ? (
        <VideoFallback video={video} onRetry={() => setPhase('loading')} />
      ) : (
        <div className="video-frame" ref={frameRef}>
          {isActive && (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtubeId)}?cc_load_policy=1&cc_lang_pref=zh-Hans&hl=zh-CN&rel=0`}
              title={title}
              loading="lazy"
              allow="encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              // YouTube 嵌入依赖 Referer 识别来源站点，缺失时播放器会报错拒绝播放
              referrerPolicy="strict-origin-when-cross-origin"
              onLoad={() => setPhase((current) => (current === 'loading' ? 'ready' : current))}
            />
          )}
        </div>
      )}
      <figcaption id={captionId}>
        <Clapperboard size={15} aria-hidden="true" />
        视频讲解：{title}
        {durationSeconds !== undefined && ` · ${formatDuration(durationSeconds)}`}
      </figcaption>
      {transcript && (
        <details>
          <summary>
            查看文字稿
            <ChevronDown size={18} />
          </summary>
          <p className="transcript">{transcript}</p>
        </details>
      )}
    </figure>
  )
}
