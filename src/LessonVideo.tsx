import { useId } from 'react'
import { ChevronDown, Clapperboard } from 'lucide-react'
import type { Video } from './content/types'

/** 小数秒按四舍五入处理。 */
function formatDuration(totalSeconds: number) {
  const rounded = Math.max(0, Math.round(totalSeconds))
  const minutes = Math.floor(rounded / 60)
  const seconds = String(rounded % 60).padStart(2, '0')
  return minutes ? `${minutes} 分 ${seconds} 秒` : `${rounded} 秒`
}

/**
 * @description 课节讲解视频。使用原生播放器以获得浏览器自带的键盘操作和字幕菜单；
 * preload="none" 保证未点击播放前不消耗视频流量。
 * @param video - 课节的视频配置。
 * @param title - 课节标题，用于生成播放器的无障碍名称。
 */
export function LessonVideo({ video, title }: { video: Video; title: string }) {
  const captionId = useId()
  const { src, poster, durationSeconds, captions, transcript } = video
  return (
    <figure className="lesson-video" aria-labelledby={captionId}>
      <video
        controls
        preload="none"
        playsInline
        poster={poster}
        src={src}
        aria-label={`${title} 讲解视频`}
      >
        {captions.map((caption, i) => (
          <track
            key={caption.src}
            kind="captions"
            src={caption.src}
            srcLang={caption.lang}
            label={caption.label}
            default={i === 0}
          />
        ))}
        当前浏览器无法播放视频，可<a href={src}>下载视频</a>观看。
      </video>
      <figcaption id={captionId}>
        <Clapperboard size={15} aria-hidden="true" />
        视频讲解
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
