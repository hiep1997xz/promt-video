import { logger } from '../config/logger.js'
import { publishService, PublishJob } from './PublishService.js'
import { tikTokPublisher } from './TikTokPublisher.js'
import { facebookPublisher } from './FacebookPublisher.js'
import { shopeePublisher } from './ShopeePublisher.js'
import { videoGenerator } from './VideoGenerator.js'
import { Queue } from 'bullmq'

export interface SchedulePublishInput {
  videoId: string
  platform: 'tiktok' | 'facebook' | 'shopee'
  scheduledAt?: Date
  caption?: string
  hashtags?: string[]
}

/**
 * Publish Processor
 * Handles video publishing orchestration
 */
export class PublishProcessor {
  private publishQueue: Queue

  constructor() {
    this.publishQueue = new Queue('publish-processing', {
      connection: {
        host: 'localhost',
        port: 6379,
      },
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
      },
    })
  }

  /**
   * Publish video immediately
   */
  async publishNow(input: SchedulePublishInput): Promise<PublishJob> {
    // Create publish job
    const job = await publishService.create({
      videoId: input.videoId,
      platform: input.platform,
    })

    // Add to queue
    await this.publishQueue.add(
      'publish-video',
      {
        publishJobId: job.id,
        videoId: input.videoId,
        platform: input.platform,
        caption: input.caption,
        hashtags: input.hashtags,
      },
      {
        jobId: job.id,
        priority: 1,
      }
    )

    logger.info('Video publish job queued', { jobId: job.id, platform: input.platform })
    return job
  }

  /**
   * Schedule video for later publish
   */
  async schedulePublish(input: SchedulePublishInput): Promise<PublishJob> {
    if (!input.scheduledAt) {
      throw new Error('scheduledAt is required for scheduled publishing')
    }

    // Create publish job with scheduled time
    const job = await publishService.create({
      videoId: input.videoId,
      platform: input.platform,
      scheduledAt: input.scheduledAt,
    })

    // Add delayed job to queue
    const delay = input.scheduledAt.getTime() - Date.now()
    if (delay > 0) {
      await this.publishQueue.add(
        'publish-video',
        {
          publishJobId: job.id,
          videoId: input.videoId,
          platform: input.platform,
          caption: input.caption,
          hashtags: input.hashtags,
        },
        {
          jobId: job.id,
          delay,
        }
      )
    } else {
      // If scheduled time is in the past, publish immediately
      await this.publishQueue.add(
        'publish-video',
        {
          publishJobId: job.id,
          videoId: input.videoId,
          platform: input.platform,
          caption: input.caption,
          hashtags: input.hashtags,
        },
        {
          jobId: job.id,
        }
      )
    }

    logger.info('Video scheduled for publishing', {
      jobId: job.id,
      scheduledAt: input.scheduledAt,
    })
    return job
  }

  /**
   * Process publish job
   */
  async processPublishJob(data: {
    publishJobId: string
    videoId: string
    platform: string
    caption?: string
    hashtags?: string[]
  }): Promise<void> {
    const { publishJobId, videoId, platform, caption, hashtags } = data

    try {
      // Update job status to publishing
      await publishService.updateStatus(publishJobId, 'publishing')

      // Get video details
      const video = await videoGenerator.findById(videoId)
      if (!video || !video.video_url) {
        throw new Error('Video not found or not yet generated')
      }

      // Generate caption if not provided
      const finalCaption = caption || 'Check out this video!'

      let result

      // Publish based on platform
      switch (platform) {
        case 'tiktok':
          result = await tikTokPublisher.publishVideo({
            videoUrl: video.video_url,
            caption: finalCaption,
            hashtags,
          })
          break

        case 'facebook':
          result = await facebookPublisher.publishVideo(
            {
              videoUrl: video.video_url,
              caption: finalCaption,
              hashtags,
            },
            true // Publish as Reel
          )
          break

        case 'shopee':
          result = await shopeePublisher.publishVideo({
            videoUrl: video.video_url,
            caption: finalCaption,
          })
          break

        default:
          throw new Error(`Unsupported platform: ${platform}`)
      }

      // Update job based on result
      const postUrl = 'postUrl' in result ? result.postUrl : undefined
      const shareUrl = 'shareUrl' in result ? result.shareUrl : undefined

      if (result.success && (postUrl || shareUrl)) {
        await publishService.markCompleted(
          publishJobId,
          postUrl || shareUrl || ''
        )
        logger.info('Video published successfully', {
          publishJobId,
          platform,
          postUrl: postUrl || shareUrl,
        })
      } else {
        await publishService.markFailed(
          publishJobId,
          result.error || 'Unknown error'
        )
        logger.error('Video publish failed', {
          publishJobId,
          platform,
          error: result.error,
        })
      }
    } catch (error) {
      await publishService.markFailed(
        publishJobId,
        error instanceof Error ? error.message : 'Unknown error'
      )
      logger.error('Error processing publish job', {
        publishJobId,
        error,
      })
      throw error
    }
  }

  /**
   * Check and publish due scheduled jobs
   */
  async processScheduledJobs(): Promise<void> {
    const dueJobs = await publishService.findDueJobs()

    logger.info(`Processing ${dueJobs.length} due scheduled jobs`)

    for (const job of dueJobs) {
      await this.publishQueue.add(
        'publish-video',
        {
          publishJobId: job.id,
          videoId: job.videoId,
          platform: job.platform,
        },
        {
          jobId: job.id,
        }
      )
    }
  }

  /**
   * Cancel scheduled publish
   */
  async cancelPublish(publishJobId: string): Promise<boolean> {
    try {
      // Remove from queue
      await this.publishQueue.remove(publishJobId)

      // Delete from database
      await publishService.delete(publishJobId)

      logger.info('Publish job cancelled', { publishJobId })
      return true
    } catch (error) {
      logger.error('Failed to cancel publish job', { publishJobId, error })
      return false
    }
  }

  /**
   * Get queue stats
   */
  async getQueueStats(): Promise<{
    waiting: number
    active: number
    completed: number
    failed: number
    delayed: number
  }> {
    const [waiting, active, completed, failed, delayed] = await Promise.all([
      this.publishQueue.getWaitingCount(),
      this.publishQueue.getActiveCount(),
      this.publishQueue.getCompletedCount(),
      this.publishQueue.getFailedCount(),
      this.publishQueue.getDelayedCount(),
    ])

    return { waiting, active, completed, failed, delayed }
  }
}

export const publishProcessor = new PublishProcessor()
