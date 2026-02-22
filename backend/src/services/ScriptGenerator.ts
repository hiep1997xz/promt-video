import { query, queryOne } from '../config/database.js'
import { logger } from '../config/logger.js'
import { getLLMService } from './llm/index.js'
import type {
  GeneratedScript,
  ScriptGenerateInput,
} from '../types/index.js'
import type { Product, Template } from '../types/index.js'

export class ScriptGenerator {
  async generate(input: ScriptGenerateInput): Promise<GeneratedScript> {
    // Fetch product and template
    const product = await queryOne<Product>('SELECT * FROM products WHERE id = $1', [
      input.productId,
    ])

    if (!product) {
      throw new Error('Product not found')
    }

    const template = input.templateId
      ? await queryOne<Template>('SELECT * FROM templates WHERE id = $1', [
          input.templateId,
        ])
      : null

    // Generate script using LLM
    const llmService = getLLMService()
    const scriptContent = await llmService.generateScript(
      product.name,
      product.description,
      product.price,
      product.original_price,
      product.tags || [],
      template?.content || this.getDefaultTemplate(input.platform),
      input.platform,
      input.videoType
    )

    // Determine which LLM was used
    const llmProvider = process.env.OPENAI_API_KEY ? 'openai' : 'anthropic'

    // Save to database
    const script = await queryOne<GeneratedScript>(
      `INSERT INTO generated_scripts (product_id, template_id, platform, video_type, content, llm_provider, tokens_used, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'completed')
       RETURNING *`,
      [
        input.productId,
        input.templateId || null,
        input.platform,
        input.videoType,
        JSON.stringify(scriptContent),
        llmProvider,
        null, // tokens_used - can be added later if needed
      ]
    )

    if (!script) {
      throw new Error('Failed to save generated script')
    }

    logger.info('Script generated successfully', {
      scriptId: script.id,
      productId: input.productId,
    })

    return script
  }

  async generateBatch(
    productIds: string[],
    templateId: string,
    platform: string,
    videoType: string
  ): Promise<GeneratedScript[]> {
    const scripts: GeneratedScript[] = []

    for (const productId of productIds) {
      try {
        const script = await this.generate({
          productId,
          templateId,
          platform,
          videoType,
        })
        scripts.push(script)
      } catch (error) {
        logger.error('Failed to generate script for product', {
          productId,
          error: error instanceof Error ? error.message : 'Unknown error',
        })
        // Continue with next product
      }
    }

    return scripts
  }

  async findById(id: string): Promise<GeneratedScript | null> {
    return queryOne<GeneratedScript>('SELECT * FROM generated_scripts WHERE id = $1', [id])
  }

  async findByProductId(productId: string): Promise<GeneratedScript[]> {
    return query<GeneratedScript>(
      'SELECT * FROM generated_scripts WHERE product_id = $1 ORDER BY created_at DESC',
      [productId]
    )
  }

  private getDefaultTemplate(platform: string): string {
    return `KỊCH BẢN VIDEO CHO ${platform.toUpperCase()}

🎬 HOOK:
- Mở đầu bằng vấn đề/đau điểm của khách hàng
- Hoặc sử dụng con số/kết quả gây ấn tượng

📝 BODY:
- Giới thiệu sản phẩm {product_name}
- Nêu lợi ích chính: {benefits}
- Giá {price} {discount}
- Tại sao nên mua ngay?

📢 CTA:
- Hướng dẫn hành động cụ thể
- Tạo sự khan hiếm/khẩn cấp

#️⃣ HASHTAGS:
- 5-10 hashtags liên quan đến sản phẩm và ${platform}`
  }
}

export const scriptGenerator = new ScriptGenerator()
