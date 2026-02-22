import axios from 'axios'
import { logger } from '../config/logger.js'
import { env } from '../config/env.js'

export interface FacebookVideoUpload {
  videoUrl: string
  caption: string
  hashtags?: string[]
  pageId?: string
}

export interface FacebookPublishResult {
  success: boolean
  videoId?: string
  postUrl?: string
  error?: string
}

/**
 * Facebook Publisher Service
 * Handles publishing videos to Facebook via Graph API
 */
export class FacebookPublisher {
  private graphUrl = 'https://graph.facebook.com/v18.0'
  private appId: string
  private appSecret: string
  private pageAccessToken?: string

  constructor() {
    this.appId = env.FACEBOOK_APP_ID || ''
    this.appSecret = env.FACEBOOK_APP_SECRET || ''
    this.pageAccessToken = env.FACEBOOK_PAGE_ACCESS_TOKEN
  }

  /**
   * Upload and publish video to Facebook (Reels or regular post)
   */
  async publishVideo(
    data: FacebookVideoUpload,
    isReel: boolean = false
  ): Promise<FacebookPublishResult> {
    try {
      if (!this.pageAccessToken) {
        throw new Error('Facebook page access token not configured')
      }

      const pageId = data.pageId || env.FACEBOOK_PAGE_ID
      if (!pageId) {
        throw new Error('Facebook page ID not configured')
      }

      // Step 1: Start video upload session
      const startResponse = await axios.post(
        `${this.graphUrl}/${pageId}/videos`,
        {
          upload_phase: 'start',
          file_url: data.videoUrl,
        },
        {
          headers: {
            'Authorization': `Bearer ${this.pageAccessToken}`,
          },
        }
      )

      const videoId = startResponse.data.id

      // Step 2: Publish with caption
      const endpoint = isReel ? 'video_reels' : 'videos'
      const publishResponse = await axios.post(
        `${this.graphUrl}/${pageId}/${endpoint}`,
        {
          video_id: videoId,
          description: this.formatCaption(data.caption, data.hashtags),
          published: true,
        },
        {
          headers: {
            'Authorization': `Bearer ${this.pageAccessToken}`,
          },
        }
      )

      const postId = publishResponse.data.id
      const postUrl = `https://www.facebook.com/${postId}`

      logger.info('Facebook video published successfully', {
        videoId,
        postId,
        isReel,
      })

      return {
        success: true,
        videoId,
        postUrl,
      }
    } catch (error) {
      logger.error('Failed to publish video to Facebook', { error })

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
    data: FacebookVideoUpload,
    publishAt: Date,
    isReel: boolean = false
  ): Promise<FacebookPublishResult> {
    try {
      if (!this.pageAccessToken) {
        throw new Error('Facebook page access token not configured')
      }

      const pageId = data.pageId || env.FACEBOOK_PAGE_ID
      if (!pageId) {
        throw new Error('Facebook page ID not configured')
      }

      const endpoint = isReel ? 'video_reels' : 'videos'
      const response = await axios.post(
        `${this.graphUrl}/${pageId}/${endpoint}`,
        {
          file_url: data.videoUrl,
          description: this.formatCaption(data.caption, data.hashtags),
          published: false,
          scheduled_publish_time: Math.floor(publishAt.getTime() / 1000),
        },
        {
          headers: {
            'Authorization': `Bearer ${this.pageAccessToken}`,
          },
        }
      )

      logger.info('Facebook video scheduled successfully', {
        videoId: response.data.id,
        publishAt,
        isReel,
      })

      return {
        success: true,
        videoId: response.data.id,
      }
    } catch (error) {
      logger.error('Failed to schedule video on Facebook', { error })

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
    postUrl?: string
    views?: number
    likes?: number
  }> {
    try {
      if (!this.pageAccessToken) {
        throw new Error('Facebook page access token not configured')
      }

      const response = await axios.get(
        `${this.graphUrl}/${videoId}`,
        {
          params: {
            fields: 'status,permalink_url,views_summary,likes_summary',
          },
          headers: {
            'Authorization': `Bearer ${this.pageAccessToken}`,
          },
        }
      )

      return {
        status: response.data.status?.video_status || 'unknown',
        postUrl: response.data.permalink_url,
        views: response.data.views_summary?.total_count,
        likes: response.data.likes_summary?.total_count,
      }
    } catch (error) {
      logger.error('Failed to get Facebook video status', { error, videoId })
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
   * Validate Facebook API configuration
   */
  isConfigured(): boolean {
    return !!(
      this.appId &&
      this.appSecret &&
      this.pageAccessToken
    )
  }
}

export const facebookPublisher = new FacebookPublisher()
