import { Request, Response, NextFunction } from 'express'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'

/**
 * Rate limiting middleware
 */
export const rateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: {
    success: false,
    error: 'Too many requests from this IP, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
})

/**
 * Stricter rate limit for sensitive operations
 */
export const strictRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: {
    success: false,
    error: 'Too many attempts, please try again later.',
  },
})

/**
 * Sanitize user input to prevent XSS
 */
export function sanitizeInput(input: string): string {
  return input
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;')
}

/**
 * Validate UUID format
 */
export function isValidUUID(uuid: string): boolean {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  return uuidRegex.test(uuid)
}

/**
 * Check if request comes from authenticated source
 * For now, this is a placeholder. In production, implement proper auth
 */
export function authenticateRequest(_req: Request, res: Response, next: NextFunction) {
  // TODO: Implement proper authentication
  // For now, just check for API key in header
  const apiKey = _req.headers['x-api-key']

  if (!apiKey) {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized - API key required',
    })
  }

  // Validate API key (implement proper validation)
  const key = Array.isArray(apiKey) ? apiKey[0] : apiKey
  if (key !== process.env.API_KEY && !key.startsWith('sk_test_')) {
    return res.status(403).json({
      success: false,
      error: 'Forbidden - Invalid API key',
    })
  }

  next()
}

/**
 * Validate content type for POST/PUT requests
 */
export function validateContentType(req: Request, res: Response, next: NextFunction) {
  if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
    const contentType = req.headers['content-type']

    if (!contentType || !contentType.includes('application/json')) {
      return res.status(415).json({
        success: false,
        error: 'Unsupported Media Type - Content-Type must be application/json',
      })
    }
  }

  next()
}

/**
 * Security headers middleware
 */
export function securityHeaders(_req: Request, res: Response, next: NextFunction) {
  // Prevent clickjacking
  res.setHeader('X-Frame-Options', 'DENY')

  // Prevent MIME type sniffing
  res.setHeader('X-Content-Type-Options', 'nosniff')

  // Enable XSS filter
  res.setHeader('X-XSS-Protection', '1; mode=block')

  // Restrict referrer info
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')

  // Content Security Policy (basic)
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:;"
  )

  // HSTS (only in production with HTTPS)
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
  }

  next()
}

/**
 * Input validation middleware using Zod schema
 */
export function validateInput<T>(schema: z.ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      req.body = schema.parse(req.body)
      next()
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          error: 'Validation error',
          details: error.errors,
        })
      }
      return res.status(400).json({
        success: false,
        error: 'Invalid input',
      })
    }
  }
}

/**
 * SQL injection prevention check
 */
export function preventSQLInjection(req: Request, res: Response, next: NextFunction) {
  const sqlPatterns = [
    /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\b)/gi,
    /(--)|(;)|(\|)|(\*)/g,
  ]

  const checkString = (str: string): boolean => {
    return sqlPatterns.some((pattern) => pattern.test(str))
  }

  const checkObject = (obj: any): boolean => {
    if (typeof obj === 'string') {
      return checkString(obj)
    }
    if (Array.isArray(obj)) {
      return obj.some((item) => checkObject(item))
    }
    if (obj && typeof obj === 'object') {
      return Object.values(obj).some((value) => checkObject(value))
    }
    return false
  }

  // Check body, query, and params
  if (checkObject(req.body) || checkObject(req.query) || checkObject(req.params)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid input - potential SQL injection detected',
    })
  }

  next()
}
