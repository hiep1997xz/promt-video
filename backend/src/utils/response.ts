import { Response } from 'express'

export interface ApiResponse<T> {
  data: T
  message?: string
}

export function success<T>(res: Response, data: T, message?: string): void {
  res.json({ data, message })
}

export function created<T>(res: Response, data: T, message?: string): void {
  res.status(201).json({ data, message })
}

export function noContent(res: Response): void {
  res.status(204).send()
}
