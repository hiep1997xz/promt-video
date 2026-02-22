import { create } from 'zustand'
import { productsApi } from '@/services/api'
import type { Product, ProductCreateInput, ProductUpdateInput } from '@/types'

interface ProductState {
  products: Product[]
  selectedProduct: Product | null
  filters: {
    platform?: string
    category?: string
    search?: string
  }
  isLoading: boolean
  error: string | null

  // Actions
  fetchProducts: () => Promise<void>
  createProduct: (data: ProductCreateInput) => Promise<void>
  updateProduct: (id: string, data: ProductUpdateInput) => Promise<void>
  deleteProduct: (id: string) => Promise<void>
  selectProduct: (product: Product | null) => void
  setFilters: (filters: Partial<ProductState['filters']>) => void
  clearFilters: () => void
}

export const useProductStore = create<ProductState>((set, get) => ({
  products: [],
  selectedProduct: null,
  filters: {},
  isLoading: false,
  error: null,

  fetchProducts: async () => {
    set({ isLoading: true, error: null })
    try {
      const { filters } = get()
      const response = await productsApi.list(filters)
      set({ products: response.data.data, isLoading: false })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to fetch products',
        isLoading: false,
      })
    }
  },

  createProduct: async (data) => {
    set({ isLoading: true, error: null })
    try {
      const response = await productsApi.create(data)
      set((state) => ({
        products: [response.data.data, ...state.products],
        isLoading: false,
      }))
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to create product',
        isLoading: false,
      })
      throw error
    }
  },

  updateProduct: async (id, data) => {
    set({ isLoading: true, error: null })
    try {
      const response = await productsApi.update(id, data)
      set((state) => ({
        products: state.products.map((p) =>
          p.id === id ? response.data.data : p
        ),
        selectedProduct:
          state.selectedProduct?.id === id
            ? response.data.data
            : state.selectedProduct,
        isLoading: false,
      }))
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to update product',
        isLoading: false,
      })
      throw error
    }
  },

  deleteProduct: async (id) => {
    set({ isLoading: true, error: null })
    try {
      await productsApi.delete(id)
      set((state) => ({
        products: state.products.filter((p) => p.id !== id),
        selectedProduct:
          state.selectedProduct?.id === id ? null : state.selectedProduct,
        isLoading: false,
      }))
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to delete product',
        isLoading: false,
      })
      throw error
    }
  },

  selectProduct: (product) => {
    set({ selectedProduct: product })
  },

  setFilters: (newFilters) => {
    set((state) => ({
      filters: { ...state.filters, ...newFilters },
    }))
  },

  clearFilters: () => {
    set({ filters: {} })
  },
}))
