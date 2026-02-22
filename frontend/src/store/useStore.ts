import { create } from 'zustand'

interface AppState {
  isLoading: boolean
  setLoading: (loading: boolean) => void
  notification: { message: string; type: 'success' | 'error' | 'info' } | null
  showNotification: (message: string, type: 'success' | 'error' | 'info') => void
  hideNotification: () => void
}

export const useStore = create<AppState>((set) => ({
  isLoading: false,
  setLoading: (loading) => set({ isLoading: loading }),
  notification: null,
  showNotification: (message, type) => set({ notification: { message, type } }),
  hideNotification: () => set({ notification: null }),
}))
