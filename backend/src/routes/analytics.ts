import { Router } from 'express'
import { logger } from '../config/logger.js'
import { analyticsService } from '../services/AnalyticsService.js'
import { z } from 'zod'

const router = Router()

// Validation schemas
const recordAnalyticsSchema = z.object({
  videoId: z.string().uuid(),
  platform: z.enum(['tiktok', 'facebook', 'shopee']),
  views: z.number().int().min(0).default(0),
  likes: z.number().int().min(0).default(0),
  shares: z.number().int().min(0).default(0),
  comments: z.number().int().min(0).default(0),
  clicks: z.number().int().min(0).default(0),
  conversions: z.number().int().min(0).default(0),
  revenue: z.number().min(0).default(0),
})

const updateAnalyticsSchema = z.object({
  views: z.number().int().min(0).optional(),
  likes: z.number().int().min(0).optional(),
  shares: z.number().int().min(0).optional(),
  comments: z.number().int().min(0).optional(),
  clicks: z.number().int().min(0).optional(),
  conversions: z.number().int().min(0).optional(),
  revenue: z.number().min(0).optional(),
})

/**
 * POST /api/analytics/record
 * Record new analytics data
 */
router.post('/record', async (req, res) => {
  try {
    const input = recordAnalyticsSchema.parse(req.body)

    const analytics = await analyticsService.record(input)

    res.json({
      success: true,
      data: analytics,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors,
      })
    }

    logger.error('Failed to record analytics', { error })

    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to record analytics',
    })
  }
})

/**
 * PUT /api/analytics/videos/:videoId
 * Update analytics for a specific video
 */
router.put('/videos/:videoId', async (req, res) => {
  try {
    const { videoId } = req.params
    const { platform } = req.body
    const updates = updateAnalyticsSchema.parse(req.body)

    if (!platform || !['tiktok', 'facebook', 'shopee'].includes(platform)) {
      return res.status(400).json({
        success: false,
        error: 'Valid platform (tiktok, facebook, shopee) is required',
      })
    }

    await analyticsService.updateVideoAnalytics(videoId, platform, updates)

    res.json({
      success: true,
      message: 'Analytics updated successfully',
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors,
      })
    }

    logger.error('Failed to update analytics', { error })

    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update analytics',
    })
  }
})

/**
 * GET /api/analytics/videos/:videoId
 * Get analytics for a specific video
 */
router.get('/videos/:videoId', async (req, res) => {
  try {
    const analytics = await analyticsService.getVideoAnalytics(req.params.videoId)

    if (!analytics) {
      return res.status(404).json({
        success: false,
        error: 'Video analytics not found',
      })
    }

    res.json({
      success: true,
      data: analytics,
    })
  } catch (error) {
    logger.error('Failed to fetch video analytics', { error })

    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch video analytics',
    })
  }
})

/**
 * GET /api/analytics/videos
 * Get analytics for all videos
 */
router.get('/videos', async (_req, res) => {
  try {
    const analytics = await analyticsService.getAllVideoAnalytics()

    res.json({
      success: true,
      data: analytics,
    })
  } catch (error) {
    logger.error('Failed to fetch video analytics', { error })

    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch video analytics',
    })
  }
})

/**
 * GET /api/analytics/products/:productId
 * Get analytics for a specific product
 */
router.get('/products/:productId', async (req, res) => {
  try {
    const analytics = await analyticsService.getProductAnalytics(req.params.productId)

    if (!analytics) {
      return res.status(404).json({
        success: false,
        error: 'Product analytics not found',
      })
    }

    res.json({
      success: true,
      data: analytics,
    })
  } catch (error) {
    logger.error('Failed to fetch product analytics', { error })

    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch product analytics',
    })
  }
})

/**
 * GET /api/analytics/products
 * Get analytics for all products
 */
router.get('/products', async (_req, res) => {
  try {
    const analytics = await analyticsService.getAllProductAnalytics()

    res.json({
      success: true,
      data: analytics,
    })
  } catch (error) {
    logger.error('Failed to fetch product analytics', { error })

    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch product analytics',
    })
  }
})

/**
 * GET /api/analytics/platforms
 * Get analytics by platform
 */
router.get('/platforms', async (_req, res) => {
  try {
    const analytics = await analyticsService.getPlatformAnalytics()

    res.json({
      success: true,
      data: analytics,
    })
  } catch (error) {
    logger.error('Failed to fetch platform analytics', { error })

    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch platform analytics',
    })
  }
})

/**
 * GET /api/analytics/timeseries
 * Get time series data
 */
router.get('/timeseries', async (req, res) => {
  try {
    const { videoId, days } = req.query

    const data = await analyticsService.getTimeSeries(
      videoId as string,
      days ? parseInt(days as string) : 30
    )

    res.json({
      success: true,
      data,
    })
  } catch (error) {
    logger.error('Failed to fetch time series data', { error })

    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch time series data',
    })
  }
})

/**
 * GET /api/analytics/overview
 * Get overall statistics
 */
router.get('/overview', async (_req, res) => {
  try {
    const stats = await analyticsService.getOverallStats()

    res.json({
      success: true,
      data: stats,
    })
  } catch (error) {
    logger.error('Failed to fetch overview stats', { error })

    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch overview stats',
    })
  }
})

/**
 * DELETE /api/analytics/videos/:videoId
 * Delete analytics for a video
 */
router.delete('/videos/:videoId', async (req, res) => {
  try {
    const success = await analyticsService.deleteVideoAnalytics(req.params.videoId)

    if (!success) {
      return res.status(404).json({
        success: false,
        error: 'Video analytics not found',
      })
    }

    res.json({
      success: true,
      message: 'Analytics deleted successfully',
    })
  } catch (error) {
    logger.error('Failed to delete analytics', { error })

    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete analytics',
    })
  }
})

export default router
