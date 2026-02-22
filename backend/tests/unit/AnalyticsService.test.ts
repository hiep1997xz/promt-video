import { describe, it, expect, beforeEach, vi } from 'vitest'
import { AnalyticsService } from '../../src/services/AnalyticsService'

describe('AnalyticsService', () => {
  let service: AnalyticsService

  beforeEach(() => {
    service = new AnalyticsService()
  })

  describe('init', () => {
    it('should initialize analytics tables', async () => {
      // Mock query function
      const mockQuery = vi.fn().mockResolvedValue([])
      vi.doMock('../../src/config/database', () => ({
        query: mockQuery,
      }))

      await service.init()
      expect(mockQuery).toHaveBeenCalled()
    })
  })

  describe('record', () => {
    it('should record analytics data', async () => {
      const mockData = {
        videoId: '123e4567-e89b-12d3-a456-426614174000',
        platform: 'tiktok',
        views: 1000,
        likes: 100,
        shares: 10,
        comments: 5,
        clicks: 50,
        conversions: 2,
        revenue: 100.5,
      }

      const mockQueryOne = vi.fn().mockResolvedValue({
        id: 'new-id',
        ...mockData,
        recordedAt: new Date(),
      })

      vi.doMock('../../src/config/database', () => ({
        query: vi.fn(),
        queryOne: mockQueryOne,
      }))

      const result = await service.record(mockData)
      expect(result).toHaveProperty('id')
      expect(result.videoId).toBe(mockData.videoId)
    })
  })

  describe('getOverallStats', () => {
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

      const mockQueryOne = vi.fn().mockResolvedValue({
        total_videos: '10',
        total_views: '10000',
        total_likes: '1000',
        total_shares: '100',
        total_comments: '50',
        total_clicks: '500',
        total_conversions: '20',
        total_revenue: '1000',
        top_platform: 'tiktok',
      })

      vi.doMock('../../src/config/database', () => ({
        query: vi.fn(),
        queryOne: mockQueryOne,
      }))

      const result = await service.getOverallStats()
      expect(result.totalVideos).toBe(10)
      expect(result.totalViews).toBe(10000)
      expect(result.topPerformingPlatform).toBe('tiktok')
    })

    it('should return zeros when no data available', async () => {
      const mockQueryOne = vi.fn().mockResolvedValue(null)

      vi.doMock('../../src/config/database', () => ({
        query: vi.fn(),
        queryOne: mockQueryOne,
      }))

      const result = await service.getOverallStats()
      expect(result.totalVideos).toBe(0)
      expect(result.totalViews).toBe(0)
      expect(result.topPerformingPlatform).toBe('N/A')
    })
  })

  describe('updateVideoAnalytics', () => {
    it('should update specific analytics fields', async () => {
      const mockQuery = vi.fn().mockResolvedValue([])

      vi.doMock('../../src/config/database', () => ({
        query: mockQuery,
        queryOne: vi.fn(),
      }))

      await service.updateVideoAnalytics('video-id', 'tiktok', {
        views: 2000,
        likes: 200,
      })

      expect(mockQuery).toHaveBeenCalled()
    })

    it('should not make query if no updates provided', async () => {
      const mockQuery = vi.fn()

      vi.doMock('../../src/config/database', () => ({
        query: mockQuery,
        queryOne: vi.fn(),
      }))

      await service.updateVideoAnalytics('video-id', 'tiktok', {})
      expect(mockQuery).not.toHaveBeenCalled()
    })
  })

  describe('deleteVideoAnalytics', () => {
    it('should delete analytics for a video', async () => {
      const mockQuery = vi.fn().mockResolvedValue({ rowCount: 1 })

      vi.doMock('../../src/config/database', () => ({
        query: mockQuery,
        queryOne: vi.fn(),
      }))

      const result = await service.deleteVideoAnalytics('video-id')
      expect(result).toBe(true)
    })

    it('should return false when video not found', async () => {
      const mockQuery = vi.fn().mockResolvedValue({ rowCount: 0 })

      vi.doMock('../../src/config/database', () => ({
        query: mockQuery,
        queryOne: vi.fn(),
      }))

      const result = await service.deleteVideoAnalytics('video-id')
      expect(result).toBe(false)
    })
  })
})
