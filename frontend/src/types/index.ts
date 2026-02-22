// Product types
export interface Product {
  id: string
  name: string
  description: string | null
  price: number | null
  originalPrice: number | null
  images: string[]
  affiliateLink: string | null
  platform: string
  category: string | null
  tags: string[]
  createdAt: string
  updatedAt: string
}

export interface ProductCreateInput {
  name: string
  description?: string
  price?: number
  originalPrice?: number
  images?: string[]
  affiliateLink?: string
  platform: string
  category?: string
  tags?: string[]
}

export interface ProductUpdateInput extends Partial<ProductCreateInput> {}

// Template types
export interface Template {
  id: string
  name: string
  platform: string
  videoType: string
  content: string
  variables: Record<string, string>
  version: number
  createdAt: string
}

export interface TemplateCreateInput {
  name: string
  platform: string
  videoType: string
  content: string
  variables?: Record<string, string>
}

// Script types
export interface GeneratedScript {
  id: string
  productId: string
  templateId: string | null
  platform: string
  videoType: string
  content: ScriptContent
  llmProvider: string
  tokensUsed: number | null
  status: string
  createdAt: string
}

export interface ScriptContent {
  hook: string
  body: string
  cta: string
  hashtags: string[]
  estimatedDuration: number
}

// Video types
export interface Video {
  id: string
  scriptId: string
  videoType: string
  videoUrl: string | null
  thumbnailUrl: string | null
  status: string
  heygenJobId: string | null
  duration: number | null
  createdAt: string
}

// Batch types
export interface BatchJob {
  id: string
  type: string
  productIds: string[]
  totalItems: number
  completedItems: number
  failedItems: number
  status: string
  createdAt: string
  completedAt: string | null
}

// Publish types
export interface PublishJob {
  id: string
  videoId: string
  platform: 'tiktok' | 'facebook' | 'shopee'
  status: 'pending' | 'publishing' | 'completed' | 'failed'
  scheduledAt: string | null
  postedAt: string | null
  postUrl: string | null
  errorMessage: string | null
  createdAt: string
  updatedAt: string
}

// Analytics types
export interface Analytics {
  id: string
  videoId: string
  platform: string
  views: number
  likes: number
  shares: number
  comments: number
  clicks: number
  conversions: number
  revenue: number | null
  recordedAt: string
}

// API Response types
export interface ApiResponse<T> {
  data: T
  message?: string
}

export interface ApiError {
  error: string
  message?: string
  details?: unknown
}
