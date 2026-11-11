import { create } from 'zustand'

export type Screen = 'start' | 'play' | 'won'

interface Toast {
  id: number
  text: string
}

export interface MissionDef { id: string; icon: string; label: string; total?: number }
export const MISSIONS: MissionDef[] = [
  { id: 'try5', icon: '🍽️', label: 'Experimente 5 produtos diferentes', total: 5 },
  { id: 'catnip', icon: '🌿', label: 'Fique doidona no catnip' },
  { id: 'wand', icon: '🪄', label: 'Alcance a varinha' },
  { id: 'wc', icon: '🙈', label: 'Use o banheirinho' },
  { id: 'shelf', icon: '📦', label: 'Derrube a prateleira' },
  { id: 'rio', icon: '🪧', label: 'Visite o outdoor do Rio New Pet' },
  { id: 'sing', icon: '🎵', label: 'Cante uma serenata' },
  { id: 'portal', icon: '✨', label: 'Descubra o mundo secreto' },
  { id: 'queen', icon: '👑', label: 'Torne-se a rainha do sonho' },
]

export const STAR_TOTAL = 7
const hasCrown = (() => { try { return localStorage.getItem('gigi-crown') === '1' } catch { return false } })()

export type EmoteKind = 'lie' | 'sing' | 'lick' | 'knead' | 'purr'

interface State {
  screen: Screen
  happiness: number
  snacks: number
  toast: Toast | null
  oops: number // id of "Gigi!!!" popup, 0 = none
  privacy: boolean
  muted: boolean
  musicOn: boolean
  toggleMusic: () => void
  crazyLeft: number
  celebrated: boolean
  done: Record<string, boolean>
  tried: string[]
  missionToast: Toast | null
  missionsOpen: boolean
  emote: EmoteKind | null
  world: 'normal' | 'magic'
  transition: { id: number; to: 'normal' | 'magic' } | null
  crown: boolean
  stars: number[]
  start: () => void
  keepPlaying: () => void
  addHappiness: (n: number) => void
  eat: () => void
  say: (text: string) => void
  showOops: () => void
  setPrivacy: (v: boolean) => void
  toggleMute: () => void
  setCrazyLeft: (n: number) => void
  setMissionsOpen: (v: boolean) => void
  setEmoteUi: (e: EmoteKind | null) => void
}

let toastId = 1

export const useGame = create<State>((set, get) => ({
  screen: 'start',
  happiness: 0,
  snacks: 0,
  toast: null,
  oops: 0,
  privacy: false,
  muted: false,
  musicOn: (() => { try { return localStorage.getItem('gigi-music') !== 'off' } catch { return true } })(),
  crazyLeft: 0,
  celebrated: false,
  done: {},
  tried: [],
  missionToast: null,
  missionsOpen: false,
  emote: null,
  world: 'normal',
  transition: null,
  crown: hasCrown,
  stars: hasCrown ? [0, 1, 2, 3, 4, 5, 6] : [],
  start: () => set({ screen: 'play' }),
  keepPlaying: () => set({ screen: 'play' }),
  addHappiness: (n) => {
    const h = Math.min(100, get().happiness + n)
    set({ happiness: h })
    if (h >= 100 && !get().celebrated) {
      set({ celebrated: true })
      setTimeout(() => set({ screen: 'won' }), 1100)
    }
  },
  eat: () => set((s) => ({ snacks: s.snacks + 1 })),
  say: (text) => set({ toast: { id: toastId++, text } }),
  showOops: () => {
    const id = toastId++
    set({ oops: id })
    setTimeout(() => {
      if (get().oops === id) set({ oops: 0 })
    }, 1800)
  },
  setPrivacy: (v) => set({ privacy: v }),
  toggleMute: () => set((s) => ({ muted: !s.muted })),
  toggleMusic: () =>
    set((s) => {
      const on = !s.musicOn
      try { localStorage.setItem('gigi-music', on ? 'on' : 'off') } catch { /* ignore */ }
      return { musicOn: on }
    }),
  setCrazyLeft: (n) => set({ crazyLeft: n }),
  setMissionsOpen: (v) => set({ missionsOpen: v }),
  setEmoteUi: (e) => set({ emote: e }),
}))

if (typeof window !== 'undefined') (window as unknown as { __useGame: typeof useGame }).__useGame = useGame
