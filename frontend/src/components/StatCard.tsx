import { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface StatCardProps {
  label: string
  value: string | number
  icon?: ReactNode
  trend?: {
    value: number
    isPositive: boolean
  }
  className?: string
  color?: string
}

export function StatCard({
  label,
  value,
  icon,
  trend,
  className,
  color = 'text-primary',
}: StatCardProps) {
  return (
    <div className={cn('p-4 rounded-lg border border-border bg-card', className)}>
      <div className="flex items-center justify-between mb-2">
        {icon && <div className={color}>{icon}</div>}
        {trend && (
          <span
            className={cn(
              'text-xs font-medium flex items-center gap-1',
              trend.isPositive ? 'text-green-500' : 'text-red-500'
            )}
          >
            {trend.isPositive ? '↑' : '↓'} {Math.abs(trend.value)}%
          </span>
        )}
      </div>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs text-muted-foreground mt-1">{label}</p>
    </div>
  )
}

interface ProgressCardProps {
  title: string
  current: number
  total: number
  unit?: string
  className?: string
  color?: string
}

export function ProgressCard({
  title,
  current,
  total,
  unit = '',
  className,
  color = 'bg-primary',
}: ProgressCardProps) {
  const percentage = total > 0 ? (current / total) * 100 : 0

  return (
    <div className={cn('p-4 rounded-lg border border-border bg-card', className)}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium">{title}</span>
        <span className="text-xs text-muted-foreground">
          {current}/{total} {unit}
        </span>
      </div>
      <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
        <div
          className={cn('h-full transition-all duration-300', color)}
          style={{ width: `${Math.min(percentage, 100)}%` }}
        />
      </div>
      <p className="text-xs text-muted-foreground mt-1">
        {percentage.toFixed(1)}% hoàn thành
      </p>
    </div>
  )
}
