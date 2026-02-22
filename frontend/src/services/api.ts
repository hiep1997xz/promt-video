import axios from 'axios'
import type {
  ApiResponse,
  ApiError,
  Product,
  ProductCreateInput,
  ProductUpdateInput,
  Template,
  TemplateCreateInput,
  GeneratedScript,
  Video,
  BatchJob,
  PublishJob,
} from '@/types'

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Convert snake_case to camelCase
function toCamelCase<T>(obj: any): T {
  if (obj === null || typeof obj !== 'object') {
    return obj as T
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => toCamelCase(item)) as unknown as T
  }

  const result: any = {}
  for (const key in obj) {
    if (obj.hasOwnProperty(key)) {
      const camelKey = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase())
      result[camelKey] = toCamelCase<any>(obj[key])
    }
  }
  return result as T
}

// Response interceptor to convert snake_case to camelCase
api.interceptors.response.use(
  (response) => {
    // Convert response data to camelCase
    if (response.data) {
      response.data = toCamelCase(response.data)
    }
    return response
  },
  (error) => {
    const apiError: ApiError = {
      error: error.name,
      message: error.message,
      details: error.response?.data,
    }
    return Promise.reject(apiError)
  },
)

// Products
export const productsApi = {
  list: (params?: { platform?: string; category?: string; search?: string }) =>
    api.get<ApiResponse<Product[]>>('/products', { params }),

  get: (id: string) =>
    api.get<ApiResponse<Product>>(`/products/${id}`),

  create: (data: ProductCreateInput) =>
    api.post<ApiResponse<Product>>('/products', data),

  update: (id: string, data: ProductUpdateInput) =>
    api.put<ApiResponse<Product>>(`/products/${id}`, data),

  delete: (id: string) =>
    api.delete<ApiResponse<void>>(`/products/${id}`),
}

// Templates
export const templatesApi = {
  list: (params?: { platform?: string; videoType?: string }) =>
    api.get<ApiResponse<Template[]>>('/templates', { params }),

  get: (id: string) =>
    api.get<ApiResponse<Template>>(`/templates/${id}`),

  create: (data: TemplateCreateInput) =>
    api.post<ApiResponse<Template>>('/templates', data),

  update: (id: string, data: Partial<TemplateCreateInput>) =>
    api.put<ApiResponse<Template>>(`/templates/${id}`, data),

  delete: (id: string) =>
    api.delete<ApiResponse<void>>(`/templates/${id}`),
}

// Scripts
export const scriptsApi = {
  generate: (productId: string, templateId: string, platform: string, videoType: string) =>
    api.post<ApiResponse<GeneratedScript>>('/scripts/generate', {
      productId,
      templateId,
      platform,
      videoType,
    }),

  generateBatch: (productIds: string[], templateId: string, platform: string, videoType: string) =>
    api.post<ApiResponse<GeneratedScript[]>>('/scripts/generate-batch', {
      productIds,
      templateId,
      platform,
      videoType,
    }),

  get: (id: string) =>
    api.get<ApiResponse<GeneratedScript>>(`/scripts/${id}`),
}

// Videos
export const videosApi = {
  generate: (scriptId: string, videoType: string) =>
    api.post<ApiResponse<Video>>('/videos/generate', {
      scriptId,
      videoType,
    }),

  list: (params?: { status?: string; videoType?: string }) =>
    api.get<ApiResponse<Video[]>>('/videos', { params }),

  get: (id: string) =>
    api.get<ApiResponse<Video>>(`/videos/${id}`),

  getStats: () =>
    api.get<{ total: number; byStatus: Record<string, number>; byType: Record<string, number> }>('/videos/stats'),

  delete: (id: string) =>
    api.delete<ApiResponse<void>>(`/videos/${id}`),
}

// Batch
export const batchApi = {
  generateScripts: (productIds: string[], templateId: string, platform: string, videoType: string) =>
    api.post<ApiResponse<BatchJob>>('/batch/scripts', {
      productIds,
      templateId,
      platform,
      videoType,
    }),

  generateVideos: (scriptIds: string[], videoType: string) =>
    api.post<ApiResponse<BatchJob>>('/batch/videos', {
      scriptIds,
      videoType,
    }),

  getJob: (id: string) =>
    api.get<ApiResponse<BatchJob>>(`/batch/jobs/${id}`),

  listJobs: (params?: { type?: string; status?: string }) =>
    api.get<ApiResponse<BatchJob[]>>('/batch/jobs', { params }),

  getStats: () =>
    api.get<{ total: number; byStatus: Record<string, number>; byType: Record<string, number> }>('/batch/jobs/stats'),

  getActiveJobs: () =>
    api.get<ApiResponse<BatchJob[]>>('/batch/jobs/active'),
}

// Publish
export const publishApi = {
  publishNow: (data: {
    videoId: string
    platform: string
    caption?: string
    hashtags?: string[]
  }) =>
    api.post<ApiResponse<PublishJob>>('/publish/now', data),

  schedulePublish: (data: {
    videoId: string
    platform: string
    scheduledAt: string
    caption?: string
    hashtags?: string[]
  }) =>
    api.post<ApiResponse<PublishJob>>('/publish/schedule', data),

  listJobs: (params?: { videoId?: string; platform?: string; status?: string }) =>
    api.get<ApiResponse<PublishJob[]>>('/publish/jobs', { params }),

  getJob: (id: string) =>
    api.get<ApiResponse<PublishJob>>(`/publish/jobs/${id}`),

  cancelJob: (id: string) =>
    api.delete<ApiResponse<void>>(`/publish/jobs/${id}`),

  getStats: () =>
    api.get<{
      total: number
      byStatus: Record<string, number>
      byPlatform: Record<string, number>
      scheduled: number
      queue: { waiting: number; active: number; completed: number; failed: number; delayed: number }
    }>('/publish/jobs/stats'),

  getScheduledJobs: () =>
    api.get<ApiResponse<PublishJob[]>>('/publish/jobs/scheduled'),

  retryJob: (id: string) =>
    api.post<ApiResponse<void>>(`/publish/jobs/${id}/retry`),
}

// Analytics
export const analyticsApi = {
  getOverview: () =>
    api.get<ApiResponse<{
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
    }>>('/analytics/overview'),

  getVideos: () =>
    api.get<ApiResponse<VideoAnalytics[]>>('/analytics/videos'),

  getVideoAnalytics: (videoId: string) =>
    api.get<ApiResponse<VideoAnalytics>>(`/analytics/videos/${videoId}`),

  getProducts: () =>
    api.get<ApiResponse<ProductAnalytics[]>>('/analytics/products'),

  getProductAnalytics: (productId: string) =>
    api.get<ApiResponse<ProductAnalytics>>(`/analytics/products/${productId}`),

  getPlatforms: () =>
    api.get<ApiResponse<PlatformAnalytics[]>>('/analytics/platforms'),

  getTimeSeries: (videoId?: string, days?: number) =>
    api.get<ApiResponse<TimeSeriesData[]>>('/analytics/timeseries', {
      params: { videoId, days },
    }),
}

// Types for analytics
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

interface ProductAnalytics {
  productId: string
  productName: string
  platform: string
  totalVideos: number
  totalViews: number
  totalClicks: number
  totalConversions: number
  totalRevenue: number
  conversionRate: number
  averageViewsPerVideo: number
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

export default api
