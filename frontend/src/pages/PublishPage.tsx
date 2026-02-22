import { useState, useEffect } from 'react'
import {
  Share2,
  Calendar,
  Clock,
  CheckCircle,
  XCircle,
  Trash2,
  RefreshCw,
  Play,
  Video as VideoIcon,
  ExternalLink,
} from 'lucide-react'
import { useStore } from '@/store/useStore'
import { publishApi } from '@/services/api'
import { cn, formatDateTime } from '@/lib/utils'
import type { Video, PublishJob } from '@/types'

const platforms = [
  { value: 'tiktok', label: 'TikTok', color: 'bg-black text-white' },
  { value: 'facebook', label: 'Facebook Reels', color: 'bg-blue-600 text-white' },
  { value: 'shopee', label: 'Shopee Video', color: 'bg-orange-500 text-white' },
]

export default function PublishPage() {
  const { showNotification } = useStore()

  const [videos, setVideos] = useState<Video[]>([])
  const [publishJobs, setPublishJobs] = useState<PublishJob[]>([])
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null)
  const [selectedPlatform, setSelectedPlatform] = useState('tiktok')
  const [scheduledDate, setScheduledDate] = useState('')
  const [scheduledTime, setScheduledTime] = useState('')
  const [caption, setCaption] = useState('')
  const [hashtags, setHashtags] = useState('')
  const [isPublishing, setIsPublishing] = useState(false)

  const fetchVideos = async () => {
    try {
      const response = await fetch('/api/videos?status=completed')
      const data = await response.json()
      setVideos(data.data)
    } catch (error) {
      console.error('Failed to fetch videos', error)
    }
  }

  const fetchPublishJobs = async () => {
    try {
      const response = await publishApi.listJobs()
      setPublishJobs(response.data.data)
    } catch (error) {
      console.error('Failed to fetch publish jobs', error)
    }
  }

  useEffect(() => {
    fetchVideos()
    fetchPublishJobs()
  }, [])

  // Auto-refresh for active jobs
  useEffect(() => {
    const hasActiveJobs = publishJobs.some(
      (job) => job.status === 'pending' || job.status === 'publishing'
    )

    if (!hasActiveJobs) return

    const interval = setInterval(fetchPublishJobs, 5000)
    return () => clearInterval(interval)
  }, [publishJobs])

  const handlePublish = async (scheduled = false) => {
    if (!selectedVideo) {
      showNotification('Vui lòng chọn video', 'error')
      return
    }

    setIsPublishing(true)

    try {
      if (scheduled) {
        const scheduledAt = new Date(`${scheduledDate}T${scheduledTime}`)
        if (scheduledAt <= new Date()) {
          showNotification('Thời gian phải trong tương lai', 'error')
          setIsPublishing(false)
          return
        }

        await publishApi.schedulePublish({
          videoId: selectedVideo.id,
          platform: selectedPlatform as any,
          scheduledAt: scheduledAt.toISOString(),
          caption,
          hashtags: hashtags ? hashtags.split(',').map((h) => h.trim()) : undefined,
        })
        showNotification('Đã lên lịch đăng video', 'success')
      } else {
        await publishApi.publishNow({
          videoId: selectedVideo.id,
          platform: selectedPlatform as any,
          caption,
          hashtags: hashtags ? hashtags.split(',').map((h) => h.trim()) : undefined,
        })
        showNotification('Đang đăng video...', 'success')
      }

      fetchPublishJobs()
      resetForm()
    } catch (error) {
      showNotification(
        error instanceof Error ? error.message : 'Không thể đăng video',
        'error'
      )
    } finally {
      setIsPublishing(false)
    }
  }

  const handleCancelJob = async (jobId: string) => {
    try {
      await publishApi.cancelJob(jobId)
      showNotification('Đã hủy lịch đăng', 'success')
      fetchPublishJobs()
    } catch (error) {
      showNotification('Không thể hủy lịch đăng', 'error')
    }
  }

  const handleRetryJob = async (jobId: string) => {
    try {
      await publishApi.retryJob(jobId)
      showNotification('Đã thử lại', 'success')
      fetchPublishJobs()
    } catch (error) {
      showNotification('Không thể thử lại', 'error')
    }
  }

  const resetForm = () => {
    setSelectedVideo(null)
    setCaption('')
    setHashtags('')
    setScheduledDate('')
    setScheduledTime('')
  }

  const getJobIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-5 h-5 text-yellow-500" />
      case 'publishing':
        return <RefreshCw className="w-5 h-5 text-blue-500 animate-spin" />
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-500" />
      case 'failed':
        return <XCircle className="w-5 h-5 text-red-500" />
      default:
        return <Clock className="w-5 h-5 text-muted-foreground" />
    }
  }

  const availableVideos = videos.filter((v) => v.status === 'completed')

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold mb-2">Đăng Video</h1>
        <p className="text-muted-foreground">
          Đăng video lên các nền tảng mạng xã hội
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Video selection */}
          <div className="p-6 rounded-lg border border-border bg-card">
            <h2 className="text-lg font-semibold mb-4">1. Chọn Video</h2>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-64 overflow-y-auto">
              {availableVideos.map((video) => (
                <button
                  key={video.id}
                  onClick={() => setSelectedVideo(video)}
                  className={cn(
                    'p-3 rounded-lg border text-left transition-colors',
                    selectedVideo?.id === video.id
                      ? 'border-primary bg-primary/10'
                      : 'border-border hover:bg-secondary'
                  )}
                >
                  <div className="aspect-video bg-muted rounded mb-2 flex items-center justify-center">
                    {video.thumbnailUrl ? (
                      <img
                        src={video.thumbnailUrl}
                        alt=""
                        className="w-full h-full object-cover rounded"
                      />
                    ) : (
                      <VideoIcon className="w-8 h-8 text-muted-foreground" />
                    )}
                  </div>
                  <p className="text-xs font-medium truncate">
                    Video {video.id.slice(0, 8)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {video.videoType}
                  </p>
                </button>
              ))}
            </div>

            {availableVideos.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                Chưa có video nào hoàn thành
              </div>
            )}
          </div>

          {/* Platform & content */}
          <div className="p-6 rounded-lg border border-border bg-card">
            <h2 className="text-lg font-semibold mb-4">2. Nền Tảng & Nội Dung</h2>

            <div className="space-y-4">
              {/* Platform selection */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Nền tảng
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {platforms.map((platform) => (
                    <button
                      key={platform.value}
                      onClick={() => setSelectedPlatform(platform.value)}
                      className={cn(
                        'p-3 rounded-lg border text-center transition-colors',
                        selectedPlatform === platform.value
                          ? 'border-primary bg-primary/10'
                          : 'border-border hover:bg-secondary'
                      )}
                    >
                      {platform.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Caption */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Caption
                </label>
                <textarea
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Nhập caption cho video..."
                  rows={3}
                  className="w-full px-3 py-2 rounded-md border border-input bg-background"
                />
              </div>

              {/* Hashtags */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Hashtags (ngăn cách bằng dấu phẩy)
                </label>
                <input
                  type="text"
                  value={hashtags}
                  onChange={(e) => setHashtags(e.target.value)}
                  placeholder="vidieudai, affiliate, sale"
                  className="w-full px-3 py-2 rounded-md border border-input bg-background"
                />
              </div>

              {/* Schedule */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  <Calendar className="w-4 h-4 inline mr-1" />
                  Lên lịch (tùy chọn)
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="date"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="px-3 py-2 rounded-md border border-input bg-background"
                  />
                  <input
                    type="time"
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                    className="px-3 py-2 rounded-md border border-input bg-background"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Publish buttons */}
          <div className="flex gap-3">
            <button
              onClick={() => handlePublish(false)}
              disabled={!selectedVideo || isPublishing}
              className={cn(
                'flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors',
                !selectedVideo || isPublishing
                  ? 'bg-muted text-muted-foreground cursor-not-allowed'
                  : 'bg-primary text-primary-foreground hover:bg-primary/90'
              )}
            >
              {isPublishing ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  Đang xử lý...
                </>
              ) : (
                <>
                  <Play className="w-5 h-5" />
                  Đăng ngay
                </>
              )}
            </button>

            <button
              onClick={() => handlePublish(true)}
              disabled={
                !selectedVideo ||
                !scheduledDate ||
                !scheduledTime ||
                isPublishing
              }
              className={cn(
                'flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors',
                !selectedVideo || !scheduledDate || !scheduledTime || isPublishing
                  ? 'bg-muted text-muted-foreground cursor-not-allowed'
                  : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
              )}
            >
              <Calendar className="w-5 h-5" />
              Lên lịch
            </button>
          </div>
        </div>

        {/* Sidebar - Publish jobs */}
        <div className="space-y-6">
          <div className="p-6 rounded-lg border border-border bg-card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold">Lịch Đăng</h2>
              <Share2 className="w-5 h-5 text-muted-foreground" />
            </div>

            <div className="space-y-3">
              {publishJobs.slice(0, 10).map((job) => (
                <div
                  key={job.id}
                  className="p-3 rounded-md bg-secondary/50"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {getJobIcon(job.status)}
                      <span className="text-sm font-medium capitalize">
                        {job.platform}
                      </span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(job.createdAt)}
                    </span>
                  </div>

                  {job.postUrl && (
                    <a
                      href={job.postUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-xs text-primary hover:underline"
                    >
                      <ExternalLink className="w-3 h-3" />
                      Xem bài đăng
                    </a>
                  )}

                  {job.errorMessage && (
                    <p className="text-xs text-red-500 mt-1">
                      {job.errorMessage}
                    </p>
                  )}

                  {job.status === 'failed' && (
                    <button
                      onClick={() => handleRetryJob(job.id)}
                      className="mt-2 text-xs text-primary hover:underline"
                    >
                      Thử lại
                    </button>
                  )}

                  {(job.status === 'pending' || job.status === 'publishing') && (
                    <button
                      onClick={() => handleCancelJob(job.id)}
                      className="mt-2 text-xs text-red-500 hover:underline flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      Hủy
                    </button>
                  )}
                </div>
              ))}

              {publishJobs.length === 0 && (
                <div className="text-center py-4 text-sm text-muted-foreground">
                  Chưa có lịch đăng nào
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
