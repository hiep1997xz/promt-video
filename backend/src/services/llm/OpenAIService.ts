import OpenAI from 'openai'
import { env } from '../../config/env.js'
import { logger } from '../../config/logger.js'
import {
  LLMService,
  type LLMGenerateOptions,
  type LLMResponse,
} from './LLMService.js'
import type { ScriptContent } from '../../types/index.js'

export class OpenAIService extends LLMService {
  private client: OpenAI

  constructor() {
    super()
    if (!env.OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY is not set')
    }
    this.client = new OpenAI({
      apiKey: env.OPENAI_API_KEY,
    })
  }

  async generate(
    prompt: string,
    options: LLMGenerateOptions = {}
  ): Promise<LLMResponse> {
    try {
      const response = await this.client.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content:
              'Bạn là chuyên gia sáng tạo nội dung video marketing. Luôn trả lời kết quả dưới định dạng JSON hợp lệ.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        max_tokens: options.maxTokens || 2000,
        temperature: options.temperature || 0.7,
        response_format: { type: 'json_object' },
      })

      const content = response.choices[0]?.message?.content || ''
      const tokensUsed = response.usage?.total_tokens || 0

      logger.info('OpenAI API call successful', { tokensUsed })

      return { content, tokensUsed }
    } catch (error) {
      logger.error('OpenAI API call failed', { error })
      throw new Error(
        `OpenAI API error: ${error instanceof Error ? error.message : 'Unknown error'}`
      )
    }
  }

  async generateScript(
    productName: string,
    productDescription: string | null,
    price: number | null,
    originalPrice: number | null,
    benefits: string[],
    template: string,
    platform: string,
    videoType: string
  ): Promise<ScriptContent> {
    const prompt = this.buildScriptPrompt(
      productName,
      productDescription,
      price,
      originalPrice,
      benefits,
      template,
      platform,
      videoType
    )

    const response = await this.generate(prompt, {
      maxTokens: 2000,
      temperature: 0.8,
    })

    return this.parseScriptContent(response.content)
  }
}
