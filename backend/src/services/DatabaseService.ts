import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { query } from '../config/database.js'
import { logger } from '../config/logger.js'

export class DatabaseService {
  async init(): Promise<void> {
    try {
      const schemaPath = join(process.cwd(), 'src', 'models', 'schema.sql')
      const schema = await readFile(schemaPath, 'utf-8')

      await query(schema)
      logger.info('✅ Database schema initialized')
    } catch (error) {
      logger.error('❌ Failed to initialize database schema', { error })
      throw error
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      await query('SELECT 1')
      return true
    } catch {
      return false
    }
  }
}

export const databaseService = new DatabaseService()
