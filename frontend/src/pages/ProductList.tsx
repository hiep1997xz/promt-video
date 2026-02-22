import { useEffect, useState } from 'react'
import { Search, Plus, Filter, X } from 'lucide-react'
import { useProductStore } from '@/store/useProductStore'
import { useStore } from '@/store/useStore'
import ProductCard from '@/components/ProductCard'
import ProductForm from '@/components/ProductForm'
import { cn } from '@/lib/utils'
import type { ProductCreateInput, ProductUpdateInput } from '@/types'

const platforms = [
  { value: '', label: 'Tất cả platforms' },
  { value: 'tiktok', label: 'TikTok Shop' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'shopee', label: 'Shopee' },
]

const categories = [
  { value: '', label: 'Tất cả danh mục' },
  { value: 'Thời trang', label: 'Thời trang' },
  { value: 'Điện tử', label: 'Điện tử' },
  { value: 'Nhà cửa', label: 'Nhà cửa' },
  { value: 'Làm đẹp', label: 'Làm đẹp' },
  { value: 'Sức khỏe', label: 'Sức khỏe' },
  { value: 'Thể thao', label: 'Thể thao' },
  { value: 'Đồ chơi', label: 'Đồ chơi' },
  { value: 'Sách', label: 'Sách' },
  { value: 'Khác', label: 'Khác' },
]

export default function ProductList() {
  const {
    products,
    filters,
    isLoading,
    error,
    fetchProducts,
    createProduct,
    updateProduct,
    deleteProduct,
    selectProduct,
    selectedProduct,
    setFilters,
    clearFilters,
  } = useProductStore()

  const { showNotification } = useStore()

  const [showForm, setShowForm] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [searchInput, setSearchInput] = useState(filters.search || '')

  // Fetch products on mount and when filters change
  useEffect(() => {
    fetchProducts()
  }, [filters])

  // Handle search debounce
  useEffect(() => {
    const timeout = setTimeout(() => {
      setFilters({ search: searchInput || undefined })
    }, 500)

    return () => clearTimeout(timeout)
  }, [searchInput, setFilters])

  const handleAddProduct = () => {
    selectProduct(null)
    setShowForm(true)
  }

  const handleEditProduct = (product: (typeof products)[0]) => {
    selectProduct(product)
    setShowForm(true)
  }

  const handleDeleteProduct = async (id: string) => {
    if (!confirm('Bạn có chắc muốn xóa sản phẩm này?')) {
      return
    }

    try {
      await deleteProduct(id)
      showNotification('Đã xóa sản phẩm', 'success')
    } catch (error) {
      showNotification('Không thể xóa sản phẩm', 'error')
    }
  }

  const handleSubmitForm = async (data: ProductCreateInput | ProductUpdateInput) => {
    setIsSubmitting(true)
    try {
      if (selectedProduct) {
        await updateProduct(selectedProduct.id, data)
        showNotification('Đã cập nhật sản phẩm', 'success')
      } else {
        await createProduct(data as ProductCreateInput)
        showNotification('Đã thêm sản phẩm mới', 'success')
      }
      setShowForm(false)
      selectProduct(null)
    } catch (error) {
      showNotification(
        error instanceof Error ? error.message : 'Không thể lưu sản phẩm',
        'error'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancelForm = () => {
    setShowForm(false)
    selectProduct(null)
  }

  const hasActiveFilters =
    filters.platform || filters.category || filters.search

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Sản phẩm</h1>
          <p className="text-sm text-muted-foreground">
            {products.length} sản phẩm
          </p>
        </div>
        <button
          onClick={handleAddProduct}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Thêm sản phẩm
        </button>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Tìm kiếm sản phẩm..."
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-input bg-background"
          />
        </div>

        {/* Filter toggle */}
        <button
          onClick={() => setShowFilters(!showFilters)}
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
              {[filters.platform, filters.category, filters.search].filter(Boolean).length}
            </span>
          )}
        </button>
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
          {filters.category && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-secondary text-secondary-foreground text-sm">
              Category: {filters.category}
              <button
                onClick={() => setFilters({ category: undefined })}
                className="hover:text-destructive"
              >
                <X className="w-4 h-4" />
              </button>
            </span>
          )}
          {filters.search && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-secondary text-secondary-foreground text-sm">
              Search: {filters.search}
              <button
                onClick={() => {
                  setSearchInput('')
                  setFilters({ search: undefined })
                }}
                className="hover:text-destructive"
              >
                <X className="w-4 h-4" />
              </button>
            </span>
          )}
          <button
            onClick={() => {
              setSearchInput('')
              clearFilters()
            }}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Filter panel */}
      {showFilters && (
        <div className="p-4 mb-6 rounded-lg border border-border bg-card">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Platform filter */}
            <div>
              <label htmlFor="filter-platform" className="block text-sm font-medium mb-2">
                Platform
              </label>
              <select
                id="filter-platform"
                value={filters.platform || ''}
                onChange={(e) => setFilters({ platform: e.target.value || undefined })}
                className="w-full px-3 py-2 rounded-md border border-input bg-background"
              >
                {platforms.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Category filter */}
            <div>
              <label htmlFor="filter-category" className="block text-sm font-medium mb-2">
                Danh mục
              </label>
              <select
                id="filter-category"
                value={filters.category || ''}
                onChange={(e) => setFilters({ category: e.target.value || undefined })}
                className="w-full px-3 py-2 rounded-md border border-input bg-background"
              >
                {categories.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Error state */}
      {error && (
        <div className="p-4 mb-6 rounded-lg bg-destructive/10 text-destructive">
          {error}
        </div>
      )}

      {/* Loading state */}
      {isLoading && products.length === 0 ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : products.length === 0 ? (
        /* Empty state */
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
            <Plus className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold mb-2">Chưa có sản phẩm nào</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Thêm sản phẩm đầu tiên để bắt đầu
          </p>
          <button
            onClick={handleAddProduct}
            className="px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Thêm sản phẩm
          </button>
        </div>
      ) : (
        /* Products grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onEdit={handleEditProduct}
              onDelete={handleDeleteProduct}
            />
          ))}
        </div>
      )}

      {/* Product Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-lg bg-card shadow-xl">
            <div className="p-6">
              <ProductForm
                product={selectedProduct || undefined}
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
