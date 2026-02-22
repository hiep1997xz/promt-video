import { query, queryOne } from '../config/database.js'
import type { Template, TemplateCreateInput } from '../types/index.js'

export class TemplateService {
  async findAll(filters?: {
    platform?: string
    videoType?: string
  }): Promise<Template[]> {
    let sql = 'SELECT * FROM templates WHERE 1=1'
    const params: unknown[] = []
    let paramIndex = 1

    if (filters?.platform) {
      sql += ` AND platform = $${paramIndex++}`
      params.push(filters.platform)
    }

    if (filters?.videoType) {
      sql += ` AND video_type = $${paramIndex++}`
      params.push(filters.videoType)
    }

    sql += ' ORDER BY created_at DESC'

    return query<Template>(sql, params)
  }

  async findById(id: string): Promise<Template | null> {
    return queryOne<Template>('SELECT * FROM templates WHERE id = $1', [id])
  }

  async create(input: TemplateCreateInput): Promise<Template> {
    const sql = `
      INSERT INTO templates (name, platform, video_type, content, variables)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `
    const params = [
      input.name,
      input.platform,
      input.videoType,
      input.content,
      JSON.stringify(input.variables || {}),
    ]

    const result = await queryOne<Template>(sql, params)
    if (!result) {
      throw new Error('Failed to create template')
    }
    return result
  }

  async update(id: string, input: Partial<TemplateCreateInput>): Promise<Template | null> {
    const fields: string[] = []
    const params: unknown[] = []
    let paramIndex = 1

    if (input.name !== undefined) {
      fields.push(`name = $${paramIndex++}`)
      params.push(input.name)
    }

    if (input.platform !== undefined) {
      fields.push(`platform = $${paramIndex++}`)
      params.push(input.platform)
    }

    if (input.videoType !== undefined) {
      fields.push(`video_type = $${paramIndex++}`)
      params.push(input.videoType)
    }

    if (input.content !== undefined) {
      fields.push(`content = $${paramIndex++}`)
      params.push(input.content)
    }

    if (input.variables !== undefined) {
      fields.push(`variables = $${paramIndex++}`)
      params.push(JSON.stringify(input.variables))
    }

    if (fields.length === 0) {
      return this.findById(id)
    }

    params.push(id)
    const sql = `
      UPDATE templates
      SET ${fields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `

    return queryOne<Template>(sql, params)
  }

  async delete(id: string): Promise<boolean> {
    const result = await query('DELETE FROM templates WHERE id = $1', [id])
    return (result as unknown as { rowCount: number }).rowCount > 0
  }
}

export const templateService = new TemplateService()
