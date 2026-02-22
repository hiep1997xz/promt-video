import { query, queryOne } from '../config/database.js'
import { logger } from '../config/logger.js'
import type { BatchJob } from '../types/index.js'

export class BatchService {
  async findById(id: string): Promise<BatchJob | null> {
    return queryOne<BatchJob>('SELECT * FROM batch_jobs WHERE id = $1', [id])
  }

  async findAll(filters?: {
    type?: string
    status?: string
    limit?: number
    offset?: number
  }): Promise<BatchJob[]> {
    let sql = 'SELECT * FROM batch_jobs WHERE 1=1'
    const params: unknown[] = []
    let paramIndex = 1

    if (filters?.type) {
      sql += ` AND type = $${paramIndex++}`
      params.push(filters.type)
    }

    if (filters?.status) {
      sql += ` AND status = $${paramIndex++}`
      params.push(filters.status)
    }

    sql += ' ORDER BY created_at DESC'

    if (filters?.limit) {
      sql += ` LIMIT $${paramIndex++}`
      params.push(filters.limit)
    }

    if (filters?.offset) {
      sql += ` OFFSET $${paramIndex++}`
      params.push(filters.offset)
    }

    return query<BatchJob>(sql, params)
  }

  async updateStatus(
    id: string,
    status: 'pending' | 'processing' | 'completed' | 'failed' | 'completed_with_errors'
  ): Promise<BatchJob | null> {
    const completedAt =
      status === 'completed' || status === 'completed_with_errors' ? new Date() : null

    const result = await queryOne<BatchJob>(
      `UPDATE batch_jobs
       SET status = $1, completed_at = $2
       WHERE id = $3
       RETURNING *`,
      [status, completedAt, id]
    )

    if (result) {
      logger.info('Batch job status updated', { id, status })
    }

    return result
  }

  async updateProgress(
    id: string,
    completedItems: number,
    failedItems: number
  ): Promise<BatchJob | null> {
    return queryOne<BatchJob>(
      `UPDATE batch_jobs
       SET completed_items = $1, failed_items = $2
       WHERE id = $3
       RETURNING *`,
      [completedItems, failedItems, id]
    )
  }

  async delete(id: string): Promise<boolean> {
    const result = await query('DELETE FROM batch_jobs WHERE id = $1', [id])
    return (result as unknown as { rowCount: number }).rowCount > 0
  }

  async getStats(): Promise<{
    total: number
    byType: Record<string, number>
    byStatus: Record<string, number>
  }> {
    const totalResult = await query<{ count: string }>(
      'SELECT COUNT(*) as count FROM batch_jobs'
    )
    const total = parseInt(totalResult[0]?.count || '0')

    const typeResult = await query<{ type: string; count: string }>(
      'SELECT type, COUNT(*) as count FROM batch_jobs GROUP BY type'
    )
    const byType: Record<string, number> = {}
    for (const row of typeResult) {
      byType[row.type] = parseInt(row.count)
    }

    const statusResult = await query<{ status: string; count: string }>(
      'SELECT status, COUNT(*) as count FROM batch_jobs GROUP BY status'
    )
    const byStatus: Record<string, number> = {}
    for (const row of statusResult) {
      byStatus[row.status] = parseInt(row.count)
    }

    return { total, byType, byStatus }
  }

  async getActiveJobs(): Promise<BatchJob[]> {
    return query<BatchJob>(
      `SELECT * FROM batch_jobs
       WHERE status IN ('pending', 'processing')
       ORDER BY created_at ASC`
    )
  }
}

export const batchService = new BatchService()
