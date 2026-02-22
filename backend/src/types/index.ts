// Database models
export interface Product {
  id: string
  name: string
  description: string | null
  price: number | null
  original_price: number | null
  images: string[]
  affiliate_link: string | null
  platform: string
  category: string | null
  tags: string[]
  created_at: Date
  updated_at: Date
}

export interface Template {
  id: string
  name: string
  platform: string
  video_type: string
  content: string
  variables: Record<string, string>
  version: number
  created_at: Date
}

export interface GeneratedScript {
  id: string
  product_id: string
  template_id: string | null
  platform: string
  video_type: string
  content: ScriptContent
  llm_provider: string
  tokens_used: number | null
  status: string
  created_at: Date
}

export interface ScriptContent {
  hook: string
  body: string
  cta: string
  hashtags: string[]
  estimated_duration: number
}

export interface Video {
  id: string
  script_id: string
  video_type: string
  video_url: string | null
  thumbnail_url: string | null
  status: string
  heygen_job_id: string | null
  duration: number | null
  created_at: Date
}

export interface BatchJob {
  id: string
  type: string
  product_ids: string[]
  total_items: number
  completed_items: number
  failed_items: number
  status: string
  created_at: Date
  completed_at: Date | null
}

// API Input types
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

export type ProductUpdateInput = Partial<ProductCreateInput>

export interface TemplateCreateInput {
  name: string
  platform: string
  videoType: string
  content: string
  variables?: Record<string, string>
}

export interface ScriptGenerateInput {
  productId: string
  templateId: string
  platform: string
  videoType: string
}

export interface VideoGenerateInput {
  scriptId: string
  videoType: string
}

export interface BatchScriptsInput {
  productIds: string[]
  templateId: string
  platform: string
  videoType: string
}

export interface BatchVideosInput {
  scriptIds: string[]
  videoType: string
}
