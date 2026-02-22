import { Router } from 'express'
import { productService } from '../services/ProductService.js'
import { success, created } from '../utils/response.js'

const router = Router()

// GET /api/products - List products
router.get('/', async (req, res, next) => {
  try {
    const { platform, category, search } = req.query
    const products = await productService.findAll({
      platform: platform as string,
      category: category as string,
      search: search as string,
    })
    success(res, products)
  } catch (error) {
    next(error)
  }
})

// GET /api/products/:id - Get product by ID
router.get('/:id', async (req, res, next) => {
  try {
    const product = await productService.findById(req.params.id)
    if (!product) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Product not found',
      })
    }
    success(res, product)
  } catch (error) {
    next(error)
  }
})

// POST /api/products - Create product
router.post('/', async (req, res, next) => {
  try {
    const product = await productService.create(req.body)
    created(res, product, 'Product created successfully')
  } catch (error) {
    next(error)
  }
})

// PUT /api/products/:id - Update product
router.put('/:id', async (req, res, next) => {
  try {
    const product = await productService.update(req.params.id, req.body)
    if (!product) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Product not found',
      })
    }
    success(res, product, 'Product updated successfully')
  } catch (error) {
    next(error)
  }
})

// DELETE /api/products/:id - Delete product
router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await productService.delete(req.params.id)
    if (!deleted) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Product not found',
      })
    }
    success(res, { id: req.params.id }, 'Product deleted successfully')
  } catch (error) {
    next(error)
  }
})

export default router
