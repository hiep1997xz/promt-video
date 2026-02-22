import { Request, Response, NextFunction } from 'express'
import { logger } from '../config/logger.js'

export interface AppError extends Error {
  statusCode?: number
  details?: unknown
}

export function errorHandler(
  err: AppError,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  const statusCode = err.statusCode || 500
  const message = err.message || 'Internal Server Error'

  logger.error('Error occurred', {
    message,
    statusCode,
    stack: err.stack,
    details: err.details,
  })

  res.status(statusCode).json({
    error: err.name || 'Error',
    message,
    ...(process.env.NODE_ENV === 'development' && {
      stack: err.stack,
      details: err.details,
    }),
  })
}

export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json({
    error: 'Not Found',
    message: 'The requested resource was not found',
  })
}
