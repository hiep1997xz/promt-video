import { useState, useEffect } from 'react'
import {
  TrendingUp,
  Eye,
  ThumbsUp,
  Share2,
  MessageCircle,
  MousePointer,
  ShoppingCart,
  DollarSign,
  BarChart3,
  Calendar,
} from 'lucide-react'
import { analyticsApi } from '@/services/api'
import { cn, formatNumber } from '@/lib/utils'

interface OverviewStats {
  totalVideos: number
  totalViews: number
  totalLikes: number
  totalShares: number
  totalComments: number
  totalClicks: number
  totalConversions: number
  totalRevenue: number
  averageEngagementRate: number
  topPerformingPlatform: string
}

interface VideoAnalytics {
  videoId: string
  videoType: string | null
  totalViews: number
  totalLikes: number
  totalShares: number
  totalComments: number
  totalClicks: number
  totalConversions: number
  totalRevenue: number
  averageEngagementRate: number
}

interface PlatformAnalytics {
  platform: string
  totalVideos: number
  totalViews: number
  totalLikes: number
  totalShares: number
  totalComments: number
  totalClicks: number
  totalConversions: number
  totalRevenue: number
  averageEngagementRate: number
}

interface TimeSeriesData {
  date: string
  views: number
  likes: number
  shares: number
  comments: number
  clicks: number
  conversions: number
  revenue: number
}

const statCards = [
  { key: 'totalVideos', label: 'Tổng Videos', icon: BarChart3, color: 'text-blue-500' },
  { key: 'totalViews', label: 'Lượt xem', icon: Eye, color: 'text-purple-500' },
  { key: 'totalLikes', label: 'Lượt thích', icon: ThumbsUp, color: 'text-pink-500' },
  { key: 'totalShares', label: 'Chia sẻ', icon: Share2, color: 'text-cyan-500' },
  { key: 'totalComments', label: 'Bình luận', icon: MessageCircle, color: 'text-green-500' },
  { key: 'totalClicks', label: 'Clicks', icon: MousePointer, color: 'text-orange-500' },
  { key: 'totalConversions', label: 'Chuyển đổi', icon: ShoppingCart, color: 'text-red-500' },
  { key: 'totalRevenue', label: 'Doanh thu', icon: DollarSign, color: 'text-emerald-500' },
]

const timeRanges = [
  { value: 7, label: '7 ngày' },
  { value: 14, label: '14 ngày' },
  { value: 30, label: '30 ngày' },
  { value: 90, label: '90 ngày' },
]

export default function AnalyticsPage() {
  const [overview, setOverview] = useState<OverviewStats | null>(null)
  const [videoAnalytics, setVideoAnalytics] = useState<VideoAnalytics[]>([])
  const [platformAnalytics, setPlatformAnalytics] = useState<PlatformAnalytics[]>([])
  const [timeSeries, setTimeSeries] = useState<TimeSeriesData[]>([])
  const [selectedTimeRange, setSelectedTimeRange] = useState(30)
  const [selectedTab, setSelectedTab] = useState<'overview' | 'videos' | 'platforms' | 'timeline'>('overview')

  const fetchOverview = async () => {
    try {
      const response = await analyticsApi.getOverview()
      setOverview(response.data.data)
    } catch (error) {
      console.error('Failed to fetch overview', error)
    }
  }

  const fetchVideoAnalytics = async () => {
    try {
      const response = await analyticsApi.getVideos()
      setVideoAnalytics(response.data.data)
    } catch (error) {
      console.error('Failed to fetch video analytics', error)
    }
  }

  const fetchPlatformAnalytics = async () => {
    try {
      const response = await analyticsApi.getPlatforms()
      setPlatformAnalytics(response.data.data)
    } catch (error) {
      console.error('Failed to fetch platform analytics', error)
    }
  }

  const fetchTimeSeries = async () => {
    try {
      const response = await analyticsApi.getTimeSeries(undefined, selectedTimeRange)
      setTimeSeries(response.data.data)
    } catch (error) {
      console.error('Failed to fetch time series', error)
    }
  }

  useEffect(() => {
    fetchOverview()
    fetchVideoAnalytics()
    fetchPlatformAnalytics()
  }, [])

  useEffect(() => {
    fetchTimeSeries()
  }, [selectedTimeRange])

  const getPlatformColor = (platform: string) => {
    switch (platform) {
      case 'tiktok':
        return 'bg-black text-white'
      case 'facebook':
        return 'bg-blue-600 text-white'
      case 'shopee':
        return 'bg-orange-500 text-white'
      default:
        return 'bg-gray-500 text-white'
    }
  }

  const getPlatformLabel = (platform: string) => {
    switch (platform) {
      case 'tiktok':
        return 'TikTok'
      case 'facebook':
        return 'Facebook'
      case 'shopee':
        return 'Shopee'
      default:
        return platform
    }
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold mb-2">Analytics Dashboard</h1>
            <p className="text-muted-foreground">
              Theo dõi hiệu suất video và doanh thu
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-muted-foreground" />
            <select
              value={selectedTimeRange}
              onChange={(e) => setSelectedTimeRange(parseInt(e.target.value))}
              className="px-3 py-2 rounded-md border border-input bg-background"
            >
              {timeRanges.map((range) => (
                <option key={range.value} value={range.value}>
                  {range.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 border-b border-border">
        {[
          { value: 'overview', label: 'Tổng quan' },
          { value: 'videos', label: 'Videos' },
          { value: 'platforms', label: 'Nền tảng' },
          { value: 'timeline', label: 'Biểu đồ' },
        ].map((tab) => (
          <button
            key={tab.value}
            onClick={() => setSelectedTab(tab.value as any)}
            className={cn(
              'px-4 py-2 font-medium transition-colors border-b-2 -mb-px',
              selectedTab === tab.value
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {selectedTab === 'overview' && overview && (
        <div className="space-y-6">
          {/* Stat Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {statCards.map((stat) => {
              const Icon = stat.icon
              const value = overview[stat.key as keyof OverviewStats] as number

              return (
                <div key={stat.key} className="p-4 rounded-lg border border-border bg-card">
                  <div className="flex items-center justify-between mb-2">
                    <Icon className={cn('w-5 h-5', stat.color)} />
                    <span className="text-xs text-muted-foreground capitalize">
                      {stat.label}
                    </span>
                  </div>
                  <p className="text-2xl font-bold">
                    {stat.key === 'totalRevenue'
                      ? new Intl.NumberFormat('vi-VN', {
                          style: 'currency',
                          currency: 'VND',
                        }).format(value)
                      : formatNumber(value)}
                  </p>
                </div>
              )
            })}
          </div>

          {/* Engagement Rate */}
          <div className="p-6 rounded-lg border border-border bg-card">
            <h3 className="text-lg font-semibold mb-4">Tỷ lệ tương tác trung bình</h3>
            <div className="flex items-center gap-4">
              <div className="text-4xl font-bold text-primary">
                {overview.averageEngagementRate.toFixed(2)}%
              </div>
              <TrendingUp className="w-8 h-8 text-green-500" />
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              Nền tảng hiệu quả nhất:{' '}
              <span className="font-medium text-foreground">
                {getPlatformLabel(overview.topPerformingPlatform)}
              </span>
            </p>
          </div>
        </div>
      )}

      {/* Videos Tab */}
      {selectedTab === 'videos' && (
        <div className="space-y-4">
          <div className="p-6 rounded-lg border border-border bg-card">
            <h3 className="text-lg font-semibold mb-4">Hiệu suất theo Video</h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-4">Video</th>
                    <th className="text-right py-3 px-4">Lượt xem</th>
                    <th className="text-right py-3 px-4">Thích</th>
                    <th className="text-right py-3 px-4">Chia sẻ</th>
                    <th className="text-right py-3 px-4">Click</th>
                    <th className="text-right py-3 px-4">Doanh thu</th>
                    <th className="text-right py-3 px-4">Tỷ lệ</th>
                  </tr>
                </thead>
                <tbody>
                  {videoAnalytics.slice(0, 20).map((video) => (
                    <tr key={video.videoId} className="border-b border-border">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <BarChart3 className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm">{video.videoId.slice(0, 8)}...</span>
                          <span className="text-xs text-muted-foreground">
                            {video.videoType}
                          </span>
                        </div>
                      </td>
                      <td className="text-right py-3 px-4 text-sm">
                        {formatNumber(video.totalViews)}
                      </td>
                      <td className="text-right py-3 px-4 text-sm">
                        {formatNumber(video.totalLikes)}
                      </td>
                      <td className="text-right py-3 px-4 text-sm">
                        {formatNumber(video.totalShares)}
                      </td>
                      <td className="text-right py-3 px-4 text-sm">
                        {formatNumber(video.totalClicks)}
                      </td>
                      <td className="text-right py-3 px-4 text-sm">
                        {new Intl.NumberFormat('vi-VN', {
                          style: 'currency',
                          currency: 'VND',
                        }).format(video.totalRevenue)}
                      </td>
                      <td className="text-right py-3 px-4 text-sm">
                        <span className={cn(
                          'px-2 py-1 rounded',
                          video.averageEngagementRate >= 5
                            ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                            : video.averageEngagementRate >= 2
                            ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                            : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                        )}>
                          {video.averageEngagementRate.toFixed(2)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Platforms Tab */}
      {selectedTab === 'platforms' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {platformAnalytics.map((platform) => (
              <div key={platform.platform} className="p-6 rounded-lg border border-border bg-card">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold capitalize">
                    {getPlatformLabel(platform.platform)}
                  </h3>
                  <span className={cn('px-2 py-1 rounded text-xs', getPlatformColor(platform.platform))}>
                    {platform.totalVideos} videos
                  </span>
                </div>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Lượt xem</span>
                    <span className="font-medium">{formatNumber(platform.totalViews)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Tương tác</span>
                    <span className="font-medium">{formatNumber(platform.totalLikes + platform.totalShares + platform.totalComments)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Chuyển đổi</span>
                    <span className="font-medium">{formatNumber(platform.totalConversions)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Doanh thu</span>
                    <span className="font-medium">
                      {new Intl.NumberFormat('vi-VN', {
                        style: 'currency',
                        currency: 'VND',
                      }).format(platform.totalRevenue)}
                    </span>
                  </div>
                  <div className="pt-3 border-t border-border">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Tỷ lệ tương tác</span>
                      <span className="font-bold text-primary">
                        {platform.averageEngagementRate.toFixed(2)}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Timeline Tab */}
      {selectedTab === 'timeline' && (
        <div className="space-y-4">
          <div className="p-6 rounded-lg border border-border bg-card">
            <h3 className="text-lg font-semibold mb-4">Xu hướng theo thời gian</h3>
            <div className="space-y-4">
              {timeSeries.length > 0 ? (
                <div className="h-64 flex items-end gap-2">
                  {timeSeries.map((data) => {
                    const maxViews = Math.max(...timeSeries.map((d) => d.views))
                    const height = (data.views / maxViews) * 100

                    return (
                      <div
                        key={data.date}
                        className="flex-1 flex flex-col items-center gap-1 group"
                      >
                        <div className="w-full relative">
                          <div
                            className="w-full bg-primary rounded-t transition-all hover:bg-primary/80"
                            style={{ height: `${height}%` }}
                          />
                          <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-popover text-popover-foreground px-2 py-1 rounded text-xs opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                            {formatNumber(data.views)} views
                          </div>
                        </div>
                        <span className="text-xs text-muted-foreground truncate w-full text-center">
                          {new Date(data.date).toLocaleDateString('vi-VN', {
                            day: 'numeric',
                            month: 'short',
                          })}
                        </span>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  Chưa có dữ liệu
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
