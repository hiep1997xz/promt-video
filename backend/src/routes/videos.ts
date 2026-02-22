import { Router } from 'express'
import { videoGenerator } from '../services/VideoGenerator.js'
import { success, created } from '../utils/response.js'

const router = Router()

// POST /api/videos/generate - Generate video from script
router.post('/generate', async (req, res, next) => {
  try {
    const { scriptId, videoType } = req.body

    // Validate required fields
    if (!scriptId || !videoType) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Missing required fields: scriptId, videoType',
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

    const video = await videoGenerator.generate({
      scriptId,
      videoType,
    })

    created(res, video, 'Video generation started')
  } catch (error) {
    next(error)
  }
})

// GET /api/videos/stats - Get video statistics (must come before /:id)
router.get('/stats', async (_req, res, next) => {
  try {
    const stats = await videoGenerator.getStats()
    success(res, stats)
  } catch (error) {
    next(error)
  }
})

// GET /api/videos/script/:scriptId - Get videos by script ID (must come before /:id)
router.get('/script/:scriptId', async (req, res, next) => {
  try {
    const videos = await videoGenerator.findByScriptId(req.params.scriptId)
    success(res, videos)
  } catch (error) {
    next(error)
  }
})

// GET /api/videos - List videos
router.get('/', async (req, res, next) => {
  try {
    const { status, videoType, limit, offset } = req.query

    const videos = await videoGenerator.list({
      status: status as string,
      videoType: videoType as string,
      limit: limit ? parseInt(limit as string) : undefined,
      offset: offset ? parseInt(offset as string) : undefined,
    })

    success(res, videos)
  } catch (error) {
    next(error)
  }
})

// GET /api/videos/:id - Get video by ID
router.get('/:id', async (req, res, next) => {
  try {
    const video = await videoGenerator.findById(req.params.id)
    if (!video) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Video not found',
      })
    }
    success(res, video)
  } catch (error) {
    next(error)
  }
})

// DELETE /api/videos/:id - Delete video
router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await videoGenerator.delete(req.params.id)
    if (!deleted) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Video not found',
      })
    }
    success(res, { id: req.params.id }, 'Video deleted successfully')
  } catch (error) {
    next(error)
  }
})

export default router
