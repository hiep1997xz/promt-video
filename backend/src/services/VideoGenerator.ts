import { query, queryOne } from '../config/database.js'
import { logger } from '../config/logger.js'
import { videoQueue } from '../config/queue.js'
import { getHeyGenService } from './HeyGenService.js'
import type { Video, VideoGenerateInput, ScriptContent } from '../types/index.js'
import type { GeneratedScript } from '../types/index.js'

export class VideoGenerator {
  /**
   * Generate video from script (adds to queue)
   */
  async generate(input: VideoGenerateInput): Promise<Video> {
    // Fetch script
    const script = await queryOne<GeneratedScript>(
      'SELECT * FROM generated_scripts WHERE id = $1',
      [input.scriptId]
    )

    if (!script) {
      throw new Error('Script not found')
    }

    // Create video record with pending status
    const video = await queryOne<Video>(
      `INSERT INTO videos (script_id, video_type, status)
       VALUES ($1, $2, 'pending')
       RETURNING *`,
      [input.scriptId, input.videoType]
    )

    if (!video) {
      throw new Error('Failed to create video record')
    }

    // Add to queue for async processing
    await videoQueue.add(
      `video-${video.id}`,
      {
        videoId: video.id,
        scriptId: input.scriptId,
        videoType: input.videoType,
      },
      {
        priority: 1,
        attempts: 3,
      }
    )

    logger.info('Video generation queued', { videoId: video.id })

    return video
  }

  /**
   * Process video generation (called by queue worker)
   */
  async processVideoGeneration(
    videoId: string,
    scriptId: string,
    videoType: string
  ): Promise<void> {
    try {
      logger.info('Processing video generation', { videoId, scriptId, videoType })

      // Fetch script
      const script = await queryOne<GeneratedScript>(
        'SELECT * FROM generated_scripts WHERE id = $1',
        [scriptId]
      )

      if (!script) {
        throw new Error('Script not found')
      }

      const scriptContent = script.content as ScriptContent

      // Update status to processing
      await query(
        'UPDATE videos SET status = $1 WHERE id = $2',
        ['processing', videoId]
      )

      let videoUrl: string | null = null
      let heygenJobId: string | null = null
      let duration: number | null = null

      // Generate video based on type
      switch (videoType) {
        case 'avatar':
          const heyGenResult = await this.generateAvatarVideo(scriptContent)
          videoUrl = heyGenResult.videoUrl
          heygenJobId = heyGenResult.jobId
          duration = scriptContent.estimated_duration
          break

        case 'slideshow':
          const slideshowResult = await this.generateSlideshowVideo(scriptContent)
          videoUrl = slideshowResult.videoUrl
          duration = scriptContent.estimated_duration
          break

        case 'text-to-video':
          const textToVideoResult = await this.generateTextToVideo(scriptContent)
          videoUrl = textToVideoResult.videoUrl
          duration = scriptContent.estimated_duration
          break

        default:
          throw new Error(`Unknown video type: ${videoType}`)
      }

      // Update video record with success
      await query(
        `UPDATE videos
         SET video_url = $1, status = 'completed', heygen_job_id = $2, duration = $3
         WHERE id = $4`,
        [videoUrl, heygenJobId, duration, videoId]
      )

      logger.info('Video generation completed', { videoId, videoUrl })
    } catch (error) {
      logger.error('Video generation failed', { videoId, error })

      // Update video record with failed status
      await query(
        "UPDATE videos SET status = 'failed' WHERE id = $1",
        [videoId]
      )

      throw error
    }
  }

  /**
   * Generate avatar video using HeyGen
   */
  private async generateAvatarVideo(scriptContent: ScriptContent): Promise<{
    videoUrl: string
    jobId: string
  }> {
    const heyGenService = getHeyGenService()

    // Combine script parts into full text
    const fullText = `${scriptContent.hook}\n\n${scriptContent.body}\n\n${scriptContent.cta}`

    // Generate video
    const result = await heyGenService.generateAvatarVideo(fullText, {
      gender: 'female', // Default to female avatar, can be made configurable
    })

    // Wait for completion
    const { videoUrl } = await heyGenService.waitForVideoCompletion(result.videoId)

    return {
      videoUrl,
      jobId: result.videoId,
    }
  }

  /**
   * Generate slideshow video (placeholder)
   */
  private async generateSlideshowVideo(_scriptContent: ScriptContent): Promise<{
    videoUrl: string
  }> {
    // TODO: Implement slideshow generation using FFmpeg
    // For now, return a placeholder
    logger.warn('Slideshow generation not fully implemented')

    // Create a simple text-based video URL (placeholder)
    return {
      videoUrl: `https://placeholder-slideshow.video/${Date.now()}`,
    }
  }

  /**
   * Generate text-to-video (placeholder)
   */
  private async generateTextToVideo(_scriptContent: ScriptContent): Promise<{
    videoUrl: string
  }> {
    // TODO: Implement text-to-video using AI video generation APIs
    logger.warn('Text-to-video generation not fully implemented')

    return {
      videoUrl: `https://placeholder-ttv.video/${Date.now()}`,
    }
  }

  /**
   * Find video by ID
   */
  async findById(id: string): Promise<Video | null> {
    return queryOne<Video>('SELECT * FROM videos WHERE id = $1', [id])
  }

  /**
   * Find videos by script ID
   */
  async findByScriptId(scriptId: string): Promise<Video[]> {
    return query<Video>(
      'SELECT * FROM videos WHERE script_id = $1 ORDER BY created_at DESC',
      [scriptId]
    )
  }

  /**
   * List all videos with filters
   */
  async list(filters?: {
    status?: string
    videoType?: string
    limit?: number
    offset?: number
  }): Promise<Video[]> {
    let sql = 'SELECT * FROM videos WHERE 1=1'
    const params: unknown[] = []
    let paramIndex = 1

    if (filters?.status) {
      sql += ` AND status = $${paramIndex++}`
      params.push(filters.status)
    }

    if (filters?.videoType) {
      sql += ` AND video_type = $${paramIndex++}`
      params.push(filters.videoType)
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

    return query<Video>(sql, params)
  }

  /**
   * Delete video
   */
  async delete(id: string): Promise<boolean> {
    const result = await query('DELETE FROM videos WHERE id = $1', [id])
    return (result as unknown as { rowCount: number }).rowCount > 0
  }

  /**
   * Update video status
   */
  async updateStatus(
    id: string,
    status: 'pending' | 'processing' | 'completed' | 'failed',
    videoUrl?: string
  ): Promise<void> {
    const params: unknown[] = [status, id]
    let sql = 'UPDATE videos SET status = $1'

    if (videoUrl) {
      sql += ', video_url = $2'
      params.splice(1, 0, videoUrl)
      params.push(id)
    } else {
      sql += ' WHERE id = $2'
    }

    await query(sql, params)
  }

  /**
   * Get video statistics
   */
  async getStats(): Promise<{
    total: number
    byStatus: Record<string, number>
    byType: Record<string, number>
  }> {
    const totalResult = await query<{ count: string }>(
      'SELECT COUNT(*) as count FROM videos'
    )
    const total = parseInt(totalResult[0]?.count || '0')

    const statusResult = await query<{ status: string; count: string }>(
      'SELECT status, COUNT(*) as count FROM videos GROUP BY status'
    )
    const byStatus: Record<string, number> = {}
    for (const row of statusResult) {
      byStatus[row.status] = parseInt(row.count)
    }

    const typeResult = await query<{ video_type: string; count: string }>(
      'SELECT video_type, COUNT(*) as count FROM videos GROUP BY video_type'
    )
    const byType: Record<string, number> = {}
    for (const row of typeResult) {
      byType[row.video_type] = parseInt(row.count)
    }

    return { total, byStatus, byType }
  }
}

export const videoGenerator = new VideoGenerator()
