import { AlertCircle, RefreshCw } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ErrorDisplayProps {
  title?: string
  message: string
  onRetry?: () => void
  className?: string
}

export function ErrorDisplay({
  title = 'Có lỗi xảy ra',
  message,
  onRetry,
  className,
}: ErrorDisplayProps) {
  return (
    <div className={cn('p-6 rounded-lg border border-red-200 bg-red-50 dark:bg-red-900/10 dark:border-red-900', className)}>
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <h3 className="font-semibold text-red-800 dark:text-red-200 mb-1">{title}</h3>
          <p className="text-sm text-red-600 dark:text-red-300">{message}</p>
        </div>
        {onRetry && (
          <button
            onClick={onRetry}
            className="flex items-center gap-1 px-3 py-1.5 text-sm bg-red-100 hover:bg-red-200 text-red-700 rounded-md transition-colors dark:bg-red-900/30 dark:hover:bg-red-900/50 dark:text-red-300"
          >
            <RefreshCw className="w-4 h-4" />
            Thử lại
          </button>
        )}
      </div>
    </div>
  )
}

interface InlineErrorProps {
  message: string
  className?: string
}

export function InlineError({ message, className }: InlineErrorProps) {
  return (
    <p className={cn('text-sm text-red-500 flex items-center gap-1', className)}>
      <AlertCircle className="w-4 h-4" />
      {message}
    </p>
  )
}
