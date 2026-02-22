import { query, queryOne } from '../config/database.js'
import { logger } from '../config/logger.js'

export interface Analytics {
  id: string
  videoId: string
  platform: string
  views: number
  likes: number
  shares: number
  comments: number
  clicks: number
  conversions: number
  revenue: number | null
  recordedAt: Date
}

export interface VideoAnalytics {
  videoId: string
  videoType: string | null
  totalViews: number
  totalLikes: number
  totalShares: number
  totalComments: number
  totalClicks: number
  totalConversions: number
  totalRevenue: number
  averageEngagementRate: number
  latestRecord: Date
}

export interface ProductAnalytics {
  productId: string
  productName: string
  platform: string
  totalVideos: number
  totalViews: number
  totalClicks: number
  totalConversions: number
  totalRevenue: number
  conversionRate: number
  averageViewsPerVideo: number
}

export interface PlatformAnalytics {
  platform: string
  totalVideos: number
  totalViews: number
  totalLikes: number
  totalShares: number
  totalComments: number
  totalClicks: number
  totalConversions: number
  totalRevenue: number
  averageEngagementRate: number
}

/**
 * Analytics Service
 * Handles analytics data collection and aggregation
 */
export class AnalyticsService {
  constructor() {}

  /**
   * Initialize analytics tables
   */
  async init(): Promise<void> {
    const schema = `
      CREATE TABLE IF NOT EXISTS analytics (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        video_id UUID NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
        platform VARCHAR(50) NOT NULL,
        views INTEGER DEFAULT 0,
        likes INTEGER DEFAULT 0,
        shares INTEGER DEFAULT 0,
        comments INTEGER DEFAULT 0,
        clicks INTEGER DEFAULT 0,
        conversions INTEGER DEFAULT 0,
        revenue DECIMAL(10,2) DEFAULT 0,
        recorded_at TIMESTAMP DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_analytics_video ON analytics(video_id);
      CREATE INDEX IF NOT EXISTS idx_analytics_platform ON analytics(platform);
      CREATE INDEX IF NOT EXISTS idx_analytics_recorded_at ON analytics(recorded_at);

      -- Create a materialized view for video analytics summary
      CREATE MATERIALIZED VIEW IF NOT EXISTS video_analytics_summary AS
      SELECT
        v.id as video_id,
        v.video_type,
        COALESCE(SUM(a.views), 0) as total_views,
        COALESCE(SUM(a.likes), 0) as total_likes,
        COALESCE(SUM(a.shares), 0) as total_shares,
        COALESCE(SUM(a.comments), 0) as total_comments,
        COALESCE(SUM(a.clicks), 0) as total_clicks,
        COALESCE(SUM(a.conversions), 0) as total_conversions,
        COALESCE(SUM(a.revenue), 0) as total_revenue,
        COALESCE(MAX(a.recorded_at), v.created_at) as latest_record
      FROM videos v
      LEFT JOIN analytics a ON a.video_id = v.id
      GROUP BY v.id, v.video_type, v.created_at;

      CREATE UNIQUE INDEX IF NOT EXISTS idx_video_analytics_summary_video_id
        ON video_analytics_summary(video_id);

      -- Refresh function for materialized view
      CREATE OR REPLACE FUNCTION refresh_video_analytics()
      RETURNS void AS $$
      BEGIN
        REFRESH MATERIALIZED VIEW CONCURRENTLY video_analytics_summary;
      END;
      $$ LANGUAGE plpgsql;
    `

    await query(schema)
    logger.info('Analytics tables initialized')
  }

  /**
   * Record analytics data
   */
  async record(data: Omit<Analytics, 'id' | 'recordedAt'>): Promise<Analytics> {
    const result = await queryOne<Analytics>(
      `INSERT INTO analytics (video_id, platform, views, likes, shares, comments, clicks, conversions, revenue)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        data.videoId,
        data.platform,
        data.views,
        data.likes,
        data.shares,
        data.comments,
        data.clicks,
        data.conversions,
        data.revenue,
      ]
    )

    if (!result) {
      throw new Error('Failed to record analytics')
    }

    logger.info('Analytics recorded', { id: result.id })

    // Refresh materialized view in background
    this.refreshView().catch((err) =>
      logger.warn('Failed to refresh analytics view', { error: err })
    )

    return result
  }

  /**
   * Update analytics for a video
   */
  async updateVideoAnalytics(
    videoId: string,
    platform: string,
    updates: Partial<{
      views: number
      likes: number
      shares: number
      comments: number
      clicks: number
      conversions: number
      revenue: number
    }>
  ): Promise<void> {
    const fields: string[] = []
    const values: unknown[] = []
    let paramIndex = 1

    if (updates.views !== undefined) {
      fields.push(`views = $${paramIndex++}`)
      values.push(updates.views)
    }
    if (updates.likes !== undefined) {
      fields.push(`likes = $${paramIndex++}`)
      values.push(updates.likes)
    }
    if (updates.shares !== undefined) {
      fields.push(`shares = $${paramIndex++}`)
      values.push(updates.shares)
    }
    if (updates.comments !== undefined) {
      fields.push(`comments = $${paramIndex++}`)
      values.push(updates.comments)
    }
    if (updates.clicks !== undefined) {
      fields.push(`clicks = $${paramIndex++}`)
      values.push(updates.clicks)
    }
    if (updates.conversions !== undefined) {
      fields.push(`conversions = $${paramIndex++}`)
      values.push(updates.conversions)
    }
    if (updates.revenue !== undefined) {
      fields.push(`revenue = $${paramIndex++}`)
      values.push(updates.revenue)
    }

    if (fields.length === 0) return

    values.push(videoId, platform)

    await query(
      `UPDATE analytics
       SET ${fields.join(', ')}
       WHERE video_id = $${paramIndex++} AND platform = $${paramIndex++}
       RETURNING *`,
      values
    )

    logger.info('Analytics updated', { videoId, platform })
  }

  /**
   * Get analytics for a specific video
   */
  async getVideoAnalytics(videoId: string): Promise<VideoAnalytics | null> {
    const result = await queryOne<{
      video_id: string
      video_type: string
      total_views: string
      total_likes: string
      total_shares: string
      total_comments: string
      total_clicks: string
      total_conversions: string
      total_revenue: string
      latest_record: Date
    }>(
      `SELECT * FROM video_analytics_summary WHERE video_id = $1`,
      [videoId]
    )

    if (!result) return null

    const totalViews = parseInt(result.total_views || '0')
    const totalLikes = parseInt(result.total_likes || '0')
    const totalShares = parseInt(result.total_shares || '0')
    const totalComments = parseInt(result.total_comments || '0')

    return {
      videoId: result.video_id,
      videoType: result.video_type,
      totalViews,
      totalLikes,
      totalShares,
      totalComments,
      totalClicks: parseInt(result.total_clicks || '0'),
      totalConversions: parseInt(result.total_conversions || '0'),
      totalRevenue: parseFloat(result.total_revenue || '0'),
      averageEngagementRate:
        totalViews > 0
          ? ((totalLikes + totalShares + totalComments) / totalViews) * 100
          : 0,
      latestRecord: result.latest_record,
    }
  }

  /**
   * Get analytics for all videos
   */
  async getAllVideoAnalytics(): Promise<VideoAnalytics[]> {
    const results = await query<{
      video_id: string
      video_type: string
      total_views: string
      total_likes: string
      total_shares: string
      total_comments: string
      total_clicks: string
      total_conversions: string
      total_revenue: string
      latest_record: Date
    }>('SELECT * FROM video_analytics_summary ORDER BY total_views DESC')

    return results.map((r) => {
      const totalViews = parseInt(r.total_views || '0')
      const totalLikes = parseInt(r.total_likes || '0')
      const totalShares = parseInt(r.total_shares || '0')
      const totalComments = parseInt(r.total_comments || '0')

      return {
        videoId: r.video_id,
        videoType: r.video_type,
        totalViews,
        totalLikes,
        totalShares,
        totalComments,
        totalClicks: parseInt(r.total_clicks || '0'),
        totalConversions: parseInt(r.total_conversions || '0'),
        totalRevenue: parseFloat(r.total_revenue || '0'),
        averageEngagementRate:
          totalViews > 0
            ? ((totalLikes + totalShares + totalComments) / totalViews) * 100
            : 0,
        latestRecord: r.latest_record,
      }
    })
  }

  /**
   * Get analytics by product
   */
  async getProductAnalytics(productId: string): Promise<ProductAnalytics | null> {
    const result = await queryOne<{
      product_id: string
      product_name: string
      platform: string
      total_videos: string
      total_views: string
      total_clicks: string
      total_conversions: string
      total_revenue: string
    }>(
      `SELECT
        p.id as product_id,
        p.name as product_name,
        v.platform,
        COUNT(DISTINCT v.id) as total_videos,
        COALESCE(SUM(a.views), 0) as total_views,
        COALESCE(SUM(a.clicks), 0) as total_clicks,
        COALESCE(SUM(a.conversions), 0) as total_conversions,
        COALESCE(SUM(a.revenue), 0) as total_revenue
      FROM products p
      INNER JOIN generated_scripts gs ON gs.product_id = p.id
      INNER JOIN videos v ON v.script_id = gs.id
      LEFT JOIN analytics a ON a.video_id = v.id
      WHERE p.id = $1
      GROUP BY p.id, p.name, v.platform`,
      [productId]
    )

    if (!result) return null

    const totalViews = parseInt(result.total_views)
    const totalClicks = parseInt(result.total_clicks)
    const totalConversions = parseInt(result.total_conversions)
    const totalVideos = parseInt(result.total_videos)

    return {
      productId: result.product_id,
      productName: result.product_name,
      platform: result.platform,
      totalVideos,
      totalViews,
      totalClicks,
      totalConversions,
      totalRevenue: parseFloat(result.total_revenue),
      conversionRate: totalClicks > 0 ? (totalConversions / totalClicks) * 100 : 0,
      averageViewsPerVideo: totalVideos > 0 ? totalViews / totalVideos : 0,
    }
  }

  /**
   * Get all product analytics
   */
  async getAllProductAnalytics(): Promise<ProductAnalytics[]> {
    const results = await query<{
      product_id: string
      product_name: string
      platform: string
      total_videos: string
      total_views: string
      total_clicks: string
      total_conversions: string
      total_revenue: string
    }>(
      `SELECT
        p.id as product_id,
        p.name as product_name,
        v.platform,
        COUNT(DISTINCT v.id) as total_videos,
        COALESCE(SUM(a.views), 0) as total_views,
        COALESCE(SUM(a.clicks), 0) as total_clicks,
        COALESCE(SUM(a.conversions), 0) as total_conversions,
        COALESCE(SUM(a.revenue), 0) as total_revenue
      FROM products p
      INNER JOIN generated_scripts gs ON gs.product_id = p.id
      INNER JOIN videos v ON v.script_id = gs.id
      LEFT JOIN analytics a ON a.video_id = v.id
      GROUP BY p.id, p.name, v.platform
      ORDER BY total_revenue DESC`
    )

    return results.map((r) => {
      const totalViews = parseInt(r.total_views || '0')
      const totalClicks = parseInt(r.total_clicks || '0')
      const totalConversions = parseInt(r.total_conversions || '0')
      const totalVideos = parseInt(r.total_videos || '0')

      return {
        productId: r.product_id,
        productName: r.product_name,
        platform: r.platform,
        totalVideos,
        totalViews,
        totalClicks,
        totalConversions,
        totalRevenue: parseFloat(r.total_revenue || '0'),
        conversionRate: totalClicks > 0 ? (totalConversions / totalClicks) * 100 : 0,
        averageViewsPerVideo: totalVideos > 0 ? totalViews / totalVideos : 0,
      }
    })
  }

  /**
   * Get analytics by platform
   */
  async getPlatformAnalytics(): Promise<PlatformAnalytics[]> {
    const results = await query<{
      platform: string
      total_videos: string
      total_views: string
      total_likes: string
      total_shares: string
      total_comments: string
      total_clicks: string
      total_conversions: string
      total_revenue: string
    }>(
      `SELECT
        a.platform,
        COUNT(DISTINCT a.video_id) as total_videos,
        COALESCE(SUM(a.views), 0) as total_views,
        COALESCE(SUM(a.likes), 0) as total_likes,
        COALESCE(SUM(a.shares), 0) as total_shares,
        COALESCE(SUM(a.comments), 0) as total_comments,
        COALESCE(SUM(a.clicks), 0) as total_clicks,
        COALESCE(SUM(a.conversions), 0) as total_conversions,
        COALESCE(SUM(a.revenue), 0) as total_revenue
      FROM analytics a
      GROUP BY a.platform
      ORDER BY total_revenue DESC`
    )

    return results.map((r) => {
      const totalViews = parseInt(r.total_views || '0')
      const totalLikes = parseInt(r.total_likes || '0')
      const totalShares = parseInt(r.total_shares || '0')
      const totalComments = parseInt(r.total_comments || '0')

      return {
        platform: r.platform,
        totalVideos: parseInt(r.total_videos || '0'),
        totalViews,
        totalLikes,
        totalShares,
        totalComments,
        totalClicks: parseInt(r.total_clicks || '0'),
        totalConversions: parseInt(r.total_conversions || '0'),
        totalRevenue: parseFloat(r.total_revenue || '0'),
        averageEngagementRate:
          totalViews > 0
            ? ((totalLikes + totalShares + totalComments) / totalViews) * 100
            : 0,
      }
    })
  }

  /**
   * Get analytics time series
   */
  async getTimeSeries(
    videoId?: string,
    days: number = 30
  ): Promise<
    Array<{
      date: string
      views: number
      likes: number
      shares: number
      comments: number
      clicks: number
      conversions: number
      revenue: number
    }>
  > {
    let sql = `
      SELECT
        DATE(a.recorded_at) as date,
        COALESCE(SUM(a.views), 0) as views,
        COALESCE(SUM(a.likes), 0) as likes,
        COALESCE(SUM(a.shares), 0) as shares,
        COALESCE(SUM(a.comments), 0) as comments,
        COALESCE(SUM(a.clicks), 0) as clicks,
        COALESCE(SUM(a.conversions), 0) as conversions,
        COALESCE(SUM(a.revenue), 0) as revenue
      FROM analytics a
      WHERE a.recorded_at >= NOW() - INTERVAL '${days} days'
    `
    const params: unknown[] = []

    if (videoId) {
      sql += ` AND a.video_id = $1`
      params.push(videoId)
    }

    sql += ` GROUP BY DATE(a.recorded_at) ORDER BY date ASC`

    return query(sql, params)
  }

  /**
   * Get overall statistics
   */
  async getOverallStats(): Promise<{
    totalVideos: number
    totalViews: number
    totalLikes: number
    totalShares: number
    totalComments: number
    totalClicks: number
    totalConversions: number
    totalRevenue: number
    averageEngagementRate: number
    topPerformingPlatform: string
  }> {
    // Get total videos separately
    const videoResult = await queryOne<{ count: string }>(
      `SELECT COUNT(*) as count FROM videos WHERE status = 'completed'`
    )
    const totalVideos = videoResult ? parseInt(videoResult.count) : 0

    // Get top platform separately
    const platformResult = await queryOne<{ platform: string }>(
      `SELECT a.platform
       FROM analytics a
       GROUP BY a.platform
       ORDER BY SUM(a.revenue) DESC
       LIMIT 1`
    )

    // Get main stats
    const result = await queryOne<{
      total_views: string
      total_likes: string
      total_shares: string
      total_comments: string
      total_clicks: string
      total_conversions: string
      total_revenue: string
    }>(
      `SELECT
        COALESCE(SUM(a.views), 0) as total_views,
        COALESCE(SUM(a.likes), 0) as total_likes,
        COALESCE(SUM(a.shares), 0) as total_shares,
        COALESCE(SUM(a.comments), 0) as total_comments,
        COALESCE(SUM(a.clicks), 0) as total_clicks,
        COALESCE(SUM(a.conversions), 0) as total_conversions,
        COALESCE(SUM(a.revenue), 0) as total_revenue
      FROM analytics a
      LIMIT 1`
    )

    if (!result) {
      return {
        totalVideos,
        totalViews: 0,
        totalLikes: 0,
        totalShares: 0,
        totalComments: 0,
        totalClicks: 0,
        totalConversions: 0,
        totalRevenue: 0,
        averageEngagementRate: 0,
        topPerformingPlatform: platformResult?.platform || 'N/A',
      }
    }

    const totalViews = parseInt(result.total_views)
    const totalLikes = parseInt(result.total_likes)
    const totalShares = parseInt(result.total_shares)
    const totalComments = parseInt(result.total_comments)

    return {
      totalVideos,
      totalViews,
      totalLikes,
      totalShares,
      totalComments,
      totalClicks: parseInt(result.total_clicks),
      totalConversions: parseInt(result.total_conversions),
      totalRevenue: parseFloat(result.total_revenue),
      averageEngagementRate:
        totalViews > 0
          ? ((totalLikes + totalShares + totalComments) / totalViews) * 100
          : 0,
      topPerformingPlatform: platformResult?.platform || 'N/A',
    }
  }

  /**
   * Refresh materialized view
   */
  private async refreshView(): Promise<void> {
    await query('REFRESH MATERIALIZED VIEW CONCURRENTLY video_analytics_summary')
  }

  /**
   * Delete analytics for a video
   */
  async deleteVideoAnalytics(videoId: string): Promise<boolean> {
    const result = await query('DELETE FROM analytics WHERE video_id = $1 RETURNING id', [videoId])
    return (result as unknown as { rowCount: number }).rowCount > 0
  }
}

export const analyticsService = new AnalyticsService()
