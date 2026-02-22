import { useState, useEffect } from 'react'
import {
  Layers,
  Check,
  ChevronRight,
  Play,
  RefreshCw,
  Clock,
  CheckCircle,
  XCircle,
} from 'lucide-react'
import { useProductStore } from '@/store/useProductStore'
import { useTemplateStore } from '@/store/useTemplateStore'
import { useStore } from '@/store/useStore'
import { batchApi } from '@/services/api'
import { cn, formatDateTime } from '@/lib/utils'
import type { Template, BatchJob } from '@/types'

const batchTypes = [
  { value: 'scripts', label: 'Tạo Kịch Bản', icon: Layers },
  { value: 'videos', label: 'Tạo Video', icon: Play },
]

const videoTypes = [
  { value: 'avatar', label: 'Avatar Talking Head' },
  { value: 'slideshow', label: 'Product Slideshow' },
  { value: 'text-to-video', label: 'Text to Video' },
]

export default function BatchProcess() {
  const { products, fetchProducts } = useProductStore()
  const { templates, fetchTemplates } = useTemplateStore()
  const { showNotification } = useStore()

  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [batchType, setBatchType] = useState<'scripts' | 'videos'>('scripts')
  const [selectedProductIds, setSelectedProductIds] = useState<Set<string>>(new Set())
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null)
  const [platform, setPlatform] = useState('tiktok')
  const [videoType, setVideoType] = useState('avatar')
  const [scriptIds] = useState<string[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Batch job tracking
  const [activeBatchJob, setActiveBatchJob] = useState<BatchJob | null>(null)
  const [batchJobs, setBatchJobs] = useState<BatchJob[]>([])

  // Fetch data on mount
  useEffect(() => {
    fetchProducts()
    fetchTemplates()
    fetchBatchJobs()
  }, [])

  // Auto-refresh for active batch jobs
  useEffect(() => {
    const hasActiveJob =
      activeBatchJob &&
      (activeBatchJob.status === 'pending' || activeBatchJob.status === 'processing')

    if (!hasActiveJob) return

    const interval = setInterval(() => {
      fetchBatchJobs()
    }, 3000) // Refresh every 3 seconds

    return () => clearInterval(interval)
  }, [activeBatchJob])

  const fetchBatchJobs = async () => {
    try {
      const response = await batchApi.listJobs()
      setBatchJobs(response.data.data)

      // Update active job
      const currentActive = response.data.data.find(
        (job) => job.id === activeBatchJob?.id
      )
      if (currentActive) {
        setActiveBatchJob(currentActive)
      } else if (activeBatchJob?.status !== 'completed') {
        // Active job completed
        setActiveBatchJob(currentActive || null)
      }
    } catch (error) {
      console.error('Failed to fetch batch jobs', error)
    }
  }

  const toggleProductSelection = (productId: string) => {
    const newSelection = new Set(selectedProductIds)
    if (newSelection.has(productId)) {
      newSelection.delete(productId)
    } else {
      newSelection.add(productId)
    }
    setSelectedProductIds(newSelection)
  }

  const selectAllProducts = () => {
    const filteredProducts = products.filter(
      (p) => !platform || p.platform === platform
    )
    setSelectedProductIds(new Set(filteredProducts.map((p) => p.id)))
  }

  const clearProductSelection = () => {
    setSelectedProductIds(new Set())
  }

  const handleStartBatch = async () => {
    if (batchType === 'scripts') {
      await startScriptBatch()
    } else {
      await startVideoBatch()
    }
  }

  const startScriptBatch = async () => {
    if (selectedProductIds.size === 0) {
      showNotification('Vui lòng chọn ít nhất một sản phẩm', 'error')
      return
    }

    if (!selectedTemplate) {
      showNotification('Vui lòng chọn template', 'error')
      return
    }

    setIsSubmitting(true)

    try {
      const response = await batchApi.generateScripts(
        Array.from(selectedProductIds),
        selectedTemplate.id,
        platform,
        videoType
      )

      setActiveBatchJob(response.data.data)
      setStep(3)
      showNotification('Đã bắt đầu tạo kịch bản hàng loạt', 'success')
    } catch (error) {
      showNotification(
        error instanceof Error ? error.message : 'Không thể tạo batch',
        'error'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const startVideoBatch = async () => {
    if (scriptIds.length === 0) {
      showNotification('Không có script nào để tạo video', 'error')
      return
    }

    setIsSubmitting(true)

    try {
      const response = await batchApi.generateVideos(scriptIds, videoType)

      setActiveBatchJob(response.data.data)
      setStep(3)
      showNotification('Đã bắt đầu tạo video hàng loạt', 'success')
    } catch (error) {
      showNotification(
        error instanceof Error ? error.message : 'Không thể tạo batch',
        'error'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetBatch = () => {
    setStep(1)
    setSelectedProductIds(new Set())
    setSelectedTemplate(null)
    setActiveBatchJob(null)
  }

  const getProgress = (job: BatchJob) => {
    if (job.status === 'completed' || job.status === 'failed') {
      return job.status === 'completed' ? 100 : 0
    }
    return job.totalItems > 0
      ? Math.round(((job.completedItems + job.failedItems) / job.totalItems) * 100)
      : 0
  }

  const getJobIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-5 h-5 text-yellow-500" />
      case 'processing':
        return <RefreshCw className="w-5 h-5 text-blue-500 animate-spin" />
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-500" />
      case 'failed':
        return <XCircle className="w-5 h-5 text-red-500" />
      default:
        return <Clock className="w-5 h-5 text-muted-foreground" />
    }
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold mb-2">Xử Lý Hàng Loạt</h1>
        <p className="text-muted-foreground">
          Tạo kịch bản và video cho nhiều sản phẩm cùng lúc
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Step indicator */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => step > 1 && setStep(1)}
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors',
                step >= 1
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground cursor-pointer'
              )}
            >
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-current text-background text-xs">
                1
              </span>
              Chọn sản phẩm
              {step > 1 && <ChevronRight className="w-4 h-4" />}
            </button>

            {batchType === 'scripts' && (
              <button
                onClick={() => step > 2 && setStep(2)}
                className={cn(
                  'flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors',
                  step >= 2
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground cursor-pointer'
                )}
              >
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-current text-background text-xs">
                  2
                </span>
                Chọn template
                {step > 2 && <ChevronRight className="w-4 h-4" />}
              </button>
            )}

            <button
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors',
                step >= 3
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground cursor-pointer'
              )}
            >
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-current text-background text-xs">
                {batchType === 'scripts' ? '3' : '2'}
              </span>
              Xử lý
            </button>
          </div>

          {/* Step 1: Select products */}
          {step === 1 && (
            <div className="p-6 rounded-lg border border-border bg-card">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">1. Chọn Sản Phẩm</h2>
                <div className="flex items-center gap-2">
                  <button
                    onClick={selectAllProducts}
                    className="text-sm text-primary hover:underline"
                  >
                    Chọn tất cả
                  </button>
                  <button
                    onClick={clearProductSelection}
                    className="text-sm text-muted-foreground hover:underline"
                  >
                    Bỏ chọn
                  </button>
                  <span className="text-sm text-muted-foreground">
                    {selectedProductIds.size} đã chọn
                  </span>
                </div>
              </div>

              {/* Platform filter */}
              <div className="mb-4">
                <select
                  value={platform}
                  onChange={(e) => {
                    setPlatform(e.target.value)
                    setSelectedProductIds(new Set()) // Clear selection on filter change
                  }}
                  className="px-3 py-2 rounded-md border border-input bg-background"
                >
                  <option value="">Tất cả platforms</option>
                  <option value="tiktok">TikTok Shop</option>
                  <option value="facebook">Facebook</option>
                  <option value="shopee">Shopee</option>
                </select>
              </div>

              {/* Products grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-96 overflow-y-auto">
                {products
                  .filter((p) => !platform || p.platform === platform)
                  .map((product) => (
                    <div
                      key={product.id}
                      onClick={() => toggleProductSelection(product.id)}
                      className={cn(
                        'p-3 rounded-lg border cursor-pointer transition-colors',
                        selectedProductIds.has(product.id)
                          ? 'border-primary bg-primary/10'
                          : 'border-border hover:bg-secondary'
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <div className="mt-1">
                          <div
                            className={cn(
                              'w-5 h-5 rounded border flex items-center justify-center',
                              selectedProductIds.has(product.id)
                                ? 'bg-primary border-primary'
                                : 'border-border'
                            )}
                          >
                            {selectedProductIds.has(product.id) && (
                              <Check className="w-3 h-3 text-primary-foreground" />
                            )}
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">
                            {product.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {product.platform} • {product.category || 'No category'}
                          </p>
                          {product.price && (
                            <p className="text-sm font-semibold text-primary mt-1">
                              {new Intl.NumberFormat('vi-VN', {
                                style: 'currency',
                                currency: 'VND',
                              }).format(product.price)}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* Step 2: Select template (scripts only) */}
          {step === 2 && batchType === 'scripts' && (
            <div className="p-6 rounded-lg border border-border bg-card">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">2. Chọn Template</h2>
                <button
                  onClick={() => {
                    setSelectedTemplate(null)
                    setStep(1)
                  }}
                  className="text-sm text-muted-foreground hover:underline"
                >
                  Quay lại
                </button>
              </div>

              {/* Summary */}
              <div className="p-3 rounded-md bg-muted mb-4">
                <p className="text-sm">
                  <span className="font-medium">{selectedProductIds.size}</span> sản
                  phẩm đã chọn
                </p>
              </div>

              {/* Templates list */}
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {templates.map((template) => (
                  <button
                    key={template.id}
                    onClick={() => setSelectedTemplate(template)}
                    className={cn(
                      'w-full p-4 rounded-lg border text-left transition-colors',
                      selectedTemplate?.id === template.id
                        ? 'border-primary bg-primary/10'
                        : 'border-border hover:bg-secondary'
                    )}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium">{template.name}</span>
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded text-xs',
                          selectedTemplate?.id === template.id
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-secondary text-secondary-foreground'
                        )}
                      >
                        {template.platform}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {template.content}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 3: Progress */}
          {step === 3 && activeBatchJob && (
            <div className="p-6 rounded-lg border border-border bg-card">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">Đang xử lý...</h2>
                {activeBatchJob.status === 'completed' && (
                  <button
                    onClick={resetBatch}
                    className="text-sm text-primary hover:underline"
                  >
                    Tạo batch mới
                  </button>
                )}
              </div>

              {/* Progress bar */}
              <div className="mb-4">
                <div className="flex items-center justify-between text-sm mb-2">
                  <span>Tiến độ</span>
                  <span>
                    {activeBatchJob.completedItems}/{activeBatchJob.totalItems}
                  </span>
                </div>
                <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${getProgress(activeBatchJob)}%` }}
                  />
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="p-3 rounded-md bg-muted">
                  <p className="text-2xl font-bold text-blue-500">
                    {activeBatchJob.completedItems}
                  </p>
                  <p className="text-xs text-muted-foreground">Hoàn thành</p>
                </div>
                <div className="p-3 rounded-md bg-muted">
                  <p className="text-2xl font-bold text-red-500">
                    {activeBatchJob.failedItems}
                  </p>
                  <p className="text-xs text-muted-foreground">Thất bại</p>
                </div>
                <div className="p-3 rounded-md bg-muted">
                  <p className="text-2xl font-bold">
                    {activeBatchJob.totalItems}
                  </p>
                  <p className="text-xs text-muted-foreground">Tổng</p>
                </div>
              </div>

              {activeBatchJob.status === 'completed' && (
                <div className="mt-4 p-4 rounded-md bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-200">
                  <p className="font-medium">Hoàn thành!</p>
                  <p className="text-sm mt-1">
                    {batchType === 'scripts'
                      ? 'Các kịch bản đã được tạo thành công'
                      : 'Các video đã được tạo thành công'}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Batch type selection */}
          <div className="p-6 rounded-lg border border-border bg-card">
            <h2 className="font-semibold mb-4">Loại Xử Lý</h2>
            <div className="space-y-2">
              {batchTypes.map((type) => {
                const Icon = type.icon
                return (
                  <button
                    key={type.value}
                    onClick={() => {
                      setBatchType(type.value as 'scripts' | 'videos')
                      setStep(1)
                    }}
                    className={cn(
                      'w-full flex items-center gap-3 p-3 rounded-lg border transition-colors',
                      batchType === type.value
                        ? 'border-primary bg-primary/10'
                        : 'border-border hover:bg-secondary'
                    )}
                  >
                    <Icon className="w-5 h-5" />
                    <div className="text-left">
                      <p className="font-medium text-sm">{type.label}</p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Settings */}
          {batchType === 'scripts' && (
            <div className="p-6 rounded-lg border border-border bg-card">
              <h2 className="font-semibold mb-4">Cấu Hình</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Platform
                  </label>
                  <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value)}
                    className="w-full px-3 py-2 rounded-md border border-input bg-background"
                    disabled={step > 1}
                  >
                    <option value="tiktok">TikTok Shop</option>
                    <option value="facebook">Facebook</option>
                    <option value="shopee">Shopee</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Loại Video
                  </label>
                  <select
                    value={videoType}
                    onChange={(e) => setVideoType(e.target.value)}
                    className="w-full px-3 py-2 rounded-md border border-input bg-background"
                    disabled={step > 1}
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
          )}

          {/* Video batch settings */}
          {batchType === 'videos' && (
            <div className="p-6 rounded-lg border border-border bg-card">
              <h2 className="font-semibold mb-4">Cấu Hình</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Loại Video
                  </label>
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

                <div className="p-3 rounded-md bg-muted">
                  <p className="text-sm">
                    <span className="font-medium">{scriptIds.length}</span> scripts
                    available
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Tạo scripts trước để chọn video generation
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Start button */}
          {step < 3 && (
            <button
              onClick={handleStartBatch}
              disabled={
                isSubmitting ||
                (batchType === 'scripts' &&
                  (!selectedTemplate || selectedProductIds.size === 0)) ||
                (batchType === 'videos' && scriptIds.length === 0)
              }
              className={cn(
                'w-full flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors',
                isSubmitting ||
                  (batchType === 'scripts' &&
                    (!selectedTemplate || selectedProductIds.size === 0)) ||
                  (batchType === 'videos' && scriptIds.length === 0)
                  ? 'bg-muted text-muted-foreground cursor-not-allowed'
                  : 'bg-primary text-primary-foreground hover:bg-primary/90'
              )}
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  Đang xử lý...
                </>
              ) : (
                <>
                  <Play className="w-5 h-5" />
                  Bắt đầu
                </>
              )}
            </button>
          )}

          {/* Recent batch jobs */}
          <div className="p-6 rounded-lg border border-border bg-card">
            <h2 className="font-semibold mb-4">Batch Gần Đây</h2>
            <div className="space-y-3">
              {batchJobs.slice(0, 5).map((job) => (
                <div
                  key={job.id}
                  className="p-3 rounded-md bg-secondary/50"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {getJobIcon(job.status)}
                      <span className="text-sm font-medium capitalize">
                        {job.type.replace('_', ' ')}
                      </span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(job.createdAt)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span>
                      {job.completedItems}/{job.totalItems} items
                    </span>
                    <div className="w-24 h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary transition-all"
                        style={{ width: `${getProgress(job)}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
