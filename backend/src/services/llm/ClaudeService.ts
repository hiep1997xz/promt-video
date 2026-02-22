import Anthropic from '@anthropic-ai/sdk'
import { env } from '../../config/env.js'
import { logger } from '../../config/logger.js'
import {
  LLMService,
  type LLMGenerateOptions,
  type LLMResponse,
} from './LLMService.js'
import type { ScriptContent } from '../../types/index.js'

export class ClaudeService extends LLMService {
  private client: Anthropic

  constructor() {
    super()
    if (!env.ANTHROPIC_API_KEY) {
      throw new Error('ANTHROPIC_API_KEY is not set')
    }
    this.client = new Anthropic({
      apiKey: env.ANTHROPIC_API_KEY,
    })
  }

  async generate(
    prompt: string,
    options: LLMGenerateOptions = {}
  ): Promise<LLMResponse> {
    try {
      const response = await this.client.messages.create({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: options.maxTokens || 2000,
        temperature: options.temperature || 0.7,
        system:
          'Bạn là chuyên gia sáng tạo nội dung video marketing. Luôn trả lời kết quả dưới định dạng JSON hợp lệ.',
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
      })

      const content = response.content[0]
      const text = content.type === 'text' ? content.text : '{}'
      const tokensUsed = response.usage?.input_tokens + response.usage?.output_tokens || 0

      logger.info('Claude API call successful', { tokensUsed })

      return { content: text, tokensUsed }
    } catch (error) {
      logger.error('Claude API call failed', { error })
      throw new Error(
        `Claude API error: ${error instanceof Error ? error.message : 'Unknown error'}`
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
