import { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface EmptyStateProps {
  icon?: LucideIcon
  title: string
  description: string
  action?: {
    label: string
    onClick: () => void
  }
  className?: string
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center py-12 text-center', className)}>
      {Icon && (
        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
          <Icon className="w-8 h-8 text-muted-foreground" />
        </div>
      )}
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      <p className="text-muted-foreground mb-6 max-w-md">{description}</p>
      {action && (
        <button
          onClick={action.onClick}
          className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
        >
          {action.label}
        </button>
      )}
    </div>
  )
}

interface ListEmptyStateProps {
  type: 'products' | 'templates' | 'videos' | 'scripts' | 'jobs'
  onAction?: () => void
}

export function ListEmptyState({ type, onAction }: ListEmptyStateProps) {
  const states = {
    products: {
      icon: null as any,
      title: 'Chưa có sản phẩm nào',
      description: 'Bắt đầu bằng cách thêm sản phẩm affiliate đầu tiên của bạn',
      actionLabel: 'Thêm sản phẩm',
    },
    templates: {
      icon: null as any,
      title: 'Chưa có template nào',
      description: 'Tạo template kịch bản để sử dụng cho các video',
      actionLabel: 'Tạo template',
    },
    videos: {
      icon: null as any,
      title: 'Chưa có video nào',
      description: 'Tạo video đầu tiên từ kịch bản có sẵn',
      actionLabel: 'Tạo video',
    },
    scripts: {
      icon: null as any,
      title: 'Chưa có kịch bản nào',
      description: 'Tạo kịch bản bằng AI từ sản phẩm của bạn',
      actionLabel: 'Tạo kịch bản',
    },
    jobs: {
      icon: null as any,
      title: 'Chưa có batch job nào',
      description: 'Tạo batch job để xử lý nhiều sản phẩm cùng lúc',
      actionLabel: 'Tạo batch',
    },
  }

  const state = states[type]

  return (
    <EmptyState
      title={state.title}
      description={state.description}
      action={
        onAction
          ? { label: state.actionLabel, onClick: onAction }
          : undefined
      }
    />
  )
}
