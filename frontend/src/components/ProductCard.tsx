import { Package, ExternalLink, Trash2, Edit2 } from 'lucide-react';
import { cn, formatPrice } from '@/lib/utils';
import type { Product } from '@/types';

interface ProductCardProps {
  product: any;
  onEdit?: (product: Product) => void;
  onDelete?: (id: string) => void;
}

const platformColors = {
  tiktok: 'bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200',
  facebook: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  shopee: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
};

const platformNames = {
  tiktok: 'TikTok Shop',
  facebook: 'Facebook',
  shopee: 'Shopee',
};

export default function ProductCard({ product, onEdit, onDelete }: ProductCardProps) {
  const primaryImage = product.images?.[0];
  const hasDiscount =
    product.originalPrice && product.price && product.price < product.originalPrice;
  const discountPercent = hasDiscount
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  return (
    <div className="group relative bg-card rounded-lg border border-border overflow-hidden hover:shadow-md transition-shadow">
      {/* Image */}
      <div className="aspect-square bg-muted relative overflow-hidden">
        {primaryImage ? (
          <img
            src={primaryImage}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Package className="w-16 h-16 text-muted-foreground" />
          </div>
        )}

        {/* Platform Badge */}
        <div className="absolute top-2 left-2">
          <span
            className={cn(
              'px-2 py-1 rounded-full text-xs font-medium capitalize',
              platformColors[product.platform as keyof typeof platformColors] ||
                'bg-gray-100 text-gray-800'
            )}
          >
            {platformNames[product.platform as keyof typeof platformNames] || product.platform}
          </span>
        </div>

        {/* Discount Badge */}
        {hasDiscount && (
          <div className="absolute top-2 right-2">
            <span className="px-2 py-1 rounded-full text-xs font-bold bg-red-500 text-white">
              -{discountPercent}%
            </span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="font-semibold text-sm line-clamp-2 mb-2 min-h-[2.5rem]">{product.name}</h3>

        {product.description && (
          <p className="text-xs text-muted-foreground line-clamp-2 mb-3 min-h-[2.5rem]">
            {product.description}
          </p>
        )}

        {/* Price */}
        <div className="flex items-baseline gap-2 mb-3">
          {product.price && (
            <span className="text-lg font-bold text-primary">{formatPrice(product.price)}</span>
          )}
          {product.originalPrice && (
            <span
              className={cn(
                'text-sm',
                hasDiscount ? 'line-through text-muted-foreground' : 'text-foreground'
              )}
            >
              {formatPrice(product.originalPrice)}
            </span>
          )}
        </div>

        {/* Tags */}
        {product.tags && product.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3">
            {product.tags.slice(0, 3).map((tag: any) => (
              <span
                key={tag}
                className="px-2 py-0.5 rounded text-xs bg-secondary text-secondary-foreground"
              >
                {tag}
              </span>
            ))}
            {product.tags.length > 3 && (
              <span className="px-2 py-0.5 rounded text-xs bg-secondary text-secondary-foreground">
                +{product.tags.length - 3}
              </span>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2 pt-3 border-t border-border">
          {product.affiliateLink && (
            <a
              href={product.affiliateLink}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-1 px-3 py-1.5 rounded-md text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              Link
            </a>
          )}

          {onEdit && (
            <button
              onClick={() => onEdit(product)}
              className="p-1.5 rounded-md hover:bg-secondary transition-colors"
              title="Edit product"
            >
              <Edit2 className="w-4 h-4 text-muted-foreground" />
            </button>
          )}

          {onDelete && (
            <button
              onClick={() => onDelete(product.id)}
              className="p-1.5 rounded-md hover:bg-destructive/10 transition-colors"
              title="Delete product"
            >
              <Trash2 className="w-4 h-4 text-destructive" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
