import { batchQueue } from '../config/queue.js'
import { query, queryOne } from '../config/database.js'
import { logger } from '../config/logger.js'
import { scriptGenerator } from './ScriptGenerator.js'
import { videoGenerator } from './VideoGenerator.js'
import type {
  BatchJob,
  BatchScriptsInput,
  BatchVideosInput,
  GeneratedScript,
  Video,
} from '../types/index.js'

export interface BatchProgress {
  totalItems: number
  completedItems: number
  failedItems: number
  status: 'pending' | 'processing' | 'completed' | 'failed'
}

export class BatchProcessor {
  /**
   * Batch generate scripts for multiple products
   */
  async batchGenerateScripts(input: BatchScriptsInput): Promise<BatchJob> {
    // Create batch job record
    const batchJob = await queryOne<BatchJob>(
      `INSERT INTO batch_jobs (type, product_ids, total_items, completed_items, failed_items, status)
       VALUES ($1, $2, $3, 0, 0, 'pending')
       RETURNING *`,
      ['script_generation', JSON.stringify(input.productIds), input.productIds.length]
    )

    if (!batchJob) {
      throw new Error('Failed to create batch job')
    }

    // Add to queue
    await batchQueue.add(
      `batch-scripts-${batchJob.id}`,
      {
        batchJobId: batchJob.id,
        type: 'script_generation',
        productIds: input.productIds,
        templateId: input.templateId,
        platform: input.platform,
        videoType: input.videoType,
      },
      {
        priority: 2,
      }
    )

    logger.info('Batch script generation queued', { batchJobId: batchJob.id })
    return batchJob
  }

  /**
   * Batch generate videos for multiple scripts
   */
  async batchGenerateVideos(input: BatchVideosInput): Promise<BatchJob> {
    // Create batch job record
    const batchJob = await queryOne<BatchJob>(
      `INSERT INTO batch_jobs (type, product_ids, total_items, completed_items, failed_items, status)
       VALUES ($1, $2, $3, 0, 0, 'pending')
       RETURNING *`,
      ['video_generation', JSON.stringify(input.scriptIds), input.scriptIds.length]
    )

    if (!batchJob) {
      throw new Error('Failed to create batch job')
    }

    // Add to queue
    await batchQueue.add(
      `batch-videos-${batchJob.id}`,
      {
        batchJobId: batchJob.id,
        type: 'video_generation',
        scriptIds: input.scriptIds,
        videoType: input.videoType,
      },
      {
        priority: 1, // Lower priority for videos
      }
    )

    logger.info('Batch video generation queued', { batchJobId: batchJob.id })
    return batchJob
  }

  /**
   * Process batch script generation (called by queue worker)
   */
  async processBatchScripts(
    batchJobId: string,
    productIds: string[],
    templateId: string,
    platform: string,
    videoType: string
  ): Promise<void> {
    logger.info('Processing batch script generation', { batchJobId, productIds })

    // Update status to processing
    await this.updateBatchJobStatus(batchJobId, 'processing')

    let completedItems = 0
    let failedItems = 0

    for (const productId of productIds) {
      try {
        // Generate script for this product
        await scriptGenerator.generate({
          productId,
          templateId,
          platform,
          videoType,
        })

        completedItems++

        // Update progress
        await this.updateBatchJobProgress(batchJobId, completedItems, failedItems)
      } catch (error) {
        failedItems++
        logger.error('Failed to generate script for product', {
          batchJobId,
          productId,
          error: error instanceof Error ? error.message : 'Unknown error',
        })

        // Update progress
        await this.updateBatchJobProgress(batchJobId, completedItems, failedItems)
      }
    }

    // Mark as completed
    const finalStatus = failedItems === 0 ? 'completed' : 'completed_with_errors'
    await this.updateBatchJobStatus(batchJobId, finalStatus)

    logger.info('Batch script generation completed', {
      batchJobId,
      completedItems,
      failedItems,
    })
  }

  /**
   * Process batch video generation (called by queue worker)
   */
  async processBatchVideos(
    batchJobId: string,
    scriptIds: string[],
    videoType: string
  ): Promise<void> {
    logger.info('Processing batch video generation', { batchJobId, scriptIds })

    // Update status to processing
    await this.updateBatchJobStatus(batchJobId, 'processing')

    let completedItems = 0
    let failedItems = 0

    for (const scriptId of scriptIds) {
      try {
        // Generate video for this script
        await videoGenerator.generate({
          scriptId,
          videoType,
        })

        completedItems++

        // Update progress
        await this.updateBatchJobProgress(batchJobId, completedItems, failedItems)
      } catch (error) {
        failedItems++
        logger.error('Failed to generate video for script', {
          batchJobId,
          scriptId,
          error: error instanceof Error ? error.message : 'Unknown error',
        })

        // Update progress
        await this.updateBatchJobProgress(batchJobId, completedItems, failedItems)
      }
    }

    // Mark as completed
    const finalStatus = failedItems === 0 ? 'completed' : 'completed_with_errors'
    await this.updateBatchJobStatus(batchJobId, finalStatus)

    logger.info('Batch video generation completed', {
      batchJobId,
      completedItems,
      failedItems,
    })
  }

  /**
   * Update batch job status
   */
  private async updateBatchJobStatus(
    id: string,
    status: 'pending' | 'processing' | 'completed' | 'failed' | 'completed_with_errors'
  ): Promise<void> {
    const completedAt = status === 'completed' || status === 'completed_with_errors'
      ? new Date()
      : null

    await query(
      'UPDATE batch_jobs SET status = $1, completed_at = $2 WHERE id = $3',
      [status, completedAt, id]
    )
  }

  /**
   * Update batch job progress
   */
  private async updateBatchJobProgress(
    id: string,
    completedItems: number,
    failedItems: number
  ): Promise<void> {
    await query(
      'UPDATE batch_jobs SET completed_items = $1, failed_items = $2 WHERE id = $3',
      [completedItems, failedItems, id]
    )
  }

  /**
   * Get generated scripts from a batch job
   */
  async getBatchScripts(batchJobId: string): Promise<{
    scripts: GeneratedScript[]
    progress: BatchProgress
  }> {
    // Get batch job
    const batchJob = await queryOne<BatchJob>(
      'SELECT * FROM batch_jobs WHERE id = $1',
      [batchJobId]
    )

    if (!batchJob) {
      throw new Error('Batch job not found')
    }

    const productIds = batchJob.product_ids as unknown as string[]

    // Get generated scripts for these products
    const scripts = await query<GeneratedScript>(
      `SELECT * FROM generated_scripts
       WHERE product_id = ANY($1)
       ORDER BY created_at DESC`,
      [productIds]
    )

    return {
      scripts,
      progress: {
        totalItems: batchJob.total_items,
        completedItems: batchJob.completed_items,
        failedItems: batchJob.failed_items,
        status: batchJob.status as BatchProgress['status'],
      },
    }
  }

  /**
   * Get generated videos from a batch job
   */
  async getBatchVideos(batchJobId: string): Promise<{
    videos: Video[]
    progress: BatchProgress
  }> {
    // Get batch job
    const batchJob = await queryOne<BatchJob>(
      'SELECT * FROM batch_jobs WHERE id = $1',
      [batchJobId]
    )

    if (!batchJob) {
      throw new Error('Batch job not found')
    }

    // Get videos created from scripts generated in this batch
    const productIds = batchJob.product_ids as unknown as string[]

    const videos = await query<Video>(
      `SELECT DISTINCT v.* FROM videos v
       INNER JOIN generated_scripts gs ON v.script_id = gs.id
       WHERE gs.product_id = ANY($1)
       ORDER BY v.created_at DESC`,
      [productIds]
    )

    return {
      videos,
      progress: {
        totalItems: batchJob.total_items,
        completedItems: batchJob.completed_items,
        failedItems: batchJob.failed_items,
        status: batchJob.status as BatchProgress['status'],
      },
    }
  }
}

export const batchProcessor = new BatchProcessor()
