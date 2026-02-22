import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import request from 'supertest'
import express from 'express'
import analyticsRouter from '../../src/routes/analytics'
import { analyticsService } from '../../src/services/AnalyticsService'

// Mock analytics service
vi.mock('../../src/services/AnalyticsService')

describe('Analytics API Integration Tests', () => {
  let app: express.Application

  beforeAll(() => {
    app = express()
    app.use(express.json())
    app.use('/api/analytics', analyticsRouter)
  })

  describe('GET /api/analytics/overview', () => {
    it('should return overall statistics', async () => {
      const mockStats = {
        totalVideos: 10,
        totalViews: 10000,
        totalLikes: 1000,
        totalShares: 100,
        totalComments: 50,
        totalClicks: 500,
        totalConversions: 20,
        totalRevenue: 1000,
        averageEngagementRate: 11.5,
        topPerformingPlatform: 'tiktok',
      }

      vi.mocked(analyticsService.getOverallStats).mockResolvedValue(mockStats)

      const response = await request(app)
        .get('/api/analytics/overview')
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data).toEqual(mockStats)
    })

    it('should handle service errors', async () => {
      vi.mocked(analyticsService.getOverallStats).mockRejectedValue(
        new Error('Database error')
      )

      const response = await request(app)
        .get('/api/analytics/overview')
        .expect(500)

      expect(response.body.success).toBe(false)
      expect(response.body.error).toBe('Database error')
    })
  })

  describe('GET /api/analytics/videos', () => {
    it('should return all video analytics', async () => {
      const mockAnalytics = [
        {
          videoId: 'video-1',
          videoType: 'avatar',
          totalViews: 1000,
          totalLikes: 100,
          totalShares: 10,
          totalComments: 5,
          totalClicks: 50,
          totalConversions: 2,
          totalRevenue: 100,
          averageEngagementRate: 11.5,
        },
      ]

      vi.mocked(analyticsService.getAllVideoAnalytics).mockResolvedValue(
        mockAnalytics as any
      )

      const response = await request(app)
        .get('/api/analytics/videos')
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data).toEqual(mockAnalytics)
    })
  })

  describe('GET /api/analytics/videos/:videoId', () => {
    it('should return analytics for specific video', async () => {
      const mockAnalytics = {
        videoId: 'video-1',
        videoType: 'avatar',
        totalViews: 1000,
        totalLikes: 100,
        totalShares: 10,
        totalComments: 5,
        totalClicks: 50,
        totalConversions: 2,
        totalRevenue: 100,
        averageEngagementRate: 11.5,
      }

      vi.mocked(analyticsService.getVideoAnalytics).mockResolvedValue(
        mockAnalytics as any
      )

      const response = await request(app)
        .get('/api/analytics/videos/video-1')
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data).toEqual(mockAnalytics)
    })

    it('should return 404 when video not found', async () => {
      vi.mocked(analyticsService.getVideoAnalytics).mockResolvedValue(null)

      const response = await request(app)
        .get('/api/analytics/videos/non-existent')
        .expect(404)

      expect(response.body.success).toBe(false)
      expect(response.body.error).toBe('Video analytics not found')
    })
  })

  describe('GET /api/analytics/platforms', () => {
    it('should return platform analytics', async () => {
      const mockPlatformAnalytics = [
        {
          platform: 'tiktok',
          totalVideos: 5,
          totalViews: 5000,
          totalLikes: 500,
          totalShares: 50,
          totalComments: 25,
          totalClicks: 250,
          totalConversions: 10,
          totalRevenue: 500,
          averageEngagementRate: 11.5,
        },
        {
          platform: 'facebook',
          totalVideos: 5,
          totalViews: 5000,
          totalLikes: 500,
          totalShares: 50,
          totalComments: 25,
          totalClicks: 250,
          totalConversions: 10,
          totalRevenue: 500,
          averageEngagementRate: 11.5,
        },
      ]

      vi.mocked(analyticsService.getPlatformAnalytics).mockResolvedValue(
        mockPlatformAnalytics as any
      )

      const response = await request(app)
        .get('/api/analytics/platforms')
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data).toEqual(mockPlatformAnalytics)
    })
  })

  describe('GET /api/analytics/timeseries', () => {
    it('should return time series data with default days', async () => {
      const mockTimeSeries = [
        {
          date: '2025-02-01',
          views: 1000,
          likes: 100,
          shares: 10,
          comments: 5,
          clicks: 50,
          conversions: 2,
          revenue: 100,
        },
      ]

      vi.mocked(analyticsService.getTimeSeries).mockResolvedValue(
        mockTimeSeries as any
      )

      const response = await request(app)
        .get('/api/analytics/timeseries')
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(analyticsService.getTimeSeries).toHaveBeenCalledWith(undefined, 30)
    })

    it('should return time series data with custom days', async () => {
      const mockTimeSeries = []

      vi.mocked(analyticsService.getTimeSeries).mockResolvedValue(
        mockTimeSeries as any
      )

      const response = await request(app)
        .get('/api/analytics/timeseries?days=14')
        .expect(200)

      expect(analyticsService.getTimeSeries).toHaveBeenCalledWith(undefined, 14)
    })

    it('should return time series data for specific video', async () => {
      const mockTimeSeries = []

      vi.mocked(analyticsService.getTimeSeries).mockResolvedValue(
        mockTimeSeries as any
      )

      const response = await request(app)
        .get('/api/analytics/timeseries?videoId=video-1&days=7')
        .expect(200)

      expect(analyticsService.getTimeSeries).toHaveBeenCalledWith('video-1', 7)
    })
  })

  describe('POST /api/analytics/record', () => {
    it('should record new analytics data', async () => {
      const newAnalytics = {
        id: 'new-id',
        videoId: 'video-1',
        platform: 'tiktok',
        views: 1000,
        likes: 100,
        shares: 10,
        comments: 5,
        clicks: 50,
        conversions: 2,
        revenue: 100,
        recordedAt: new Date(),
      }

      vi.mocked(analyticsService.record).mockResolvedValue(
        newAnalytics as any
      )

      const response = await request(app)
        .post('/api/analytics/record')
        .send({
          videoId: 'video-1',
          platform: 'tiktok',
          views: 1000,
          likes: 100,
        })
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data).toHaveProperty('id')
    })

    it('should validate required fields', async () => {
      const response = await request(app)
        .post('/api/analytics/record')
        .send({
          videoId: 'invalid-uuid',
          platform: 'invalid-platform',
        })
        .expect(400)

      expect(response.body.success).toBe(false)
      expect(response.body.error).toBe('Validation error')
    })
  })

  describe('PUT /api/analytics/videos/:videoId', () => {
    it('should update video analytics', async () => {
      vi.mocked(analyticsService.updateVideoAnalytics).mockResolvedValue(
        undefined
      )

      const response = await request(app)
        .put('/api/analytics/videos/video-1')
        .send({
          platform: 'tiktok',
          views: 2000,
          likes: 200,
        })
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(analyticsService.updateVideoAnalytics).toHaveBeenCalledWith(
        'video-1',
        'tiktok',
        { views: 2000, likes: 200 }
      )
    })

    it('should validate platform', async () => {
      const response = await request(app)
        .put('/api/analytics/videos/video-1')
        .send({
          platform: 'invalid-platform',
          views: 2000,
        })
        .expect(400)

      expect(response.body.success).toBe(false)
    })
  })

  describe('DELETE /api/analytics/videos/:videoId', () => {
    it('should delete video analytics', async () => {
      vi.mocked(analyticsService.deleteVideoAnalytics).mockResolvedValue(true)

      const response = await request(app)
        .delete('/api/analytics/videos/video-1')
        .expect(200)

      expect(response.body.success).toBe(true)
    })

    it('should return 404 when analytics not found', async () => {
      vi.mocked(analyticsService.deleteVideoAnalytics).mockResolvedValue(false)

      const response = await request(app)
        .delete('/api/analytics/videos/non-existent')
        .expect(404)

      expect(response.body.success).toBe(false)
    })
  })
})
