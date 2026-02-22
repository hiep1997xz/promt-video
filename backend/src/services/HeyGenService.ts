import axios from 'axios'
import { env } from '../config/env.js'
import { logger } from '../config/logger.js'
import type { ScriptContent } from '../types/index.js'

interface HeyGenAvatar {
  avatar_id: string
  avatar_name: string
  avatar_type: string
  preview_image_url: string
}

interface HeyGenVoice {
  voice_id: string
  voice_name: string
  language: string
  gender: string
}

interface HeyGenGenerateRequest {
  text: string
  avatar_id: string
  voice_id: string
  background?: string
  test?: boolean
}

interface HeyGenGenerateResponse {
  error: null | { code: string; message: string }
  data: {
    video_id: string
  }
}

interface HeyGenStatusResponse {
  error: null | { code: string; message: string }
  data: {
    status: 'processing' | 'completed' | 'failed'
    video_url?: string
    error?: string
  }
}

export class HeyGenService {
  private apiKey: string
  private apiUrl: string
  private client: ReturnType<typeof axios.create>

  // Default avatars for Vietnamese
  private readonly vietnameseAvatars = {
    female: ['Anna_public_3_20240108', 'jane_frontend_1_20240108', 'Santa_Claus_Grandpa_public'],
    male: ['Santa_Claus_Grandpa_public', 'Santa_Claus_public'],
  }

  // Default voices for Vietnamese
  private readonly vietnameseVoices = {
    female: ['2f5f64c5-db28-4949-af47-23fa9155a5ef', '3c866d74-db28-4959-a536-5faf0b20d823'],
    male: ['0aac5f67-db29-4c89-8c1d-3992653483d6', 'b5f40ccb1db4494091b8e36a21962120'],
  }

  constructor() {
    if (!env.HEYGEN_API_KEY) {
      throw new Error('HEYGEN_API_KEY is not set')
    }

    this.apiKey = env.HEYGEN_API_KEY
    this.apiUrl = env.HEYGEN_API_URL || 'https://api.heygen.com'

    this.client = axios.create({
      baseURL: this.apiUrl,
      headers: {
        'x-api-key': this.apiKey,
      },
      timeout: 30000,
    })
  }

  /**
   * Get available avatars
   */
  async getAvatars(): Promise<HeyGenAvatar[]> {
    try {
      const response = await this.client.get('/v1/avatars.all')
      logger.info('HeyGen avatars fetched')
      return response.data.data?.avatars || []
    } catch (error) {
      logger.error('Failed to fetch HeyGen avatars', { error })
      return []
    }
  }

  /**
   * Get available voices
   */
  async getVoices(): Promise<HeyGenVoice[]> {
    try {
      const response = await this.client.get('/v1/voices.all')
      logger.info('HeyGen voices fetched')
      return response.data.data?.voices || []
    } catch (error) {
      logger.error('Failed to fetch HeyGen voices', { error })
      return []
    }
  }

  /**
   * Generate avatar video from text
   */
  async generateAvatarVideo(
    text: string,
    options?: {
      avatarId?: string
      voiceId?: string
      gender?: 'male' | 'female'
    }
  ): Promise<{ videoId: string }> {
    try {
      // Use default avatar and voice if not provided
      const avatarId =
        options?.avatarId ||
        this.vietnameseAvatars[options?.gender || 'female'][0]
      const voiceId =
        options?.voiceId ||
        this.vietnameseVoices[options?.gender || 'female'][0]

      const payload: HeyGenGenerateRequest = {
        text: text.substring(0, 500), // HeyGen has text limits
        avatar_id: avatarId,
        voice_id: voiceId,
        test: false,
      }

      logger.info('Generating HeyGen video', { avatarId, voiceId, textLength: text.length })

      const response = await this.client.post<HeyGenGenerateResponse>(
        '/v1/streaming.create',
        payload
      )

      if (response.data.error) {
        throw new Error(`HeyGen error: ${response.data.error.message}`)
      }

      const videoId = response.data.data?.video_id
      if (!videoId) {
        throw new Error('No video ID returned from HeyGen')
      }

      logger.info('HeyGen video generation started', { videoId })
      return { videoId }
    } catch (error) {
      logger.error('Failed to generate HeyGen video', { error })
      throw new Error(
        `HeyGen API error: ${error instanceof Error ? error.message : 'Unknown error'}`
      )
    }
  }

  /**
   * Check video generation status
   */
  async checkVideoStatus(videoId: string): Promise<{
    status: 'processing' | 'completed' | 'failed'
    videoUrl?: string
    error?: string
  }> {
    try {
      const response = await this.client.get<HeyGenStatusResponse>(
        `/v1/streaming.status?video_id=${videoId}`
      )

      if (response.data.error) {
        throw new Error(`HeyGen error: ${response.data.error.message}`)
      }

      const data = response.data.data
      return {
        status: data.status,
        videoUrl: data.video_url,
        error: data.error,
      }
    } catch (error) {
      logger.error('Failed to check HeyGen video status', { videoId, error })
      throw new Error(
        `HeyGen status check error: ${error instanceof Error ? error.message : 'Unknown error'}`
      )
    }
  }

  /**
   * Wait for video to complete (polling)
   */
  async waitForVideoCompletion(
    videoId: string,
    options?: {
      maxWaitTime?: number // milliseconds
      pollInterval?: number // milliseconds
    }
  ): Promise<{ videoUrl: string; duration: number }> {
    const maxWaitTime = options?.maxWaitTime || 5 * 60 * 1000 // 5 minutes default
    const pollInterval = options?.pollInterval || 5000 // 5 seconds default
    const startTime = Date.now()

    while (Date.now() - startTime < maxWaitTime) {
      const status = await this.checkVideoStatus(videoId)

      if (status.status === 'completed' && status.videoUrl) {
        logger.info('HeyGen video completed', { videoId, videoUrl: status.videoUrl })
        return { videoUrl: status.videoUrl, duration: Date.now() - startTime }
      }

      if (status.status === 'failed') {
        throw new Error(`Video generation failed: ${status.error || 'Unknown error'}`)
      }

      // Wait before polling again
      await new Promise((resolve) => setTimeout(resolve, pollInterval))
    }

    throw new Error('Video generation timed out')
  }

  /**
   * Generate slideshow video (placeholder for future implementation)
   */
  async generateSlideshowVideo(
    _images: string[],
    _scriptContent: ScriptContent,
    _options?: {
      durationPerSlide?: number
      transition?: 'fade' | 'slide' | 'zoom'
    }
  ): Promise<{ videoId: string }> {
    // TODO: Implement slideshow generation using FFmpeg or similar
    // For now, we'll create a placeholder
    logger.info('Slideshow generation not yet implemented, using placeholder')
    throw new Error('Slideshow generation is not yet implemented')
  }

  /**
   * Generate text-to-video (placeholder for future implementation)
   */
  async generateTextToVideo(
    _scriptContent: ScriptContent,
    _options?: {
      style?: 'cinematic' | 'minimal' | 'dynamic'
    }
  ): Promise<{ videoId: string }> {
    // TODO: Implement text-to-video using AI video generation APIs
    logger.info('Text-to-video generation not yet implemented, using placeholder')
    throw new Error('Text-to-video generation is not yet implemented')
  }

  /**
   * Validate API key and connection
   */
  async validateConnection(): Promise<boolean> {
    try {
      await this.getAvatars()
      return true
    } catch {
      return false
    }
  }
}

// Singleton instance
let heygenService: HeyGenService | null = null

export function getHeyGenService(): HeyGenService {
  if (!heygenService) {
    heygenService = new HeyGenService()
  }
  return heygenService
}
