import { useState } from 'react'
import { X, Plus, Trash2, Info } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Template, TemplateCreateInput } from '@/types'

interface TemplateFormProps {
  template?: Template
  onSubmit: (data: TemplateCreateInput) => Promise<void>
  onCancel: () => void
  isLoading?: boolean
}

const platforms = [
  { value: 'tiktok', label: 'TikTok Shop' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'shopee', label: 'Shopee' },
]

const videoTypes = [
  { value: 'avatar', label: 'Avatar Talking Head', description: 'Video with AI avatar speaking' },
  {
    value: 'slideshow',
    label: 'Product Slideshow',
    description: 'Video with product images slideshow',
  },
  {
    value: 'text-to-video',
    label: 'Text to Video',
    description: 'AI-generated video from text description',
  },
]

const defaultVariables = {
  product_name: 'Tên sản phẩm',
  price: 'Giá bán',
  original_price: 'Giá gốc',
  benefits: 'Danh sách lợi ích',
  cta: 'Call to action',
  hashtag: 'Hashtags cho platform',
  discount: 'Phần trăm giảm giá',
}

export default function TemplateForm({
  template,
  onSubmit,
  onCancel,
  isLoading = false,
}: TemplateFormProps) {
  const isEditing = !!template

  const [formData, setFormData] = useState({
    name: template?.name || '',
    platform: template?.platform || 'tiktok',
    videoType: template?.videoType || 'avatar',
    content: template?.content || '',
    variables: template?.variables || {},
  })

  const [newVarKey, setNewVarKey] = useState('')
  const [newVarLabel, setNewVarLabel] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [showVariables, setShowVariables] = useState(false)

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.name.trim()) {
      newErrors.name = 'Tên template là bắt buộc'
    }

    if (!formData.content.trim()) {
      newErrors.content = 'Nội dung template là bắt buộc'
    }

    // Check for required variables in content
    const contentVars = formData.content.match(/\{(\w+)\}/g) || []
    const missingVars = contentVars
      .map((v) => v.replace(/[{}]/g, ''))
      .filter((key) => !(key in formData.variables))

    if (missingVars.length > 0) {
      newErrors.variables = `Thiếu variables: ${missingVars.join(', ')}`
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    const data: TemplateCreateInput = {
      name: formData.name.trim(),
      platform: formData.platform,
      videoType: formData.videoType,
      content: formData.content.trim(),
      variables: formData.variables,
    }

    await onSubmit(data)
  }

  const handleAddVariable = () => {
    if (!newVarKey.trim()) return

    setFormData({
      ...formData,
      variables: {
        ...formData.variables,
        [newVarKey.trim()]: newVarLabel.trim() || newVarKey.trim(),
      },
    })
    setNewVarKey('')
    setNewVarLabel('')
  }

  const handleRemoveVariable = (key: string) => {
    const newVars = { ...formData.variables }
    delete newVars[key]
    setFormData({ ...formData, variables: newVars })
  }

  const insertVariable = (key: string) => {
    const variable = `{${key}}`
    const textarea = document.getElementById('template-content') as HTMLTextAreaElement
    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const text = formData.content
    const before = text.substring(0, start)
    const after = text.substring(end)

    setFormData({
      ...formData,
      content: before + variable + after,
    })

    // Focus textarea and set cursor after inserted variable
    setTimeout(() => {
      textarea.focus()
      textarea.setSelectionRange(start + variable.length, start + variable.length)
    }, 0)
  }

  const addDefaultVariable = (key: string) => {
    if (key in formData.variables) return

    setFormData({
      ...formData,
      variables: {
        ...formData.variables,
        [key]: defaultVariables[key as keyof typeof defaultVariables],
      },
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">
          {isEditing ? 'Chỉnh sửa template' : 'Thêm template mới'}
        </h2>
        <button
          type="button"
          onClick={onCancel}
          className="p-2 rounded-full hover:bg-secondary transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Name */}
      <div className="space-y-2">
        <label htmlFor="name" className="text-sm font-medium">
          Tên template <span className="text-destructive">*</span>
        </label>
        <input
          id="name"
          type="text"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          className={cn(
            'w-full px-3 py-2 rounded-md border bg-background',
            errors.name ? 'border-destructive' : 'border-input'
          )}
          placeholder="Nhập tên template"
        />
        {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
      </div>

      {/* Platform & Video Type */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <label htmlFor="platform" className="text-sm font-medium">
            Platform <span className="text-destructive">*</span>
          </label>
          <select
            id="platform"
            value={formData.platform}
            onChange={(e) => setFormData({ ...formData, platform: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-input bg-background"
          >
            {platforms.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label htmlFor="videoType" className="text-sm font-medium">
            Loại video <span className="text-destructive">*</span>
          </label>
          <select
            id="videoType"
            value={formData.videoType}
            onChange={(e) => setFormData({ ...formData, videoType: e.target.value })}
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

      {/* Variables */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium">Variables</label>
          <button
            type="button"
            onClick={() => setShowVariables(!showVariables)}
            className="text-xs text-primary hover:underline"
          >
            {showVariables ? 'Ẩn' : 'Hiện'}
          </button>
        </div>

        {/* Add new variable */}
        {showVariables && (
          <div className="p-4 rounded-lg border border-border bg-card space-y-3">
            {/* Default variables */}
            <div>
              <p className="text-xs text-muted-foreground mb-2">Variables mặc định:</p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(defaultVariables).map(([key]) => {
                  const isAdded = key in formData.variables
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => (isAdded ? undefined : addDefaultVariable(key))}
                      disabled={isAdded}
                      className={cn(
                        'px-2 py-1 rounded text-xs font-mono transition-colors',
                        isAdded
                          ? 'bg-secondary text-secondary-foreground cursor-default'
                          : 'bg-primary/10 text-primary hover:bg-primary/20'
                      )}
                    >
                      {`{${key}}`}
                      {isAdded && ' ✓'}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Custom variables */}
            <div className="flex gap-2">
              <input
                type="text"
                value={newVarKey}
                onChange={(e) => setNewVarKey(e.target.value)}
                className="flex-1 px-3 py-2 rounded-md border border-input bg-background font-mono text-sm"
                placeholder="variable_key"
              />
              <input
                type="text"
                value={newVarLabel}
                onChange={(e) => setNewVarLabel(e.target.value)}
                className="flex-1 px-3 py-2 rounded-md border border-input bg-background text-sm"
                placeholder="Label hiển thị"
              />
              <button
                type="button"
                onClick={handleAddVariable}
                className="px-3 py-2 rounded-md bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>

            {/* Variables list */}
            {Object.keys(formData.variables).length > 0 && (
              <div className="space-y-1">
                {Object.entries(formData.variables).map(([key, label]) => (
                  <div
                    key={key}
                    className="flex items-center justify-between p-2 rounded bg-muted"
                  >
                    <div className="flex items-center gap-2">
                      <code className="text-xs font-mono">{`{${key}}`}</code>
                      <span className="text-xs text-muted-foreground">{label}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => insertVariable(key)}
                        className="p-1 rounded hover:bg-secondary transition-colors"
                        title="Insert into content"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveVariable(key)}
                        className="p-1 rounded hover:bg-destructive/10 transition-colors"
                        title="Remove variable"
                      >
                        <Trash2 className="w-3 h-3 text-destructive" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {errors.variables && (
              <p className="text-sm text-destructive flex items-center gap-1">
                <Info className="w-4 h-4" />
                {errors.variables}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label htmlFor="template-content" className="text-sm font-medium">
            Nội dung template <span className="text-destructive">*</span>
          </label>
          <span className="text-xs text-muted-foreground">
            Sử dụng {'{variable}'} cho các biến động
          </span>
        </div>
        <textarea
          id="template-content"
          value={formData.content}
          onChange={(e) => setFormData({ ...formData, content: e.target.value })}
          rows={10}
          className={cn(
            'w-full px-3 py-2 rounded-md border bg-background font-mono text-sm resize-none',
            errors.content ? 'border-destructive' : 'border-input'
          )}
          placeholder="Nhập nội dung template với {variables}..."
        />
        {errors.content && <p className="text-sm text-destructive">{errors.content}</p>}
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-3 pt-4 border-t border-border">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-md border border-input hover:bg-secondary transition-colors"
          disabled={isLoading}
        >
          Hủy
        </button>
        <button
          type="submit"
          className="px-4 py-2 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
          disabled={isLoading}
        >
          {isLoading ? 'Đang lưu...' : isEditing ? 'Cập nhật' : 'Thêm mới'}
        </button>
      </div>
    </form>
  )
}
