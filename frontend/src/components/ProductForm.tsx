import { useState } from 'react'
import { X, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Product, ProductCreateInput, ProductUpdateInput } from '@/types'

interface ProductFormProps {
  product?: Product
  onSubmit: (data: ProductCreateInput | ProductUpdateInput) => Promise<void>
  onCancel: () => void
  isLoading?: boolean
}

const platforms = [
  { value: 'tiktok', label: 'TikTok Shop' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'shopee', label: 'Shopee' },
]

const defaultCategories = [
  'Thời trang',
  'Điện tử',
  'Nhà cửa',
  'Làm đẹp',
  'Sức khỏe',
  'Thể thao',
  'Đồ chơi',
  'Sách',
  'Khác',
]

export default function ProductForm({
  product,
  onSubmit,
  onCancel,
  isLoading = false,
}: ProductFormProps) {
  const isEditing = !!product

  const [formData, setFormData] = useState({
    name: product?.name || '',
    description: product?.description || '',
    price: product?.price || '',
    originalPrice: product?.originalPrice || '',
    images: product?.images || [],
    affiliateLink: product?.affiliateLink || '',
    platform: product?.platform || 'tiktok',
    category: product?.category || '',
    tags: product?.tags || [],
  })

  const [newTag, setNewTag] = useState('')
  const [newImage, setNewImage] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.name.trim()) {
      newErrors.name = 'Tên sản phẩm là bắt buộc'
    }

    if (formData.price && isNaN(Number(formData.price))) {
      newErrors.price = 'Giá phải là số'
    }

    if (formData.originalPrice && isNaN(Number(formData.originalPrice))) {
      newErrors.originalPrice = 'Giá gốc phải là số'
    }

    if (
      formData.affiliateLink &&
      !/^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/.test(formData.affiliateLink)
    ) {
      newErrors.affiliateLink = 'Link affiliate không hợp lệ'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    const data: ProductCreateInput | ProductUpdateInput = {
      name: formData.name.trim(),
      description: formData.description.trim() || undefined,
      price: formData.price ? Number(formData.price) : undefined,
      originalPrice: formData.originalPrice ? Number(formData.originalPrice) : undefined,
      images: formData.images.length > 0 ? formData.images : undefined,
      affiliateLink: formData.affiliateLink.trim() || undefined,
      platform: formData.platform,
      category: formData.category.trim() || undefined,
      tags: formData.tags.length > 0 ? formData.tags : undefined,
    }

    await onSubmit(data)
  }

  const handleAddTag = () => {
    if (newTag.trim() && !formData.tags.includes(newTag.trim())) {
      setFormData({ ...formData, tags: [...formData.tags, newTag.trim()] })
      setNewTag('')
    }
  }

  const handleRemoveTag = (tag: string) => {
    setFormData({ ...formData, tags: formData.tags.filter((t) => t !== tag) })
  }

  const handleAddImage = () => {
    if (newImage.trim() && !formData.images.includes(newImage.trim())) {
      setFormData({ ...formData, images: [...formData.images, newImage.trim()] })
      setNewImage('')
    }
  }

  const handleRemoveImage = (index: number) => {
    setFormData({
      ...formData,
      images: formData.images.filter((_, i) => i !== index),
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">
          {isEditing ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}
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
          Tên sản phẩm <span className="text-destructive">*</span>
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
          placeholder="Nhập tên sản phẩm"
        />
        {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
      </div>

      {/* Description */}
      <div className="space-y-2">
        <label htmlFor="description" className="text-sm font-medium">
          Mô tả
        </label>
        <textarea
          id="description"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          rows={3}
          className="w-full px-3 py-2 rounded-md border border-input bg-background resize-none"
          placeholder="Nhập mô tả sản phẩm"
        />
      </div>

      {/* Prices */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <label htmlFor="price" className="text-sm font-medium">
            Giá bán (VNĐ)
          </label>
          <input
            id="price"
            type="number"
            value={formData.price}
            onChange={(e) => setFormData({ ...formData, price: e.target.value })}
            className={cn(
              'w-full px-3 py-2 rounded-md border bg-background',
              errors.price ? 'border-destructive' : 'border-input'
            )}
            placeholder="0"
            min="0"
          />
          {errors.price && <p className="text-sm text-destructive">{errors.price}</p>}
        </div>

        <div className="space-y-2">
          <label htmlFor="originalPrice" className="text-sm font-medium">
            Giá gốc (VNĐ)
          </label>
          <input
            id="originalPrice"
            type="number"
            value={formData.originalPrice}
            onChange={(e) => setFormData({ ...formData, originalPrice: e.target.value })}
            className={cn(
              'w-full px-3 py-2 rounded-md border bg-background',
              errors.originalPrice ? 'border-destructive' : 'border-input'
            )}
            placeholder="0"
            min="0"
          />
          {errors.originalPrice && (
            <p className="text-sm text-destructive">{errors.originalPrice}</p>
          )}
        </div>
      </div>

      {/* Platform & Category */}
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
          <label htmlFor="category" className="text-sm font-medium">
            Danh mục
          </label>
          <input
            id="category"
            list="categories"
            type="text"
            value={formData.category}
            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-input bg-background"
            placeholder="Chọn hoặc nhập danh mục"
          />
          <datalist id="categories">
            {defaultCategories.map((cat) => (
              <option key={cat} value={cat} />
            ))}
          </datalist>
        </div>
      </div>

      {/* Affiliate Link */}
      <div className="space-y-2">
        <label htmlFor="affiliateLink" className="text-sm font-medium">
          Link Affiliate
        </label>
        <input
          id="affiliateLink"
          type="url"
          value={formData.affiliateLink}
          onChange={(e) => setFormData({ ...formData, affiliateLink: e.target.value })}
          className={cn(
            'w-full px-3 py-2 rounded-md border bg-background',
            errors.affiliateLink ? 'border-destructive' : 'border-input'
          )}
          placeholder="https://..."
        />
        {errors.affiliateLink && (
          <p className="text-sm text-destructive">{errors.affiliateLink}</p>
        )}
      </div>

      {/* Images */}
      <div className="space-y-2">
        <label className="text-sm font-medium">Hình ảnh</label>

        {/* Add new image */}
        <div className="flex gap-2">
          <input
            type="url"
            value={newImage}
            onChange={(e) => setNewImage(e.target.value)}
            className="flex-1 px-3 py-2 rounded-md border border-input bg-background"
            placeholder="Nhập URL hình ảnh"
            onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddImage())}
          />
          <button
            type="button"
            onClick={handleAddImage}
            className="px-4 py-2 rounded-md bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>

        {/* Images list */}
        {formData.images.length > 0 && (
          <div className="grid grid-cols-4 gap-2">
            {formData.images.map((img, index) => (
              <div key={index} className="relative group aspect-square rounded-md overflow-hidden">
                <img
                  src={img}
                  alt={`Product image ${index + 1}`}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveImage(index)}
                  className="absolute top-1 right-1 p-1 rounded-full bg-destructive text-destructive-foreground opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-4 h-4" />
                </button>
                {index === 0 && (
                  <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded text-xs bg-primary text-primary-foreground">
                    Primary
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Tags */}
      <div className="space-y-2">
        <label className="text-sm font-medium">Tags</label>

        {/* Add new tag */}
        <div className="flex gap-2">
          <input
            type="text"
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            className="flex-1 px-3 py-2 rounded-md border border-input bg-background"
            placeholder="Nhập tag"
            onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
          />
          <button
            type="button"
            onClick={handleAddTag}
            className="px-4 py-2 rounded-md bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>

        {/* Tags list */}
        {formData.tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {formData.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-secondary text-secondary-foreground text-sm"
              >
                {tag}
                <button
                  type="button"
                  onClick={() => handleRemoveTag(tag)}
                  className="hover:text-destructive transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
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
