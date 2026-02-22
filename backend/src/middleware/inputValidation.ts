import { z } from 'zod'

/**
 * Common validation schemas
 */
export const uuidSchema = z.string().uuid('Invalid UUID format')

export const platformSchema = z.enum(
  ['tiktok', 'facebook', 'shopee'],
  { errorMap: () => ({ message: 'Platform must be tiktok, facebook, or shopee' }) }
)

export const videoTypeSchema = z.enum(
  ['avatar', 'slideshow', 'text-to-video'],
  { errorMap: () => ({ message: 'Video type must be avatar, slideshow, or text-to-video' }) }
)

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
})

/**
 * Product validation schemas
 */
export const createProductSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255, 'Name too long'),
  description: z.string().max(5000, 'Description too long').optional(),
  price: z.number().min(0, 'Price must be positive').optional(),
  originalPrice: z.number().min(0, 'Original price must be positive').optional(),
  images: z.array(z.string().url('Invalid image URL')).max(10, 'Too many images').optional(),
  affiliateLink: z.string().url('Invalid affiliate link').optional(),
  platform: platformSchema,
  category: z.string().max(100).optional(),
  tags: z.array(z.string().max(50)).max(20).optional(),
})

export const updateProductSchema = createProductSchema.partial()

/**
 * Template validation schemas
 */
export const createTemplateSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255, 'Name too long'),
  platform: platformSchema,
  videoType: videoTypeSchema,
  content: z.string().min(1, 'Content is required').max(10000, 'Content too long'),
  variables: z.record(z.string()).optional(),
})

/**
 * Script generation validation schema
 */
export const generateScriptSchema = z.object({
  productId: uuidSchema,
  templateId: uuidSchema,
  platform: platformSchema,
  videoType: videoTypeSchema,
})

/**
 * Video generation validation schema
 */
export const generateVideoSchema = z.object({
  scriptId: uuidSchema,
  videoType: videoTypeSchema,
})

/**
 * Batch processing validation schema
 */
export const batchGenerateScriptsSchema = z.object({
  productIds: z.array(uuidSchema).min(1, 'At least one product required').max(100, 'Too many products'),
  templateId: uuidSchema,
  platform: platformSchema,
  videoType: videoTypeSchema,
})

export const batchGenerateVideosSchema = z.object({
  scriptIds: z.array(uuidSchema).min(1, 'At least one script required').max(50, 'Too many scripts'),
  videoType: videoTypeSchema,
})

/**
 * Publish validation schemas
 */
export const publishNowSchema = z.object({
  videoId: uuidSchema,
  platform: platformSchema,
  caption: z.string().max(5000, 'Caption too long').optional(),
  hashtags: z.array(z.string().max(100)).max(30).optional(),
})

export const schedulePublishSchema = z.object({
  videoId: uuidSchema,
  platform: platformSchema,
  scheduledAt: z.string().datetime('Invalid datetime format'),
  caption: z.string().max(5000, 'Caption too long').optional(),
  hashtags: z.array(z.string().max(100)).max(30).optional(),
})

/**
 * Analytics validation schemas
 */
export const recordAnalyticsSchema = z.object({
  videoId: uuidSchema,
  platform: platformSchema,
  views: z.number().int().min(0).default(0),
  likes: z.number().int().min(0).default(0),
  shares: z.number().int().min(0).default(0),
  comments: z.number().int().min(0).default(0),
  clicks: z.number().int().min(0).default(0),
  conversions: z.number().int().min(0).default(0),
  revenue: z.number().min(0).default(0),
})

export const updateAnalyticsSchema = z.object({
  views: z.number().int().min(0).optional(),
  likes: z.number().int().min(0).optional(),
  shares: z.number().int().min(0).optional(),
  comments: z.number().int().min(0).optional(),
  clicks: z.number().int().min(0).optional(),
  conversions: z.number().int().min(0).optional(),
  revenue: z.number().min(0).optional(),
})

/**
 * Sanitize string input
 */
export function sanitizeString(input: string): string {
  return input
    .trim()
    .replace(/\s+/g, ' ') // Normalize whitespace
    .slice(0, 10000) // Limit length
}

/**
 * Validate and sanitize URL
 */
export function validateAndSanitizeUrl(url: string): string {
  try {
    const parsed = new URL(url)
    // Only allow http/https
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      throw new Error('Invalid URL protocol')
    }
    return parsed.href
  } catch {
    throw new Error('Invalid URL format')
  }
}
