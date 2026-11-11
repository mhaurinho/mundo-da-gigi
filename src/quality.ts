import { create } from 'zustand'
export type Quality = 'light' | 'pretty'
function saved(): Quality {
  try { const v = localStorage.getItem('gigi-graphics'); if (v === 'light' || v === 'pretty') return v } catch { /* storage unavailable */ }
  return typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches ? 'light' : 'pretty'
}
export const useQuality = create<{ mode: Quality; setMode: (mode: Quality) => void }>((set) => ({
  mode: saved(),
  setMode: (mode) => { try { localStorage.setItem('gigi-graphics', mode) } catch { /* session still works */ }; set({ mode }) },
}))
