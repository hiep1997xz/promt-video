import { useState, useEffect } from 'react'
import { LoadingSpinner } from './LoadingSpinner'
import { ErrorDisplay } from './ErrorDisplay'

interface UseAsyncReturn<T> {
  data: T | null
  loading: boolean
  error: Error | null
  refetch: () => Promise<void>
}

export function useAsync<T>(
  asyncFunction: () => Promise<T>,
  dependencies: any[] = []
): UseAsyncReturn<T> {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const refetch = async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await asyncFunction()
      setData(result)
    } catch (err) {
      setError(err as Error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refetch()
  }, dependencies)

  return { data, loading, error, refetch }
}

interface AsyncContentProps<T> {
  asyncFunction: () => Promise<T>
  dependencies?: any[]
  children: (data: T, refetch: () => Promise<void>) => React.ReactNode
  loadingComponent?: React.ReactNode
  errorComponent?: (error: Error, refetch: () => Promise<void>) => React.ReactNode
}

export function AsyncContent<T>({
  asyncFunction,
  dependencies = [],
  children,
  loadingComponent,
  errorComponent,
}: AsyncContentProps<T>) {
  const { data, loading, error, refetch } = useAsync(asyncFunction, dependencies)

  if (loading) {
    return <>{loadingComponent || <LoadingSpinner size="lg" />}</>
  }

  if (error) {
    return (
      <>
        {errorComponent || (
          <div className="flex justify-center py-12">
            <ErrorDisplay
              message={error.message}
              onRetry={() => refetch()}
            />
          </div>
        )}
      </>
    )
  }

  if (!data) {
    return (
      <div className="flex justify-center py-12">
        <p className="text-muted-foreground">Không có dữ liệu</p>
      </div>
    )
  }

  return <>{children(data, refetch)}</>
}
