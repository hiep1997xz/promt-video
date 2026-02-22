import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { env } from './config/env.js'
import { logger } from './config/logger.js'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'
import { securityHeaders, rateLimiter } from './middleware/security.js'
import { initWorkers } from './config/queue.js'
import { databaseService } from './services/DatabaseService.js'
import { publishService } from './services/PublishService.js'
import { analyticsService } from './services/AnalyticsService.js'
import healthRouter from './routes/health.js'
import productsRouter from './routes/products.js'
import templatesRouter from './routes/templates.js'
import scriptsRouter from './routes/scripts.js'
import videosRouter from './routes/videos.js'
import batchRouter from './routes/batch.js'
import publishRouter from './routes/publish.js'
import analyticsRouter from './routes/analytics.js'

const app = express()

// Middleware
app.use(securityHeaders)
app.use(cors({
  origin: env.CORS_ORIGIN,
  credentials: true,
}))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Apply rate limiting to API routes
app.use('/api', rateLimiter)

// Request logging
app.use((req, _res, next) => {
  logger.info(`${req.method} ${req.path}`)
  next()
})

// Routes
app.use('/api', healthRouter)
app.use('/api/products', productsRouter)
app.use('/api/templates', templatesRouter)
app.use('/api/scripts', scriptsRouter)
app.use('/api/videos', videosRouter)
app.use('/api/batch', batchRouter)
app.use('/api/publish', publishRouter)
app.use('/api/analytics', analyticsRouter)

// 404 handler
app.use(notFoundHandler)

// Error handler
app.use(errorHandler)

// Start server
// Graceful shutdown
let server: ReturnType<typeof app.listen> | null = null

process.on('SIGTERM', () => {
  logger.info('SIGTERM signal received: closing HTTP server')
  server?.close(() => {
    logger.info('HTTP server closed')
    process.exit(0)
  })
})

process.on('SIGINT', () => {
  logger.info('SIGINT signal received: closing HTTP server')
  server?.close(() => {
    logger.info('HTTP server closed')
    process.exit(0)
  })
})

// Start server
async function startServer() {
  try {
    // Initialize database schema
    await databaseService.init()

    // Initialize publish jobs table
    await publishService.init()

    // Initialize analytics tables
    await analyticsService.init()

    // Initialize queue workers
    await initWorkers()

    server = app.listen(env.PORT, () => {
      logger.info(`🚀 Server running on port ${env.PORT}`)
      logger.info(`📝 Environment: ${env.NODE_ENV}`)
      logger.info(`🔗 CORS origin: ${env.CORS_ORIGIN}`)
    })

    return server
  } catch (error) {
    logger.error('Failed to start server', { error })
    process.exit(1)
  }
}

startServer()

export default app
