import { Queue, Worker, QueueEvents } from 'bullmq'
import { env } from './env.js'
import { logger } from './logger.js'
import { videoGenerator } from '../services/VideoGenerator.js'
import { batchProcessor } from '../services/BatchProcessor.js'
import { publishProcessor } from '../services/PublishProcessor.js'

// Connection options for BullMQ
const connection = {
  host: 'localhost',
  port: 6379,
  maxRetriesPerRequest: null,
}

// Video generation queue
export const videoQueue = new Queue('video-generation', {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: {
      count: 100,
      age: 24 * 3600,
    },
    removeOnFail: {
      count: 5000,
    },
  },
})

// Batch processing queue
export const batchQueue = new Queue('batch-processing', {
  connection,
  defaultJobOptions: {
    attempts: 2,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
  },
})

// Video queue events
const videoQueueEvents = new QueueEvents('video-generation', { connection })

videoQueueEvents.on('waiting', ({ jobId }) => {
  logger.info(`Video job ${jobId} is waiting`)
})

videoQueueEvents.on('active', ({ jobId }) => {
  logger.info(`Video job ${jobId} is now active`)
})

videoQueueEvents.on('completed', ({ jobId, returnvalue }) => {
  logger.info(`Video job ${jobId} completed`, { returnvalue })
})

videoQueueEvents.on('failed', ({ jobId, failedReason }) => {
  logger.error(`Video job ${jobId} failed`, { failedReason })
})

// Batch queue events
const batchQueueEvents = new QueueEvents('batch-processing', { connection })

batchQueueEvents.on('completed', ({ jobId }) => {
  logger.info(`Batch job ${jobId} completed`)
})

batchQueueEvents.on('failed', ({ jobId, failedReason }) => {
  logger.error(`Batch job ${jobId} failed`, { failedReason })
})

// Publish queue events
const publishQueueEvents = new QueueEvents('publish-processing', { connection })

publishQueueEvents.on('completed', ({ jobId }) => {
  logger.info(`Publish job ${jobId} completed`)
})

publishQueueEvents.on('failed', ({ jobId, failedReason }) => {
  logger.error(`Publish job ${jobId} failed`, { failedReason })
})

// Initialize workers
export async function initWorkers() {
  // Video generation worker
  const videoWorker = new Worker(
    'video-generation',
    async (job) => {
      logger.info('Processing video job', { jobId: job.id, data: job.data })

      const { videoId, scriptId, videoType } = job.data

      // Process video generation
      await videoGenerator.processVideoGeneration(videoId, scriptId, videoType)

      return { success: true, jobId: job.id, videoId }
    },
    {
      connection,
      concurrency: env.VIDEO_QUEUE_CONCURRENCY,
    },
  )

  videoWorker.on('completed', (job) => {
    logger.info(`Video worker completed job ${job.id}`)
  })

  videoWorker.on('failed', (job, err) => {
    logger.error(`Video worker failed job ${job?.id}`, { error: err.message })
  })

  // Batch processing worker
  const batchWorker = new Worker(
    'batch-processing',
    async (job) => {
      logger.info('Processing batch job', { jobId: job.id, data: job.data })

      const { batchJobId, type, productIds, templateId, platform, videoType, scriptIds } =
        job.data

      // Process batch based on type
      if (type === 'script_generation') {
        await batchProcessor.processBatchScripts(
          batchJobId,
          productIds,
          templateId,
          platform,
          videoType
        )
      } else if (type === 'video_generation') {
        await batchProcessor.processBatchVideos(batchJobId, scriptIds, videoType)
      }

      return { success: true, jobId: job.id, batchJobId }
    },
    {
      connection,
      concurrency: env.QUEUE_CONCURRENCY,
    },
  )

  batchWorker.on('completed', (job) => {
    logger.info(`Batch worker completed job ${job.id}`)
  })

  batchWorker.on('failed', (job, err) => {
    logger.error(`Batch worker failed job ${job?.id}`, { error: err.message })
  })

  // Publish worker
  const publishWorker = new Worker(
    'publish-processing',
    async (job) => {
      logger.info('Processing publish job', { jobId: job.id, data: job.data })

      const { publishJobId, videoId, platform, caption, hashtags } = job.data

      // Process publish
      await publishProcessor.processPublishJob({
        publishJobId,
        videoId,
        platform,
        caption,
        hashtags,
      })

      return { success: true, jobId: job.id, publishJobId }
    },
    {
      connection,
      concurrency: 1, // Publish one at a time to avoid API rate limits
    }
  )

  publishWorker.on('completed', (job) => {
    logger.info(`Publish worker completed job ${job.id}`)
  })

  publishWorker.on('failed', (job, err) => {
    logger.error(`Publish worker failed job ${job?.id}`, { error: err.message })
  })

  logger.info('✅ Queue workers initialized')
}

// Cleanup function
export async function closeQueues() {
  await videoQueue.close()
  await batchQueue.close()
  logger.info('Queues closed')
}
