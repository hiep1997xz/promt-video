import { query, queryOne } from '../config/database.js'
import { logger } from '../config/logger.js'

export interface PublishJob {
  id: string
  videoId: string
  platform: 'tiktok' | 'facebook' | 'shopee'
  status: 'pending' | 'publishing' | 'completed' | 'failed'
  scheduledAt?: Date
  postedAt?: Date
  postUrl?: string
  errorMessage?: string
  createdAt: Date
  updatedAt: Date
}

export interface CreatePublishJobInput {
  videoId: string
  platform: 'tiktok' | 'facebook' | 'shopee'
  scheduledAt?: Date
}

/**
 * Publish Service
 * Manages publish jobs and scheduling
 */
export class PublishService {
  constructor() {}

  /**
   * Initialize publish_jobs table
   */
  async init(): Promise<void> {
    const schema = `
      CREATE TABLE IF NOT EXISTS publish_jobs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        video_id UUID NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
        platform VARCHAR(50) NOT NULL CHECK (platform IN ('tiktok', 'facebook', 'shopee')),
        status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'publishing', 'completed', 'failed')),
        scheduled_at TIMESTAMP,
        posted_at TIMESTAMP,
        post_url TEXT,
        error_message TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_publish_jobs_video ON publish_jobs(video_id);
      CREATE INDEX IF NOT EXISTS idx_publish_jobs_status ON publish_jobs(status);
      CREATE INDEX IF NOT EXISTS idx_publish_jobs_platform ON publish_jobs(platform);
      CREATE INDEX IF NOT EXISTS idx_publish_jobs_scheduled ON publish_jobs(scheduled_at) WHERE scheduled_at IS NOT NULL;

      CREATE OR REPLACE FUNCTION update_publish_jobs_updated_at()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = NOW();
        RETURN NEW;
      END;
      $$ language plpgsql;

      DROP TRIGGER IF EXISTS publish_jobs_updated_at ON publish_jobs;
      CREATE TRIGGER publish_jobs_updated_at
        BEFORE UPDATE ON publish_jobs
        FOR EACH ROW
        EXECUTE FUNCTION update_publish_jobs_updated_at();
    `

    await query(schema)
    logger.info('Publish jobs table initialized')
  }

  /**
   * Create publish job
   */
  async create(input: CreatePublishJobInput): Promise<PublishJob> {
    const result = await queryOne<PublishJob>(
      `INSERT INTO publish_jobs (video_id, platform, scheduled_at)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [input.videoId, input.platform, input.scheduledAt || null]
    )

    if (!result) {
      throw new Error('Failed to create publish job')
    }

    logger.info('Publish job created', { id: result.id })
    return result
  }

  /**
   * Find publish job by ID
   */
  async findById(id: string): Promise<PublishJob | null> {
    return queryOne<PublishJob>('SELECT * FROM publish_jobs WHERE id = $1', [id])
  }

  /**
   * Find all publish jobs with optional filters
   */
  async findAll(filters?: {
    videoId?: string
    platform?: string
    status?: string
    scheduled?: boolean
  }): Promise<PublishJob[]> {
    let sql = 'SELECT * FROM publish_jobs WHERE 1=1'
    const params: unknown[] = []
    let paramIndex = 1

    if (filters?.videoId) {
      sql += ` AND video_id = $${paramIndex++}`
      params.push(filters.videoId)
    }

    if (filters?.platform) {
      sql += ` AND platform = $${paramIndex++}`
      params.push(filters.platform)
    }

    if (filters?.status) {
      sql += ` AND status = $${paramIndex++}`
      params.push(filters.status)
    }

    if (filters?.scheduled !== undefined) {
      if (filters.scheduled) {
        sql += ` AND scheduled_at IS NOT NULL`
      } else {
        sql += ` AND scheduled_at IS NULL`
      }
    }

    sql += ' ORDER BY created_at DESC'

    return query<PublishJob>(sql, params)
  }

  /**
   * Find scheduled jobs that are due
   */
  async findDueJobs(): Promise<PublishJob[]> {
    return query<PublishJob>(
      `SELECT * FROM publish_jobs
       WHERE status = 'pending'
         AND scheduled_at IS NOT NULL
         AND scheduled_at <= NOW()
       ORDER BY scheduled_at ASC`
    )
  }

  /**
   * Update publish job status
   */
  async updateStatus(
    id: string,
    status: 'pending' | 'publishing' | 'completed' | 'failed'
  ): Promise<PublishJob | null> {
    return queryOne<PublishJob>(
      `UPDATE publish_jobs SET status = $1 WHERE id = $2 RETURNING *`,
      [status, id]
    )
  }

  /**
   * Mark job as completed with post URL
   */
  async markCompleted(id: string, postUrl: string): Promise<PublishJob | null> {
    return queryOne<PublishJob>(
      `UPDATE publish_jobs
       SET status = 'completed', post_url = $1, posted_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [postUrl, id]
    )
  }

  /**
   * Mark job as failed with error message
   */
  async markFailed(id: string, errorMessage: string): Promise<PublishJob | null> {
    return queryOne<PublishJob>(
      `UPDATE publish_jobs
       SET status = 'failed', error_message = $1
       WHERE id = $2
       RETURNING *`,
      [errorMessage, id]
    )
  }

  /**
   * Delete publish job
   */
  async delete(id: string): Promise<boolean> {
    const result = await query('DELETE FROM publish_jobs WHERE id = $1 RETURNING id', [id])
    return (result as unknown as { rowCount: number }).rowCount > 0
  }

  /**
   * Get statistics
   */
  async getStats(): Promise<{
    total: number
    byStatus: Record<string, number>
    byPlatform: Record<string, number>
    scheduled: number
  }> {
    const result = await query<{
      total: string
      pending: string
      publishing: string
      completed: string
      failed: string
      tiktok: string
      facebook: string
      shopee: string
      scheduled: string
    }>(
      `SELECT
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE status = 'pending') as pending,
        COUNT(*) FILTER (WHERE status = 'publishing') as publishing,
        COUNT(*) FILTER (WHERE status = 'completed') as completed,
        COUNT(*) FILTER (WHERE status = 'failed') as failed,
        COUNT(*) FILTER (WHERE platform = 'tiktok') as tiktok,
        COUNT(*) FILTER (WHERE platform = 'facebook') as facebook,
        COUNT(*) FILTER (WHERE platform = 'shopee') as shopee,
        COUNT(*) FILTER (WHERE scheduled_at IS NOT NULL) as scheduled
      FROM publish_jobs`
    )

    const row = result[0]

    return {
      total: parseInt(row.total),
      byStatus: {
        pending: parseInt(row.pending),
        publishing: parseInt(row.publishing),
        completed: parseInt(row.completed),
        failed: parseInt(row.failed),
      },
      byPlatform: {
        tiktok: parseInt(row.tiktok),
        facebook: parseInt(row.facebook),
        shopee: parseInt(row.shopee),
      },
      scheduled: parseInt(row.scheduled),
    }
  }

  /**
   * Find pending jobs
   */
  async findPendingJobs(platform?: string): Promise<PublishJob[]> {
    let sql = `SELECT * FROM publish_jobs
               WHERE status = 'pending' AND scheduled_at IS NULL`
    const params: unknown[] = []

    if (platform) {
      sql += ` AND platform = $1`
      params.push(platform)
    }

    sql += ' ORDER BY created_at ASC'

    return query<PublishJob>(sql, params)
  }
}

export const publishService = new PublishService()
