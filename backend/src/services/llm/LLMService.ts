import type { ScriptContent } from '../../types/index.js'

export interface LLMGenerateOptions {
  maxTokens?: number
  temperature?: number
}

export interface LLMResponse {
  content: string
  tokensUsed: number
}

export abstract class LLMService {
  abstract generate(
    prompt: string,
    options?: LLMGenerateOptions
  ): Promise<LLMResponse>

  abstract generateScript(
    productName: string,
    productDescription: string | null,
    price: number | null,
    originalPrice: number | null,
    benefits: string[],
    template: string,
    platform: string,
    videoType: string
  ): Promise<ScriptContent>

  protected buildScriptPrompt(
    productName: string,
    productDescription: string | null,
    price: number | null,
    originalPrice: number | null,
    benefits: string[],
    template: string,
    platform: string,
    videoType: string
  ): string {
    const priceInfo = this.getPriceInfo(price, originalPrice)
    const benefitsText = benefits.length > 0 ? benefits.join(', ') : 'Không có'

    return `Bạn là chuyên gia sáng tạo nội dung video affiliate marketing cho ${platform}.

TẠO VIDEO KỊCH BẢN CHO:
- Tên sản phẩm: ${productName}
- Mô tả: ${productDescription || 'Không có'}
- ${priceInfo}
- Lợi ích chính: ${benefitsText}
- Loại video: ${videoType}
- Platform: ${platform}

YÊU CẦU:
1. Hook: Câu mở đầu thu hút, gây tò mò trong 3-5 giây đầu
2. Body: Nội dung chính giới thiệu sản phẩm, nhấn mạnh lợi ích
3. CTA: Call to action rõ ràng, khuyến khích click link
4. Hashtags: 5-10 hashtags phù hợp với ${platform}
5. Thời lượng ước tính: ${videoType === 'avatar' ? '30-60' : videoType === 'slideshow' ? '15-30' : '20-45'} giây

TEMPLATE CẦN THEO:
${template}

TRẢ VỀ KẾT QUẢ DƯỚI ĐỊNH DẠNG JSON (chỉ JSON, không có thêm text):
{
  "hook": "câu hook",
  "body": "nội dung chính",
  "cta": "call to action",
  "hashtags": ["#tag1", "#tag2", ...],
  "estimated_duration": 45
}

LƯU Ý:
- Ngôn ngữ: Tiếng Việt, tự nhiên, gần gũi
- Phong cách: ${platform === 'tiktok' ? 'năng động, trẻ trung, dùng emoji' : platform === 'facebook' ? 'chuyên nghiệp, đáng tin cậy' : 'thân thiện, dễ hiểu'}
- Hook phải: Gây sốc, đặt câu hỏi, hoặc nêu vấn đề người xem gặp phải
- Body: Ngắn gọn, tập trung vào lợi ích chứ không chỉ tính năng
- CTA: Hành động cụ thể (click giỏ hàng, link bio, v.v.)`
  }

  protected getPriceInfo(price: number | null, originalPrice: number | null): string {
    if (!price) return 'Giá: Liên hệ'

    const formatted = new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(price)

    if (originalPrice && originalPrice > price) {
      const discount = Math.round(((originalPrice - price) / originalPrice) * 100)
      const originalFormatted = new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND',
      }).format(originalPrice)
      return `Giá: ${formatted} (giảm ${discount}% từ ${originalFormatted})`
    }

    return `Giá: ${formatted}`
  }

  protected parseScriptContent(content: string): ScriptContent {
    try {
      // Try to extract JSON from content (in case there's extra text)
      const jsonMatch = content.match(/\{[\s\S]*\}/)
      if (!jsonMatch) {
        throw new Error('No JSON found in response')
      }

      const parsed = JSON.parse(jsonMatch[0])

      // Validate required fields
      if (!parsed.hook || !parsed.body || !parsed.cta || !Array.isArray(parsed.hashtags)) {
        throw new Error('Invalid script format')
      }

      return {
        hook: parsed.hook,
        body: parsed.body,
        cta: parsed.cta,
        hashtags: parsed.hashtags,
        estimated_duration: parsed.estimated_duration || parsed.estimatedDuration || 45,
      }
    } catch (error) {
      // Fallback: create basic script from raw content
      console.error('Failed to parse script content, using fallback:', error)
      return this.createFallbackScript(content)
    }
  }

  protected createFallbackScript(content: string): ScriptContent {
    const lines = content.split('\n').filter((line) => line.trim())

    return {
      hook: lines[0] || 'Khám phá sản phẩm tuyệt vời này!',
      body: lines.slice(1, -1).join('\n') || content,
      cta: lines[lines.length - 1] || 'Click link để mua ngay!',
      hashtags: ['#viral', '#fyp', '#xuhuong'],
      estimated_duration: 45,
    }
  }
}
