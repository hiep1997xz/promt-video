import { query, queryOne } from '../config/database.js'
import type { Product, ProductCreateInput, ProductUpdateInput } from '../types/index.js'

export class ProductService {
  async findAll(filters?: {
    platform?: string
    category?: string
    search?: string
  }): Promise<Product[]> {
    let sql = 'SELECT * FROM products WHERE 1=1'
    const params: unknown[] = []
    let paramIndex = 1

    if (filters?.platform) {
      sql += ` AND platform = $${paramIndex++}`
      params.push(filters.platform)
    }

    if (filters?.category) {
      sql += ` AND category = $${paramIndex++}`
      params.push(filters.category)
    }

    if (filters?.search) {
      sql += ` AND (name ILIKE $${paramIndex++} OR description ILIKE $${paramIndex++})`
      params.push(`%${filters.search}%`, `%${filters.search}%`)
    }

    sql += ' ORDER BY created_at DESC'

    return query<Product>(sql, params)
  }

  async findById(id: string): Promise<Product | null> {
    return queryOne<Product>('SELECT * FROM products WHERE id = $1', [id])
  }

  async create(input: ProductCreateInput): Promise<Product> {
    const sql = `
      INSERT INTO products (name, description, price, original_price, images, affiliate_link, platform, category, tags)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `
    const params = [
      input.name,
      input.description || null,
      input.price || null,
      input.originalPrice || null,
      JSON.stringify(input.images || []),
      input.affiliateLink || null,
      input.platform,
      input.category || null,
      input.tags || [],
    ]

    const result = await queryOne<Product>(sql, params)
    if (!result) {
      throw new Error('Failed to create product')
    }
    return result
  }

  async update(id: string, input: ProductUpdateInput): Promise<Product | null> {
    const fields: string[] = []
    const params: unknown[] = []
    let paramIndex = 1

    if (input.name !== undefined) {
      fields.push(`name = $${paramIndex++}`)
      params.push(input.name)
    }

    if (input.description !== undefined) {
      fields.push(`description = $${paramIndex++}`)
      params.push(input.description)
    }

    if (input.price !== undefined) {
      fields.push(`price = $${paramIndex++}`)
      params.push(input.price)
    }

    if (input.originalPrice !== undefined) {
      fields.push(`original_price = $${paramIndex++}`)
      params.push(input.originalPrice)
    }

    if (input.images !== undefined) {
      fields.push(`images = $${paramIndex++}`)
      params.push(JSON.stringify(input.images))
    }

    if (input.affiliateLink !== undefined) {
      fields.push(`affiliate_link = $${paramIndex++}`)
      params.push(input.affiliateLink)
    }

    if (input.category !== undefined) {
      fields.push(`category = $${paramIndex++}`)
      params.push(input.category)
    }

    if (input.tags !== undefined) {
      fields.push(`tags = $${paramIndex++}`)
      params.push(input.tags)
    }

    if (fields.length === 0) {
      return this.findById(id)
    }

    params.push(id)
    const sql = `
      UPDATE products
      SET ${fields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `

    return queryOne<Product>(sql, params)
  }

  async delete(id: string): Promise<boolean> {
    const result = await query('DELETE FROM products WHERE id = $1', [id])
    return (result as unknown as { rowCount: number }).rowCount > 0
  }

  async findByIds(ids: string[]): Promise<Product[]> {
    if (ids.length === 0) return []
    return query<Product>('SELECT * FROM products WHERE id = ANY($1)', [ids])
  }
}

export const productService = new ProductService()
