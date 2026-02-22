import { Router } from 'express'
import { success } from '../utils/response.js'
import { pool } from '../config/database.js'
import { redis } from '../config/redis.js'

const router = Router()

router.get('/health', async (_req, res) => {
  const checks = {
    server: 'ok',
    database: 'unknown',
    redis: 'unknown',
  }

  // Check database
  try {
    await pool.query('SELECT 1')
    checks.database = 'ok'
  } catch (error) {
    checks.database = 'error'
    console.error('Database health check failed:', error)
  }

  // Check redis
  try {
    await redis.ping()
    checks.redis = 'ok'
  } catch (error) {
    checks.redis = 'error'
    console.error('Redis health check failed:', error)
  }

  const isHealthy = Object.values(checks).every((status) => status === 'ok')
  const statusCode = isHealthy ? 200 : 503

  res.status(statusCode).json({
    status: isHealthy ? 'healthy' : 'unhealthy',
    checks,
    timestamp: new Date().toISOString(),
  })
})

router.get('/health/ready', async (_req, res) => {
  try {
    await pool.query('SELECT 1')
    await redis.ping()
    success(res, { status: 'ready' }, 'Service is ready')
  } catch (error) {
    res.status(503).json({
      error: 'Service Unavailable',
      message: 'Database or Redis is not ready',
    })
  }
})

export default router
