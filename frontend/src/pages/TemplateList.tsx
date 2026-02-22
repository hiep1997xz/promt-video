import { useEffect, useState } from 'react'
import { Filter, Plus, X } from 'lucide-react'
import { useTemplateStore } from '@/store/useTemplateStore'
import { useStore } from '@/store/useStore'
import TemplateCard from '@/components/TemplateCard'
import TemplateForm from '@/components/TemplateForm'
import { cn } from '@/lib/utils'
import type { TemplateCreateInput } from '@/types'

const platforms = [
  { value: '', label: 'Tất cả platforms' },
  { value: 'tiktok', label: 'TikTok Shop' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'shopee', label: 'Shopee' },
]

const videoTypes = [
  { value: '', label: 'Tất cả loại video' },
  { value: 'avatar', label: 'Avatar Talking Head' },
  { value: 'slideshow', label: 'Product Slideshow' },
  { value: 'text-to-video', label: 'Text to Video' },
]

export default function TemplateList() {
  const {
    templates,
    filters,
    isLoading,
    error,
    fetchTemplates,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    selectTemplate,
    selectedTemplate,
    setFilters,
    clearFilters,
  } = useTemplateStore()

  const { showNotification } = useStore()

  const [showForm, setShowForm] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Fetch templates on mount and when filters change
  useEffect(() => {
    fetchTemplates()
  }, [filters])

  const handleAddTemplate = () => {
    selectTemplate(null)
    setShowForm(true)
  }

  const handleEditTemplate = (template: (typeof templates)[0]) => {
    selectTemplate(template)
    setShowForm(true)
  }

  const handleDeleteTemplate = async (id: string) => {
    if (!confirm('Bạn có chắc muốn xóa template này?')) {
      return
    }

    try {
      await deleteTemplate(id)
      showNotification('Đã xóa template', 'success')
    } catch (error) {
      showNotification('Không thể xóa template', 'error')
    }
  }

  const handleSubmitForm = async (data: TemplateCreateInput) => {
    setIsSubmitting(true)
    try {
      if (selectedTemplate) {
        await updateTemplate(selectedTemplate.id, data)
        showNotification('Đã cập nhật template', 'success')
      } else {
        await createTemplate(data)
        showNotification('Đã thêm template mới', 'success')
      }
      setShowForm(false)
      selectTemplate(null)
    } catch (error) {
      showNotification(
        error instanceof Error ? error.message : 'Không thể lưu template',
        'error'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancelForm = () => {
    setShowForm(false)
    selectTemplate(null)
  }

  const hasActiveFilters = filters.platform || filters.videoType

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Templates</h1>
          <p className="text-sm text-muted-foreground">
            {templates.length} templates
          </p>
        </div>
        <button
          onClick={handleAddTemplate}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Thêm template
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 mb-6">
        {/* Filter toggle */}
        <button
          onClick={() => setShowForm(false)}
          className={cn(
            'flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors',
            hasActiveFilters
              ? 'border-primary bg-primary/10 text-primary'
              : 'border-input hover:bg-secondary'
          )}
        >
          <Filter className="w-5 h-5" />
          Filters
          {hasActiveFilters && (
            <span className="ml-1 px-1.5 py-0.5 rounded-full text-xs bg-primary text-primary-foreground">
              {[filters.platform, filters.videoType].filter(Boolean).length
              }
            </span>
          )}
        </button>

        {/* Platform filter */}
        <select
          value={filters.platform || ''}
          onChange={(e) => setFilters({ platform: e.target.value || undefined })}
          className="px-3 py-2 rounded-lg border border-input bg-background"
        >
          {platforms.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>

        {/* Video type filter */}
        <select
          value={filters.videoType || ''}
          onChange={(e) =>
            setFilters({ videoType: e.target.value || undefined })
          }
          className="px-3 py-2 rounded-lg border border-input bg-background"
        >
          {videoTypes.map((vt) => (
            <option key={vt.value} value={vt.value}>
              {vt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Active filters display */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2 mb-4">
          {filters.platform && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-secondary text-secondary-foreground text-sm">
              Platform: {platforms.find((p) => p.value === filters.platform)?.label}
              <button
                onClick={() => setFilters({ platform: undefined })}
                className="hover:text-destructive"
              >
                <X className="w-4 h-4" />
              </button>
            </span>
          )}
          {filters.videoType && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-secondary text-secondary-foreground text-sm">
              Type: {videoTypes.find((t) => t.value === filters.videoType)?.label}
              <button
                onClick={() => setFilters({ videoType: undefined })}
                className="hover:text-destructive"
              >
                <X className="w-4 h-4" />
              </button>
            </span>
          )}
          <button
            onClick={clearFilters}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Error state */}
      {error && (
        <div className="p-4 mb-6 rounded-lg bg-destructive/10 text-destructive">
          {error}
        </div>
      )}

      {/* Loading state */}
      {isLoading && templates.length === 0 ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : templates.length === 0 ? (
        /* Empty state */
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
            <Plus className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold mb-2">Chưa có template nào</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Thêm template đầu tiên để bắt đầu tạo video
          </p>
          <button
            onClick={handleAddTemplate}
            className="px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Thêm template
          </button>
        </div>
      ) : (
        /* Templates grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {templates.map((template) => (
            <TemplateCard
              key={template.id}
              template={template}
              onEdit={handleEditTemplate}
              onDelete={handleDeleteTemplate}
            />
          ))}
        </div>
      )}

      {/* Template Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
          <div className="w-full max-w-3xl my-8 rounded-lg bg-card shadow-xl">
            <div className="p-6">
              <TemplateForm
                template={selectedTemplate || undefined}
                onSubmit={handleSubmitForm}
                onCancel={handleCancelForm}
                isLoading={isSubmitting}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
