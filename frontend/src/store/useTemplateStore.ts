import { create } from 'zustand'
import { templatesApi } from '@/services/api'
import type { Template, TemplateCreateInput } from '@/types'

interface TemplateState {
  templates: Template[]
  selectedTemplate: Template | null
  filters: {
    platform?: string
    videoType?: string
  }
  isLoading: boolean
  error: string | null

  // Actions
  fetchTemplates: () => Promise<void>
  createTemplate: (data: TemplateCreateInput) => Promise<void>
  updateTemplate: (id: string, data: Partial<TemplateCreateInput>) => Promise<void>
  deleteTemplate: (id: string) => Promise<void>
  selectTemplate: (template: Template | null) => void
  setFilters: (filters: Partial<TemplateState['filters']>) => void
  clearFilters: () => void
}

export const useTemplateStore = create<TemplateState>((set, get) => ({
  templates: [],
  selectedTemplate: null,
  filters: {},
  isLoading: false,
  error: null,

  fetchTemplates: async () => {
    set({ isLoading: true, error: null })
    try {
      const { filters } = get()
      const response = await templatesApi.list(filters)
      set({ templates: response.data.data, isLoading: false })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to fetch templates',
        isLoading: false,
      })
    }
  },

  createTemplate: async (data) => {
    set({ isLoading: true, error: null })
    try {
      const response = await templatesApi.create(data)
      set((state) => ({
        templates: [response.data.data, ...state.templates],
        isLoading: false,
      }))
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to create template',
        isLoading: false,
      })
      throw error
    }
  },

  updateTemplate: async (id, data) => {
    set({ isLoading: true, error: null })
    try {
      const response = await templatesApi.update(id, data)
      set((state) => ({
        templates: state.templates.map((t) =>
          t.id === id ? response.data.data : t
        ),
        selectedTemplate:
          state.selectedTemplate?.id === id
            ? response.data.data
            : state.selectedTemplate,
        isLoading: false,
      }))
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to update template',
        isLoading: false,
      })
      throw error
    }
  },

  deleteTemplate: async (id) => {
    set({ isLoading: true, error: null })
    try {
      await templatesApi.delete(id)
      set((state) => ({
        templates: state.templates.filter((t) => t.id !== id),
        selectedTemplate:
          state.selectedTemplate?.id === id ? null : state.selectedTemplate,
        isLoading: false,
      }))
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to delete template',
        isLoading: false,
      })
      throw error
    }
  },

  selectTemplate: (template) => {
    set({ selectedTemplate: template })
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
