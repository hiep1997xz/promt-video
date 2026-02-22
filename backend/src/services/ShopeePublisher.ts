import axios from 'axios'
import { logger } from '../config/logger.js'
import { env } from '../config/env.js'

export interface ShopeeVideoUpload {
  videoUrl: string
  caption: string
  productId?: string
  affiliateLink?: string
}

export interface ShopeePublishResult {
  success: boolean
  videoId?: string
  shareUrl?: string
  error?: string
}

/**
 * Shopee Publisher Service
 * Handles publishing videos to Shopee Video
 * Note: Shopee's API for video publishing may require additional setup
 */
export class ShopeePublisher {
  private baseUrl = 'https://partner.shopeemoblie.com/api/v1'
  private partnerId: string
  private partnerKey: string
  private accessToken?: string

  constructor() {
    this.partnerId = env.SHOPEE_PARTNER_ID || ''
    this.partnerKey = env.SHOPEE_PARTNER_KEY || ''
    this.accessToken = env.SHOPEE_ACCESS_TOKEN
  }

  /**
   * Upload and publish video to Shopee
   */
  async publishVideo(data: ShopeeVideoUpload): Promise<ShopeePublishResult> {
    try {
      if (!this.accessToken) {
        throw new Error('Shopee access token not configured')
      }

      // Shopee video upload requires specific authentication signature
      const timestamp = Math.floor(Date.now() / 1000)
      const signature = this.generateSignature(timestamp, '/api/v1/video/upload')

      const response = await axios.post(
        `${this.baseUrl}/video/upload`,
        {
          video_url: data.videoUrl,
          description: this.formatCaption(data),
          shop_id: env.SHOPEE_SHOP_ID,
          affiliate_link: data.affiliateLink,
          product_id: data.productId,
        },
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json',
            'X-SHOPPY-Timestamp': timestamp.toString(),
            'X-SHOPPY-Signature': signature,
          },
        }
      )

      const videoId = response.data.data.video_id
      const shareUrl = response.data.data.share_url

      logger.info('Shopee video published successfully', { videoId })

      return {
        success: true,
        videoId,
        shareUrl,
      }
    } catch (error) {
      logger.error('Failed to publish video to Shopee', { error })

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
    data: ShopeeVideoUpload,
    publishAt: Date
  ): Promise<ShopeePublishResult> {
    try {
      if (!this.accessToken) {
        throw new Error('Shopee access token not configured')
      }

      const timestamp = Math.floor(Date.now() / 1000)
      const signature = this.generateSignature(timestamp, '/api/v1/video/schedule')

      const response = await axios.post(
        `${this.baseUrl}/video/schedule`,
        {
          video_url: data.videoUrl,
          description: this.formatCaption(data),
          shop_id: env.SHOPEE_SHOP_ID,
          affiliate_link: data.affiliateLink,
          product_id: data.productId,
          scheduled_time: publishAt.toISOString(),
        },
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json',
            'X-SHOPPY-Timestamp': timestamp.toString(),
            'X-SHOPPY-Signature': signature,
          },
        }
      )

      logger.info('Shopee video scheduled successfully', {
        videoId: response.data.data.video_id,
        publishAt,
      })

      return {
        success: true,
        videoId: response.data.data.video_id,
      }
    } catch (error) {
      logger.error('Failed to schedule video on Shopee', { error })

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
  }> {
    try {
      if (!this.accessToken) {
        throw new Error('Shopee access token not configured')
      }

      const timestamp = Math.floor(Date.now() / 1000)
      const signature = this.generateSignature(timestamp, `/api/v1/video/${videoId}`)

      const response = await axios.get(
        `${this.baseUrl}/video/${videoId}`,
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'X-SHOPPY-Timestamp': timestamp.toString(),
            'X-SHOPPY-Signature': signature,
          },
        }
      )

      return {
        status: response.data.data.status,
        shareUrl: response.data.data.share_url,
        views: response.data.data.stats?.view_count,
      }
    } catch (error) {
      logger.error('Failed to get Shopee video status', { error, videoId })
      return { status: 'unknown' }
    }
  }

  /**
   * Format caption with affiliate link
   */
  private formatCaption(data: ShopeeVideoUpload): string {
    let caption = data.caption

    if (data.affiliateLink) {
      caption += `\n\n🔗 Mua ngay: ${data.affiliateLink}`
    }

    return caption
  }

  /**
   * Generate Shopee API signature
   */
  private generateSignature(timestamp: number, path: string): string {
    const crypto = require('crypto')
    const baseString = `${this.partnerId}${path}${timestamp}`
    return crypto
      .createHmac('sha256', this.partnerKey)
      .update(baseString)
      .digest('hex')
  }

  /**
   * Validate Shopee API configuration
   */
  isConfigured(): boolean {
    return !!(
      this.partnerId &&
      this.partnerKey &&
      this.accessToken
    )
  }
}

export const shopeePublisher = new ShopeePublisher()
