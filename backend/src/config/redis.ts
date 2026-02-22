import Redis from 'ioredis'
import { env } from './env.js'

export const redis = new Redis(env.REDIS_URL)

redis.on('error', (err) => {
  console.error('Redis error:', err)
})

redis.on('connect', () => {
  console.log('✅ Redis connected')
})

redis.on('disconnect', () => {
  console.log('⚠️ Redis disconnected')
})
