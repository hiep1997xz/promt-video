import { Router } from 'express'
import { scriptGenerator } from '../services/ScriptGenerator.js'
import { success, created } from '../utils/response.js'

const router = Router()

// POST /api/scripts/generate - Generate script from product
router.post('/generate', async (req, res, next) => {
  try {
    const { productId, templateId, platform, videoType } = req.body

    // Validate required fields
    if (!productId || !platform || !videoType) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Missing required fields: productId, platform, videoType',
      })
    }

    const script = await scriptGenerator.generate({
      productId,
      templateId,
      platform,
      videoType,
    })

    created(res, script, 'Script generated successfully')
  } catch (error) {
    next(error)
  }
})

// POST /api/scripts/generate-batch - Batch generate scripts
router.post('/generate-batch', async (req, res, next) => {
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

    const scripts = await scriptGenerator.generateBatch(
      productIds,
      templateId,
      platform,
      videoType
    )

    created(res, scripts, `${scripts.length} scripts generated`)
  } catch (error) {
    next(error)
  }
})

// GET /api/scripts/:id - Get generated script by ID
router.get('/:id', async (req, res, next) => {
  try {
    const script = await scriptGenerator.findById(req.params.id)
    if (!script) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Script not found',
      })
    }
    success(res, script)
  } catch (error) {
    next(error)
  }
})

// GET /api/scripts/product/:productId - Get scripts by product ID
router.get('/product/:productId', async (req, res, next) => {
  try {
    const scripts = await scriptGenerator.findByProductId(req.params.productId)
    success(res, scripts)
  } catch (error) {
    next(error)
  }
})

export default router
