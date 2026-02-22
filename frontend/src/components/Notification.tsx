import { useEffect } from 'react'
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react'
import { useStore } from '@/store/useStore'
import { cn } from '@/lib/utils'

const icons = {
  success: CheckCircle,
  error: AlertCircle,
  info: Info,
}

const colors = {
  success: 'bg-green-500 text-white',
  error: 'bg-destructive text-destructive-foreground',
  info: 'bg-blue-500 text-white',
}

export default function Notification() {
  const { notification, hideNotification } = useStore()

  useEffect(() => {
    if (notification) {
      const timeout = setTimeout(hideNotification, 3000)
      return () => clearTimeout(timeout)
    }
  }, [notification, hideNotification])

  if (!notification) return null

  const Icon = icons[notification.type]

  return (
    <div className="fixed bottom-4 right-4 z-50 animate-in slide-in-from-right">
      <div
        className={cn(
          'flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg',
          colors[notification.type]
        )}
      >
        <Icon className="w-5 h-5 flex-shrink-0" />
        <p className="text-sm font-medium">{notification.message}</p>
        <button
          onClick={hideNotification}
          className="p-1 rounded-full hover:bg-black/10 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
