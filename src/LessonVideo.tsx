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
 * @description 课节讲解视频。使用 youtube-nocookie 域名，播放前不写入 YouTube Cookie；
 * loading="lazy" 让未滚动到视频的学习者不加载播放器。
 * @param video - 课节的视频配置。
 */
export function LessonVideo({ video }: { video: Video }) {
  const captionId = useId()
  const { youtubeId, title, durationSeconds, transcript } = video
  return (
    <figure className="lesson-video" aria-labelledby={captionId}>
      <div className="video-frame">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtubeId)}`}
          title={title}
          loading="lazy"
          allow="encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          // YouTube 嵌入依赖 Referer 识别来源站点，缺失时播放器会报错拒绝播放
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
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
