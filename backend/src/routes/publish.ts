import { Router } from 'express'
import { logger } from '../config/logger.js'
import { publishProcessor } from '../services/PublishProcessor.js'
import { publishService } from '../services/PublishService.js'
import { z } from 'zod'

const router = Router()

// Validation schemas
const publishNowSchema = z.object({
  videoId: z.string().uuid(),
  platform: z.enum(['tiktok', 'facebook', 'shopee']),
  caption: z.string().optional(),
  hashtags: z.array(z.string()).optional(),
})

const schedulePublishSchema = z.object({
  videoId: z.string().uuid(),
  platform: z.enum(['tiktok', 'facebook', 'shopee']),
  scheduledAt: z.string().datetime(),
  caption: z.string().optional(),
  hashtags: z.array(z.string()).optional(),
})

/**
 * POST /api/publish/now
 * Publish video immediately
 */
router.post('/now', async (req, res) => {
  try {
    const input = publishNowSchema.parse(req.body)

    const job = await publishProcessor.publishNow({
      videoId: input.videoId,
      platform: input.platform,
      caption: input.caption,
      hashtags: input.hashtags,
    })

    res.json({
      success: true,
      data: job,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors,
      })
    }

    logger.error('Failed to publish video', { error })

    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to publish video',
    })
  }
})

/**
 * POST /api/publish/schedule
 * Schedule video for later publish
 */
router.post('/schedule', async (req, res) => {
  try {
    const input = schedulePublishSchema.parse(req.body)

    const job = await publishProcessor.schedulePublish({
      videoId: input.videoId,
      platform: input.platform,
      scheduledAt: new Date(input.scheduledAt),
      caption: input.caption,
      hashtags: input.hashtags,
    })

    res.json({
      success: true,
      data: job,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors,
      })
    }

    logger.error('Failed to schedule video', { error })

    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to schedule video',
    })
  }
})

/**
 * GET /api/publish/jobs
 * List all publish jobs with optional filters
 */
router.get('/jobs', async (req, res) => {
  try {
    const { video_id, platform, status, scheduled } = req.query

    const jobs = await publishService.findAll({
      videoId: video_id as string,
      platform: platform as string,
      status: status as string,
      scheduled: scheduled === 'true',
    })

    res.json({
      success: true,
      data: jobs,
    })
  } catch (error) {
    logger.error('Failed to fetch publish jobs', { error })

    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch publish jobs',
    })
  }
})

/**
 * GET /api/publish/jobs/:id
 * Get publish job by ID
 */
router.get('/jobs/:id', async (req, res) => {
  try {
    const job = await publishService.findById(req.params.id)

    if (!job) {
      return res.status(404).json({
        success: false,
        error: 'Publish job not found',
      })
    }

    res.json({
      success: true,
      data: job,
    })
  } catch (error) {
    logger.error('Failed to fetch publish job', { error })

    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch publish job',
    })
  }
})

/**
 * DELETE /api/publish/jobs/:id
 * Cancel/delete publish job
 */
router.delete('/jobs/:id', async (req, res) => {
  try {
    const success = await publishProcessor.cancelPublish(req.params.id)

    if (!success) {
      return res.status(404).json({
        success: false,
        error: 'Publish job not found or could not be cancelled',
      })
    }

    res.json({
      success: true,
      message: 'Publish job cancelled successfully',
    })
  } catch (error) {
    logger.error('Failed to cancel publish job', { error })

    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to cancel publish job',
    })
  }
})

/**
 * GET /api/publish/jobs/stats
 * Get publish statistics
 */
router.get('/jobs/stats', async (_req, res) => {
  try {
    const stats = await publishService.getStats()
    const queueStats = await publishProcessor.getQueueStats()

    res.json({
      success: true,
      data: {
        ...stats,
        queue: queueStats,
      },
    })
  } catch (error) {
    logger.error('Failed to fetch publish stats', { error })

    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch publish stats',
    })
  }
})

/**
 * GET /api/publish/jobs/scheduled
 * Get scheduled jobs
 */
router.get('/jobs/scheduled', async (_req, res) => {
  try {
    const jobs = await publishService.findAll({ scheduled: true })

    res.json({
      success: true,
      data: jobs,
    })
  } catch (error) {
    logger.error('Failed to fetch scheduled jobs', { error })

    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch scheduled jobs',
    })
  }
})

/**
 * POST /api/publish/jobs/:id/retry
 * Retry failed publish job
 */
router.post('/jobs/:id/retry', async (req, res) => {
  try {
    const job = await publishService.findById(req.params.id)

    if (!job) {
      return res.status(404).json({
        success: false,
        error: 'Publish job not found',
      })
    }

    if (job.status !== 'failed') {
      return res.status(400).json({
        success: false,
        error: 'Only failed jobs can be retried',
      })
    }

    // Reset status to pending
    await publishService.updateStatus(req.params.id, 'pending')

    // Re-queue the job
    await publishProcessor.publishNow({
      videoId: job.videoId,
      platform: job.platform,
    })

    res.json({
      success: true,
      message: 'Publish job queued for retry',
    })
  } catch (error) {
    logger.error('Failed to retry publish job', { error })

    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to retry publish job',
    })
  }
})

export default router
