import { FileText, Edit2, Trash2 } from 'lucide-react'
import { cn, truncate } from '@/lib/utils'
import type { Template } from '@/types'

interface TemplateCardProps {
  template: Template
  onEdit?: (template: Template) => void
  onDelete?: (id: string) => void
}

const platformColors = {
  tiktok: 'bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200',
  facebook: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  shopee: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
}

const videoTypeColors = {
  avatar: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
  slideshow: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  'text-to-video': 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-200',
}

const videoTypeNames = {
  avatar: 'Avatar Talking Head',
  slideshow: 'Product Slideshow',
  'text-to-video': 'Text to Video',
}

export default function TemplateCard({
  template,
  onEdit,
  onDelete,
}: TemplateCardProps) {
  const variableCount = Object.keys(template.variables || {}).length

  return (
    <div className="p-4 rounded-lg border border-border bg-card hover:shadow-md transition-shadow">
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-primary/10">
            <FileText className="w-4 h-4 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-sm">{template.name}</h3>
            <p className="text-xs text-muted-foreground">v{template.version}</p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1">
          {onEdit && (
            <button
              onClick={() => onEdit(template)}
              className="p-1.5 rounded-md hover:bg-secondary transition-colors"
              title="Edit template"
            >
              <Edit2 className="w-3.5 h-3.5 text-muted-foreground" />
            </button>
          )}
          {onDelete && (
            <button
              onClick={() => onDelete(template.id)}
              className="p-1.5 rounded-md hover:bg-destructive/10 transition-colors"
              title="Delete template"
            >
              <Trash2 className="w-3.5 h-3.5 text-destructive" />
            </button>
          )}
        </div>
      </div>

      {/* Badges */}
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <span
          className={cn(
            'px-2 py-0.5 rounded-full text-xs font-medium capitalize',
            platformColors[template.platform as keyof typeof platformColors] ||
              'bg-gray-100 text-gray-800'
          )}
        >
          {template.platform}
        </span>
        <span
          className={cn(
            'px-2 py-0.5 rounded-full text-xs font-medium capitalize',
            videoTypeColors[template.videoType as keyof typeof videoTypeColors] ||
              'bg-gray-100 text-gray-800'
          )}
        >
          {videoTypeNames[template.videoType as keyof typeof videoTypeNames] ||
            template.videoType}
        </span>
        {variableCount > 0 && (
          <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-secondary text-secondary-foreground">
            {variableCount} variables
          </span>
        )}
      </div>

      {/* Content Preview */}
      <div className="p-3 rounded-md bg-muted text-sm font-mono text-muted-foreground mb-3">
        <div className="line-clamp-3 whitespace-pre-wrap break-words">
          {truncate(template.content, 150)}
        </div>
      </div>

      {/* Variables */}
      {variableCount > 0 && (
        <div className="flex flex-wrap gap-1">
          {Object.entries(template.variables || {}).slice(0, 3).map(([key, label]) => (
            <span
              key={key}
              className="px-2 py-0.5 rounded text-xs bg-secondary text-secondary-foreground"
            >
              {'{'}{key}{'}'}
              {label && `: ${label}`}
            </span>
          ))}
          {variableCount > 3 && (
            <span className="px-2 py-0.5 rounded text-xs bg-secondary text-secondary-foreground">
              +{variableCount - 3} more
            </span>
          )}
        </div>
      )}
    </div>
  )
}
