import { Router } from 'express'
import { templateService } from '../services/TemplateService.js'
import { success, created } from '../utils/response.js'

const router = Router()

// GET /api/templates - List templates
router.get('/', async (req, res, next) => {
  try {
    const { platform, videoType } = req.query
    const templates = await templateService.findAll({
      platform: platform as string,
      videoType: videoType as string,
    })
    success(res, templates)
  } catch (error) {
    next(error)
  }
})

// GET /api/templates/:id - Get template by ID
router.get('/:id', async (req, res, next) => {
  try {
    const template = await templateService.findById(req.params.id)
    if (!template) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Template not found',
      })
    }
    success(res, template)
  } catch (error) {
    next(error)
  }
})

// POST /api/templates - Create template
router.post('/', async (req, res, next) => {
  try {
    const template = await templateService.create(req.body)
    created(res, template, 'Template created successfully')
  } catch (error) {
    next(error)
  }
})

// PUT /api/templates/:id - Update template
router.put('/:id', async (req, res, next) => {
  try {
    const template = await templateService.update(req.params.id, req.body)
    if (!template) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Template not found',
      })
    }
    success(res, template, 'Template updated successfully')
  } catch (error) {
    next(error)
  }
})

// DELETE /api/templates/:id - Delete template
router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await templateService.delete(req.params.id)
    if (!deleted) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Template not found',
      })
    }
    success(res, { id: req.params.id }, 'Template deleted successfully')
  } catch (error) {
    next(error)
  }
})

export default router
