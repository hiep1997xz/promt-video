import { Play, Clock, XCircle, RefreshCw, ExternalLink } from 'lucide-react'
import { cn, formatDateTime } from '@/lib/utils'
import type { Video } from '@/types'

interface VideoCardProps {
  video: Video
  onRegenerate?: () => void
  onDelete?: () => void
}

const statusColors = {
  pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  processing: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  completed: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  failed: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
}

export default function VideoCard({ video, onRegenerate, onDelete }: VideoCardProps) {
  const isCompleted = video.status === 'completed'
  const isProcessing = video.status === 'processing'

  return (
    <div className="p-4 rounded-lg border border-border bg-card hover:shadow-md transition-shadow">
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className={cn('p-2 rounded-lg', isCompleted ? 'bg-green-100' : 'bg-muted')}>
            <Play className={cn('w-4 h-4', isCompleted ? 'text-green-600' : 'text-muted-foreground')} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-sm">Video {video.videoType}</h3>
              <span
                className={cn(
                  'px-2 py-0.5 rounded-full text-xs font-medium capitalize',
                  statusColors[video.status as keyof typeof statusColors]
                )}
              >
                {video.status}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {formatDateTime(video.createdAt)}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1">
          {onRegenerate && (video.status === 'failed' || video.status === 'completed') && (
            <button
              onClick={onRegenerate}
              className="p-1.5 rounded-md hover:bg-secondary transition-colors"
              title="Regenerate video"
            >
              <RefreshCw className="w-4 h-4 text-muted-foreground" />
            </button>
          )}
          {onDelete && video.status !== 'processing' && (
            <button
              onClick={onDelete}
              className="p-1.5 rounded-md hover:bg-destructive/10 transition-colors"
              title="Delete video"
            >
              <XCircle className="w-4 h-4 text-destructive" />
            </button>
          )}
        </div>
      </div>

      {/* Video preview/thumbnail */}
      <div className="aspect-video bg-muted rounded-md overflow-hidden mb-3 relative">
        {isCompleted && video.videoUrl ? (
          <video
            src={video.videoUrl}
            className="w-full h-full object-cover"
            controls
            preload="metadata"
          />
        ) : isProcessing ? (
          <div className="w-full h-full flex flex-col items-center justify-center">
            <RefreshCw className="w-8 h-8 text-primary animate-spin mb-2" />
            <p className="text-sm text-muted-foreground">Đang tạo video...</p>
          </div>
        ) : video.status === 'failed' ? (
          <div className="w-full h-full flex flex-col items-center justify-center">
            <XCircle className="w-8 h-8 text-destructive mb-2" />
            <p className="text-sm text-destructive">Tạo video thất bại</p>
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center">
            <Clock className="w-8 h-8 text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">Chờ xử lý...</p>
          </div>
        )}
      </div>

      {/* Meta info */}
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          {video.duration && (
            <span>{video.duration}s</span>
          )}
          {video.heygenJobId && (
            <span className="font-mono">{video.heygenJobId.slice(0, 8)}</span>
          )}
        </div>

        {isCompleted && video.videoUrl && (
          <a
            href={video.videoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-primary hover:underline"
          >
            <ExternalLink className="w-3 h-3" />
            Mở
          </a>
        )}
      </div>
    </div>
  )
}
