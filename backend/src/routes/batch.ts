import { Router } from 'express'
import { batchProcessor } from '../services/BatchProcessor.js'
import { batchService } from '../services/BatchService.js'
import { success, created } from '../utils/response.js'

const router = Router()

// POST /api/batch/scripts - Batch generate scripts
router.post('/scripts', async (req, res, next) => {
  try {
    const { productIds, templateId, platform, videoType } = req.body

    // Validate required fields
    if (!productIds || !Array.isArray(productIds) || productIds.length === 0) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'productIds must be a non-empty array',
      })
    }

    if (!templateId || !platform || !videoType) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Missing required fields: templateId, platform, videoType',
      })
    }

    // Validate productIds limit (max 100 per batch)
    if (productIds.length > 100) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Maximum 100 products per batch',
      })
    }

    const batchJob = await batchProcessor.batchGenerateScripts({
      productIds,
      templateId,
      platform,
      videoType,
    })

    created(res, batchJob, 'Batch script generation started')
  } catch (error) {
    next(error)
  }
})

// POST /api/batch/videos - Batch generate videos
router.post('/videos', async (req, res, next) => {
  try {
    const { scriptIds, videoType } = req.body

    // Validate required fields
    if (!scriptIds || !Array.isArray(scriptIds) || scriptIds.length === 0) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'scriptIds must be a non-empty array',
      })
    }

    if (!videoType) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Missing required field: videoType',
      })
    }

    // Validate videoType
    const validVideoTypes = ['avatar', 'slideshow', 'text-to-video']
    if (!validVideoTypes.includes(videoType)) {
      return res.status(400).json({
        error: 'Bad Request',
        message: `Invalid videoType. Must be one of: ${validVideoTypes.join(', ')}`,
      })
    }

    // Validate scriptIds limit (max 50 per batch for videos)
    if (scriptIds.length > 50) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Maximum 50 scripts per video batch',
      })
    }

    const batchJob = await batchProcessor.batchGenerateVideos({
      scriptIds,
      videoType,
    })

    created(res, batchJob, 'Batch video generation started')
  } catch (error) {
    next(error)
  }
})

// GET /api/batch/jobs - List batch jobs
router.get('/jobs', async (req, res, next) => {
  try {
    const { type, status, limit, offset } = req.query

    const batchJobs = await batchService.findAll({
      type: type as string,
      status: status as string,
      limit: limit ? parseInt(limit as string) : undefined,
      offset: offset ? parseInt(offset as string) : undefined,
    })

    success(res, batchJobs)
  } catch (error) {
    next(error)
  }
})

// GET /api/batch/jobs/stats - Get batch statistics
router.get('/jobs/stats', async (_req, res, next) => {
  try {
    const stats = await batchService.getStats()
    success(res, stats)
  } catch (error) {
    next(error)
  }
})

// GET /api/batch/jobs/active - Get active/pending jobs
router.get('/jobs/active', async (_req, res, next) => {
  try {
    const activeJobs = await batchService.getActiveJobs()
    success(res, activeJobs)
  } catch (error) {
    next(error)
  }
})

// GET /api/batch/jobs/:id - Get batch job by ID
router.get('/jobs/:id', async (req, res, next) => {
  try {
    const batchJob = await batchService.findById(req.params.id)
    if (!batchJob) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Batch job not found',
      })
    }
    success(res, batchJob)
  } catch (error) {
    next(error)
  }
})

// GET /api/batch/jobs/:id/scripts - Get scripts from a batch job
router.get('/jobs/:id/scripts', async (req, res, next) => {
  try {
    const result = await batchProcessor.getBatchScripts(req.params.id)
    success(res, result)
  } catch (error) {
    next(error)
  }
})

// GET /api/batch/jobs/:id/videos - Get videos from a batch job
router.get('/jobs/:id/videos', async (req, res, next) => {
  try {
    const result = await batchProcessor.getBatchVideos(req.params.id)
    success(res, result)
  } catch (error) {
    next(error)
  }
})

// DELETE /api/batch/jobs/:id - Delete batch job
router.delete('/jobs/:id', async (req, res, next) => {
  try {
    const deleted = await batchService.delete(req.params.id)
    if (!deleted) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Batch job not found',
      })
    }
    success(res, { id: req.params.id }, 'Batch job deleted successfully')
  } catch (error) {
    next(error)
  }
})

export default router
