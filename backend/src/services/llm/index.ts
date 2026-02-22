import { env } from '../../config/env.js'
import { OpenAIService } from './OpenAIService.js'
import { ClaudeService } from './ClaudeService.js'
import { LLMService } from './LLMService.js'

let llmService: LLMService | null = null

export function getLLMService(): LLMService {
  if (!llmService) {
    // Prefer OpenAI if available, fallback to Claude
    if (env.OPENAI_API_KEY) {
      llmService = new OpenAIService()
    } else if (env.ANTHROPIC_API_KEY) {
      llmService = new ClaudeService()
    } else {
      throw new Error('No LLM API key configured. Set OPENAI_API_KEY or ANTHROPIC_API_KEY.')
    }
  }
  return llmService
}

export { LLMService } from './LLMService.js'
export { OpenAIService } from './OpenAIService.js'
export { ClaudeService } from './ClaudeService.js'
