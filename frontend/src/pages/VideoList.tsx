import { useState, useEffect } from 'react'
import { Filter, RefreshCw, Play } from 'lucide-react'
import { videosApi } from '@/services/api'
import { useStore } from '@/store/useStore'
import VideoCard from '@/components/VideoCard'
import { cn } from '@/lib/utils'
import type { Video } from '@/types'

const videoTypes = [
  { value: '', label: 'Tất cả loại video' },
  { value: 'avatar', label: 'Avatar Talking Head' },
  { value: 'slideshow', label: 'Product Slideshow' },
  { value: 'text-to-video', label: 'Text to Video' },
]

const statuses = [
  { value: '', label: 'Tất cả trạng thái' },
  { value: 'pending', label: 'Chờ xử lý' },
  { value: 'processing', label: 'Đang xử lý' },
  { value: 'completed', label: 'Hoàn thành' },
  { value: 'failed', label: 'Thất bại' },
]

export default function VideoList() {
  const { showNotification } = useStore()

  const [videos, setVideos] = useState<Video[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [stats, setStats] = useState<{
    total: number
    byStatus: Record<string, number>
    byType: Record<string, number>
  } | null>(null)

  const [filters, setFilters] = useState({
    status: '',
    videoType: '',
  })

  // Fetch videos on mount and when filters change
  useEffect(() => {
    fetchVideos()
    fetchStats()
  }, [filters])

  // Auto-refresh for processing videos
  useEffect(() => {
    const hasProcessingVideos = videos.some((v) => v.status === 'processing')
    if (!hasProcessingVideos) return

    const interval = setInterval(() => {
      fetchVideos()
    }, 5000) // Refresh every 5 seconds

    return () => clearInterval(interval)
  }, [videos])

  const fetchVideos = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await videosApi.list()
      setVideos(response.data.data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch videos')
    } finally {
      setIsLoading(false)
    }
  }

  const fetchStats = async () => {
    try {
      const response = await videosApi.getStats()
      setStats(response.data)
    } catch (err) {
      console.error('Failed to fetch stats', err)
    }
  }

  const handleDeleteVideo = async (id: string) => {
    if (!confirm('Bạn có chắc muốn xóa video này?')) {
      return
    }

    try {
      await videosApi.delete(id)
      setVideos(videos.filter((v) => v.id !== id))
      showNotification('Đã xóa video', 'success')
      fetchStats()
    } catch (err) {
      showNotification('Không thể xóa video', 'error')
    }
  }

  const handleRegenerate = () => {
    showNotification('Tính năng tạo lại video sẽ có trong phiên bản sau', 'info')
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Videos</h1>
          <p className="text-sm text-muted-foreground">
            {stats?.total || 0} videos
          </p>
        </div>
        <button
          onClick={fetchVideos}
          className="flex items-center gap-2 px-4 py-2 rounded-lg border border-input hover:bg-secondary transition-colors"
        >
          <RefreshCw className={cn('w-5 h-5', isLoading && 'animate-spin')} />
          Làm mới
        </button>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          {Object.entries(stats.byStatus).map(([status, count]) => (
            <div
              key={status}
              className="p-3 rounded-lg border border-border bg-card"
            >
              <p className="text-2xl font-bold">{count}</p>
              <p className="text-xs text-muted-foreground capitalize">{status}</p>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="flex items-center gap-3 mb-6">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-input">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <select
            value={filters.videoType}
            onChange={(e) => setFilters({ ...filters, videoType: e.target.value })}
            className="bg-transparent border-none text-sm focus:outline-none"
          >
            {videoTypes.map((vt) => (
              <option key={vt.value} value={vt.value}>
                {vt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-input">
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="bg-transparent border-none text-sm focus:outline-none"
          >
            {statuses.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 mb-6 rounded-lg bg-destructive/10 text-destructive">
          {error}
        </div>
      )}

      {/* Loading state */}
      {isLoading && videos.length === 0 ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : videos.length === 0 ? (
        /* Empty state */
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
            <Play className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold mb-2">Chưa có video nào</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Tạo kịch bản và video đầu tiên để bắt đầu
          </p>
          <a
            href="/scripts/generate"
            className="px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Tạo Kịch Bản
          </a>
        </div>
      ) : (
        /* Videos grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {videos.map((video) => (
            <VideoCard
              key={video.id}
              video={video}
              onRegenerate={handleRegenerate}
              onDelete={() => handleDeleteVideo(video.id)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
