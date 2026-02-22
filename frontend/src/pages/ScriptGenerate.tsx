import { useState, useEffect } from 'react'
import { Wand2, Play, Copy, Check, RefreshCw } from 'lucide-react'
import { useProductStore } from '@/store/useProductStore'
import { useTemplateStore } from '@/store/useTemplateStore'
import { useStore } from '@/store/useStore'
import { scriptsApi } from '@/services/api'
import { cn } from '@/lib/utils'
import type { Product, Template, GeneratedScript, ScriptContent } from '@/types'

const platforms = [
  { value: 'tiktok', label: 'TikTok Shop' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'shopee', label: 'Shopee' },
]

const videoTypes = [
  { value: 'avatar', label: 'Avatar Talking Head' },
  { value: 'slideshow', label: 'Product Slideshow' },
  { value: 'text-to-video', label: 'Text to Video' },
]

export default function ScriptGenerate() {
  const { products, fetchProducts } = useProductStore()
  const { templates, fetchTemplates } = useTemplateStore()
  const { showNotification } = useStore()

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null)
  const [platform, setPlatform] = useState('tiktok')
  const [videoType, setVideoType] = useState('avatar')
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedScript, setGeneratedScript] = useState<GeneratedScript | null>(null)
  const [copiedSection, setCopiedSection] = useState<string | null>(null)
  const [templateFilter, setTemplateFilter] = useState('')

  // Fetch data on mount
  useEffect(() => {
    fetchProducts()
    fetchTemplates()
  }, [])

  // Filter templates by platform and video type
  const filteredTemplates = templates.filter((t) => {
    const matchPlatform = !selectedProduct || t.platform === selectedProduct.platform
    const matchVideoType = t.videoType === videoType
    const matchSearch =
      !templateFilter || t.name.toLowerCase().includes(templateFilter.toLowerCase())
    return matchPlatform && matchVideoType && matchSearch
  })

  // Update platform when product changes
  useEffect(() => {
    if (selectedProduct) {
      setPlatform(selectedProduct.platform)
    }
  }, [selectedProduct])

  const handleGenerate = async () => {
    if (!selectedProduct) {
      showNotification('Vui lòng chọn sản phẩm', 'error')
      return
    }

    setIsGenerating(true)
    setGeneratedScript(null)

    try {
      const response = await scriptsApi.generate(
        selectedProduct.id,
        selectedTemplate?.id || '',
        platform,
        videoType
      )
      setGeneratedScript(response.data.data)
      showNotification('Đã tạo kịch bản thành công', 'success')
    } catch (error) {
      showNotification(
        error instanceof Error ? error.message : 'Không thể tạo kịch bản',
        'error'
      )
    } finally {
      setIsGenerating(false)
    }
  }

  const handleRegenerate = () => {
    handleGenerate()
  }

  const copyToClipboard = (text: string, section: string) => {
    navigator.clipboard.writeText(text)
    setCopiedSection(section)
    setTimeout(() => setCopiedSection(null), 2000)
    showNotification('Đã sao chép', 'success')
  }

  const copyFullScript = () => {
    if (!generatedScript) return

    const content = generatedScript.content as ScriptContent
    const fullScript = `
${content.hook}

${content.body}

${content.cta}

${content.hashtags.join(' ')}
    `.trim()

    copyToClipboard(fullScript, 'full')
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold mb-2">Tạo Kịch Bản Video</h1>
        <p className="text-muted-foreground">
          Tạo kịch bản video affiliate marketing bằng AI
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column - Input */}
        <div className="space-y-6">
          {/* Product Selection */}
          <div className="p-4 rounded-lg border border-border bg-card">
            <h2 className="font-semibold mb-4">1. Chọn Sản Phẩm</h2>
            <div className="space-y-2">
              <select
                value={selectedProduct?.id || ''}
                onChange={(e) => {
                  const product = products.find((p) => p.id === e.target.value)
                  setSelectedProduct(product || null)
                }}
                className="w-full px-3 py-2 rounded-md border border-input bg-background"
              >
                <option value="">-- Chọn sản phẩm --</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name} - {product.platform}
                  </option>
                ))}
              </select>

              {selectedProduct && (
                <div className="p-3 rounded-md bg-muted">
                  <p className="font-medium text-sm">{selectedProduct.name}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {selectedProduct.description}
                  </p>
                  {selectedProduct.price && (
                    <p className="text-sm font-semibold text-primary mt-2">
                      {new Intl.NumberFormat('vi-VN', {
                        style: 'currency',
                        currency: 'VND',
                      }).format(selectedProduct.price)}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Template Selection */}
          <div className="p-4 rounded-lg border border-border bg-card">
            <h2 className="font-semibold mb-4">2. Chọn Template (Optional)</h2>
            <div className="space-y-3">
              <input
                type="text"
                value={templateFilter}
                onChange={(e) => setTemplateFilter(e.target.value)}
                placeholder="Tìm template..."
                className="w-full px-3 py-2 rounded-md border border-input bg-background text-sm"
              />

              <div className="max-h-48 overflow-y-auto space-y-2">
                <button
                  onClick={() => setSelectedTemplate(null)}
                  className={cn(
                    'w-full p-2 rounded-md text-left text-sm transition-colors',
                    !selectedTemplate
                      ? 'bg-primary text-primary-foreground'
                      : 'hover:bg-secondary'
                  )}
                >
                  Default Template
                </button>

                {filteredTemplates.map((template) => (
                  <button
                    key={template.id}
                    onClick={() => setSelectedTemplate(template)}
                    className={cn(
                      'w-full p-2 rounded-md text-left text-sm transition-colors',
                      selectedTemplate?.id === template.id
                        ? 'bg-primary text-primary-foreground'
                        : 'hover:bg-secondary'
                    )}
                  >
                    <div className="font-medium">{template.name}</div>
                    <div className="text-xs opacity-70">
                      {template.platform} • {template.videoType}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Settings */}
          <div className="p-4 rounded-lg border border-border bg-card">
            <h2 className="font-semibold mb-4">3. Cấu Hình</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Platform</label>
                <select
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-input bg-background"
                  disabled={!!selectedProduct}
                >
                  {platforms.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Loại Video</label>
                <select
                  value={videoType}
                  onChange={(e) => setVideoType(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-input bg-background"
                >
                  {videoTypes.map((vt) => (
                    <option key={vt.value} value={vt.value}>
                      {vt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Generate Button */}
          <button
            onClick={handleGenerate}
            disabled={!selectedProduct || isGenerating}
            className={cn(
              'w-full flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors',
              !selectedProduct || isGenerating
                ? 'bg-muted text-muted-foreground cursor-not-allowed'
                : 'bg-primary text-primary-foreground hover:bg-primary/90'
            )}
          >
            {isGenerating ? (
              <>
                <RefreshCw className="w-5 h-5 animate-spin" />
                Đang tạo...
              </>
            ) : (
              <>
                <Wand2 className="w-5 h-5" />
                Tạo Kịch Bản
              </>
            )}
          </button>
        </div>

        {/* Right Column - Output */}
        <div className="space-y-6">
          {generatedScript ? (
            <>
              {/* Generated Script */}
              <div className="p-4 rounded-lg border border-border bg-card">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-semibold">Kịch Bản Đã Tạo</h2>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleRegenerate}
                      disabled={isGenerating}
                      className="p-2 rounded-md hover:bg-secondary transition-colors"
                      title="Tạo lại"
                    >
                      <RefreshCw
                        className={cn('w-4 h-4', isGenerating && 'animate-spin')}
                      />
                    </button>
                    <button
                      onClick={copyFullScript}
                      className="p-2 rounded-md hover:bg-secondary transition-colors"
                      title="Sao chép toàn bộ"
                    >
                      {copiedSection === 'full' ? (
                        <Check className="w-4 h-4 text-green-500" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  {/* Hook */}
                  <div className="p-3 rounded-md bg-muted">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold uppercase text-muted-foreground">
                        Hook
                      </span>
                      <button
                        onClick={() =>
                          copyToClipboard(
                            (generatedScript.content as ScriptContent).hook,
                            'hook'
                          )
                        }
                        className="p-1 rounded hover:bg-background transition-colors"
                      >
                        {copiedSection === 'hook' ? (
                          <Check className="w-3 h-3 text-green-500" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                    <p className="text-sm font-medium">
                      {(generatedScript.content as ScriptContent).hook}
                    </p>
                  </div>

                  {/* Body */}
                  <div className="p-3 rounded-md bg-muted">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold uppercase text-muted-foreground">
                        Body
                      </span>
                      <button
                        onClick={() =>
                          copyToClipboard(
                            (generatedScript.content as ScriptContent).body,
                            'body'
                          )
                        }
                        className="p-1 rounded hover:bg-background transition-colors"
                      >
                        {copiedSection === 'body' ? (
                          <Check className="w-3 h-3 text-green-500" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                    <p className="text-sm whitespace-pre-wrap">
                      {(generatedScript.content as ScriptContent).body}
                    </p>
                  </div>

                  {/* CTA */}
                  <div className="p-3 rounded-md bg-muted">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold uppercase text-muted-foreground">
                        Call to Action
                      </span>
                      <button
                        onClick={() =>
                          copyToClipboard(
                            (generatedScript.content as ScriptContent).cta,
                            'cta'
                          )
                        }
                        className="p-1 rounded hover:bg-background transition-colors"
                      >
                        {copiedSection === 'cta' ? (
                          <Check className="w-3 h-3 text-green-500" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                    <p className="text-sm font-medium">
                      {(generatedScript.content as ScriptContent).cta}
                    </p>
                  </div>

                  {/* Hashtags */}
                  <div className="p-3 rounded-md bg-muted">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold uppercase text-muted-foreground">
                        Hashtags
                      </span>
                      <button
                        onClick={() =>
                          copyToClipboard(
                            (generatedScript.content as ScriptContent).hashtags.join(
                              ' '
                            ),
                            'hashtags'
                          )
                        }
                        className="p-1 rounded hover:bg-background transition-colors"
                      >
                        {copiedSection === 'hashtags' ? (
                          <Check className="w-3 h-3 text-green-500" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(generatedScript.content as ScriptContent).hashtags.map(
                        (tag) => (
                          <span
                            key={tag}
                            className="px-2 py-1 rounded text-xs bg-secondary text-secondary-foreground"
                          >
                            {tag}
                          </span>
                        )
                      )}
                    </div>
                  </div>

                  {/* Meta info */}
                  <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t border-border">
                    <span>
                      Thời lượng ước tính:{' '}
                      {(generatedScript.content as ScriptContent).estimatedDuration}s
                    </span>
                    <span>{generatedScript.llmProvider}</span>
                  </div>
                </div>
              </div>

              {/* Generate Video Button */}
              <button
                onClick={() => {
                  // TODO: Navigate to video generation page
                  showNotification('Tính năng tạo video sẽ có trong Phase 5', 'info')
                }}
                className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-medium bg-green-600 text-white hover:bg-green-700 transition-colors"
              >
                <Play className="w-5 h-5" />
                Tạo Video Từ Kịch Bản
              </button>
            </>
          ) : (
            /* Placeholder */
            <div className="p-8 rounded-lg border border-border bg-card text-center">
              <Wand2 className="w-12 h-12 mx-auto mb-3 text-muted-foreground" />
              <p className="text-muted-foreground">
                Chọn sản phẩm và nhấn "Tạo Kịch Bản" để bắt đầu
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
