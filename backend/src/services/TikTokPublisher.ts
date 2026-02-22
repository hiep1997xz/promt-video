import axios from 'axios'
import { logger } from '../config/logger.js'
import { env } from '../config/env.js'

export interface TikTokVideoUpload {
  videoUrl: string
  caption: string
  hashtags?: string[]
}

export interface TikTokPublishResult {
  success: boolean
  videoId?: string
  shareUrl?: string
  error?: string
}

/**
 * TikTok Publisher Service
 * Handles publishing videos to TikTok via TikTok API
 */
export class TikTokPublisher {
  private baseUrl = 'https://open.tiktokapis.com/v2'
  private apiKey: string
  private accessToken?: string

  constructor() {
    this.apiKey = env.TIKTOK_API_KEY || ''
    this.accessToken = env.TIKTOK_ACCESS_TOKEN
  }

  /**
   * Upload and publish video to TikTok
   */
  async publishVideo(data: TikTokVideoUpload): Promise<TikTokPublishResult> {
    try {
      if (!this.accessToken) {
        throw new Error('TikTok access token not configured')
      }

      // Step 1: Initialize video upload
      const initResponse = await axios.post(
        `${this.baseUrl}/video/upload/`,
        {
          video_url: data.videoUrl,
        },
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      )

      const videoId = initResponse.data.data.video_id

      // Step 2: Publish video with caption
      const publishResponse = await axios.post(
        `${this.baseUrl}/video/publish/`,
        {
          video_id: videoId,
          caption: this.formatCaption(data.caption, data.hashtags),
        },
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      )

      logger.info('TikTok video published successfully', { videoId })

      return {
        success: true,
        videoId: publishResponse.data.data.video_id,
        shareUrl: publishResponse.data.data.share_url,
      }
    } catch (error) {
      logger.error('Failed to publish video to TikTok', { error })

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }
    }
  }

  /**
   * Schedule video for later publish
   */
  async scheduleVideo(
    data: TikTokVideoUpload,
    publishAt: Date
  ): Promise<TikTokPublishResult> {
    try {
      if (!this.accessToken) {
        throw new Error('TikTok access token not configured')
      }

      const response = await axios.post(
        `${this.baseUrl}/video/schedule/`,
        {
          video_url: data.videoUrl,
          caption: this.formatCaption(data.caption, data.hashtags),
          publish_time: publishAt.toISOString(),
        },
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      )

      logger.info('TikTok video scheduled successfully', {
        videoId: response.data.data.video_id,
        publishAt,
      })

      return {
        success: true,
        videoId: response.data.data.video_id,
      }
    } catch (error) {
      logger.error('Failed to schedule video on TikTok', { error })

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }
    }
  }

  /**
   * Get video status
   */
  async getVideoStatus(videoId: string): Promise<{
    status: string
    shareUrl?: string
    views?: number
    likes?: number
  }> {
    try {
      if (!this.accessToken) {
        throw new Error('TikTok access token not configured')
      }

      const response = await axios.get(
        `${this.baseUrl}/video/${videoId}/`,
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
          },
        }
      )

      return {
        status: response.data.data.status,
        shareUrl: response.data.data.share_url,
        views: response.data.data.stats?.view_count,
        likes: response.data.data.stats?.like_count,
      }
    } catch (error) {
      logger.error('Failed to get TikTok video status', { error, videoId })
      return { status: 'unknown' }
    }
  }

  /**
   * Format caption with hashtags
   */
  private formatCaption(caption: string, hashtags?: string[]): string {
    if (!hashtags || hashtags.length === 0) {
      return caption
    }

    const hashtagString = hashtags.map((tag) =>
      tag.startsWith('#') ? tag : `#${tag}`
    ).join(' ')

    return `${caption}\n\n${hashtagString}`
  }

  /**
   * Validate TikTok API configuration
   */
  isConfigured(): boolean {
    return !!(this.apiKey && this.accessToken)
  }
}

export const tikTokPublisher = new TikTokPublisher()
