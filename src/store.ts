import { create } from 'zustand'
import type { CatId } from './Cat'

export type Screen = 'start' | 'play' | 'won'
export type TimeOfDay = 'day' | 'sunset' | 'night'
export type AccessoryId = 'bowtie' | 'shades' | 'collar' | 'crown'

export const ACCESSORIES: { id: AccessoryId; icon: string; label: string; desc: string }[] = [
  { id: 'bowtie', icon: '🎀', label: 'Gravatinha Boutique', desc: 'Estilo clássico laranja' },
  { id: 'shades', icon: '🕶️', label: 'Óculos Estrela', desc: 'Visual descolado no parque' },
  { id: 'collar', icon: '✨', label: 'Coleira Quântica', desc: 'Guizo dourado + brilho ciano' },
  { id: 'crown', icon: '👑', label: 'Coroa Real', desc: 'Realeza do Mundo Mágico' },
]

interface Toast { id: number; text: string }
export interface MissionDef { id: string; icon: string; label: string; total?: number }
export const MISSIONS: MissionDef[] = [
  { id: 'try5', icon: '🍽️', label: 'Experimente 5 produtos diferentes', total: 5 },
  { id: 'catnip', icon: '🌿', label: 'Fique doidona no catnip' },
  { id: 'wand', icon: '🪄', label: 'Alcance a varinha' },
  { id: 'wc', icon: '🙈', label: 'Use o banheirinho' },
  { id: 'shelf', icon: '📦', label: 'Derrube a prateleira' },
  { id: 'rio', icon: '🪧', label: 'Visite o outdoor do Rio New Pet' },
  { id: 'sing', icon: '🎵', label: 'Cante uma serenata' },
  { id: 'boats', icon: '⛵', label: 'Veja os barquinhos da lagoa' },
  { id: 'portal', icon: '✨', label: 'Descubra o mundo secreto' },
  { id: 'queen', icon: '👑', label: 'Torne-se a rainha do sonho' },
  { id: 'toy-ball', icon: '🟠', label: 'Corra atrás da bolinha AFP' },
  { id: 'toy-yarn', icon: '🧶', label: 'Leve o novelo para a caminha' },
  { id: 'toy-mouse', icon: '🐭', label: 'Alcance o ratinho Catnip Yeowww' },
  { id: 'toy-wand', icon: '🪶', label: 'Vença a varinha para gatos' },
  { id: 'toy-boxes', icon: '📦', label: 'Faça bagunça na Boutique' },
  { id: 'laser', icon: '🔴', label: 'Pegue o laser vermelho 3 vezes', total: 3 },
]
export const TOY_MISSION_IDS = ['toy-ball', 'toy-yarn', 'toy-mouse', 'toy-wand', 'toy-boxes'] as const
export const STAR_TOTAL = 7
export type EmoteKind = 'lie' | 'sing' | 'lick' | 'knead' | 'purr'

type Progress = {
  happiness: number
  snacks: number
  paws: number
  laserCaught: number
  celebrated: boolean
  done: Record<string, boolean>
  tried: string[]
  crown: boolean
  stars: number[]
  accessories: AccessoryId[]
}
const blankProgress = (): Progress => ({
  happiness: 0,
  snacks: 0,
  paws: 0,
  laserCaught: 0,
  celebrated: false,
  done: {},
  tried: [],
  crown: false,
  stars: [],
  accessories: ['collar'],
})
const catIds: CatId[] = ['valentina', 'gigi', 'dexter']
const safeGet = <T,>(key: string, fallback: T): T => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '') as T
  } catch {
    return fallback
  }
}
const savedSelected: CatId = (() => {
  try {
    const id = localStorage.getItem('gigi-selected-cat') as CatId | null
    return id && catIds.includes(id) ? id : 'gigi'
  } catch {
    return 'gigi'
  }
})()
const savedTime: TimeOfDay = (() => {
  try {
    const t = localStorage.getItem('gigi-time-of-day') as TimeOfDay | null
    return t === 'day' || t === 'sunset' || t === 'night' ? t : 'day'
  } catch {
    return 'day'
  }
})()
const savedProfiles = safeGet<Partial<Record<CatId, Progress>>>('gigi-cat-progress', {})
const initialProfiles: Record<CatId, Progress> = {
  valentina: { ...blankProgress(), ...savedProfiles.valentina },
  gigi: { ...blankProgress(), ...savedProfiles.gigi },
  dexter: { ...blankProgress(), ...savedProfiles.dexter },
}

interface State extends Progress {
  screen: Screen
  selectedCat: CatId
  profiles: Record<CatId, Progress>
  toast: Toast | null
  oops: number
  privacy: boolean
  muted: boolean
  musicOn: boolean
  crazyLeft: number
  missionToast: Toast | null
  missionsOpen: boolean
  wardrobeOpen: boolean
  emote: EmoteKind | null
  world: 'normal' | 'magic'
  timeOfDay: TimeOfDay
  laserActive: boolean
  photoFlash: number
  transition: { id: number; to: 'normal' | 'magic' } | null
  start: () => void
  keepPlaying: () => void
  chooseCat: (id: CatId) => void
  addHappiness: (n: number) => void
  addPaws: (n: number, reason?: string) => void
  eat: () => void
  say: (text: string) => void
  showOops: () => void
  setPrivacy: (v: boolean) => void
  toggleMute: () => void
  toggleMusic: () => void
  setCrazyLeft: (n: number) => void
  setMissionsOpen: (v: boolean) => void
  setWardrobeOpen: (v: boolean) => void
  toggleAccessory: (id: AccessoryId) => void
  cycleTimeOfDay: () => void
  setTimeOfDay: (t: TimeOfDay) => void
  toggleLaser: () => void
  incrementLaser: () => number
  triggerPhotoFlash: () => void
  setEmoteUi: (e: EmoteKind | null) => void
}

let toastId = 1
const profileFrom = (s: Progress): Progress => ({
  happiness: s.happiness,
  snacks: s.snacks,
  paws: s.paws,
  laserCaught: s.laserCaught,
  celebrated: s.celebrated,
  done: s.done,
  tried: s.tried,
  crown: s.crown,
  stars: s.stars,
  accessories: s.accessories,
})

function notifyParentPaws(amount: number, reason: string) {
  if (typeof window === 'undefined' || window.parent === window) return
  try {
    window.parent.postMessage({ type: 'GIGI_PAWS_EARNED', amount, reason }, '*')
  } catch {
    // ignore cross-origin postMessage errors
  }
}

export const useGame = create<State>((set, get) => ({
  ...initialProfiles[savedSelected],
  screen: 'start',
  selectedCat: savedSelected,
  profiles: initialProfiles,
  toast: null,
  oops: 0,
  privacy: false,
  muted: false,
  musicOn: (() => {
    try {
      return localStorage.getItem('gigi-music') !== 'off'
    } catch {
      return true
    }
  })(),
  crazyLeft: 0,
  missionToast: null,
  missionsOpen: false,
  wardrobeOpen: false,
  emote: null,
  world: 'normal',
  timeOfDay: savedTime,
  laserActive: false,
  photoFlash: 0,
  transition: null,
  start: () => set({ screen: 'play' }),
  keepPlaying: () => set({ screen: 'play' }),
  chooseCat: (id) =>
    set((s) => {
      const profiles = { ...s.profiles, [s.selectedCat]: profileFrom(s) }
      const p = profiles[id]
      return {
        ...p,
        profiles,
        selectedCat: id,
        screen: 'start',
        world: 'normal',
        transition: null,
        privacy: false,
        missionsOpen: false,
        wardrobeOpen: false,
        laserActive: false,
        emote: null,
        toast: null,
        missionToast: null,
        crazyLeft: 0,
      }
    }),
  addHappiness: (n) => {
    const h = Math.min(100, get().happiness + n)
    set({ happiness: h })
    if (h >= 100 && !get().celebrated) {
      set({ celebrated: true })
      setTimeout(() => set({ screen: 'won' }), 1100)
    }
  },
  addPaws: (n, reason = 'Mundo da Gigi 3D') => {
    set((s) => ({ paws: s.paws + n }))
    notifyParentPaws(n, reason)
  },
  eat: () => {
    set((s) => ({ snacks: s.snacks + 1, paws: s.paws + 5 }))
    notifyParentPaws(5, 'Petisco no Mundo da Gigi')
  },
  say: (text) => set({ toast: { id: toastId++, text } }),
  showOops: () => {
    const id = toastId++
    set({ oops: id })
    setTimeout(() => {
      if (get().oops === id) set({ oops: 0 })
    }, 1800)
  },
  setPrivacy: (privacy) => set({ privacy }),
  toggleMute: () => set((s) => ({ muted: !s.muted })),
  toggleMusic: () =>
    set((s) => {
      const musicOn = !s.musicOn
      try {
        localStorage.setItem('gigi-music', musicOn ? 'on' : 'off')
      } catch {
        /* ignore */
      }
      return { musicOn }
    }),
  setCrazyLeft: (crazyLeft) => set({ crazyLeft }),
  setMissionsOpen: (missionsOpen) => set({ missionsOpen, wardrobeOpen: false }),
  setWardrobeOpen: (wardrobeOpen) => set({ wardrobeOpen, missionsOpen: false }),
  toggleAccessory: (id) =>
    set((s) => {
      const exists = s.accessories.includes(id)
      const accessories = exists ? s.accessories.filter((a) => a !== id) : [...s.accessories, id]
      return { accessories }
    }),
  cycleTimeOfDay: () =>
    set((s) => {
      const order: TimeOfDay[] = ['day', 'sunset', 'night']
      const next = order[(order.indexOf(s.timeOfDay) + 1) % order.length]
      try {
        localStorage.setItem('gigi-time-of-day', next)
      } catch {
        /* ignore */
      }
      return { timeOfDay: next }
    }),
  setTimeOfDay: (timeOfDay) => {
    try {
      localStorage.setItem('gigi-time-of-day', timeOfDay)
    } catch {
      /* ignore */
    }
    set({ timeOfDay })
  },
  toggleLaser: () =>
    set((s) => {
      const next = !s.laserActive
      return {
        laserActive: next,
        toast: {
          id: toastId++,
          text: next ? '🔴 Laser vermelho ativado! Corra e pegue 3 vezes!' : '🔴 Laser desligado',
        },
      }
    }),
  incrementLaser: () => {
    const next = get().laserCaught + 1
    set({ laserCaught: next })
    return next
  },
  triggerPhotoFlash: () => {
    const id = toastId++
    set({ photoFlash: id })
    setTimeout(() => {
      if (get().photoFlash === id) set({ photoFlash: 0 })
    }, 450)
  },
  setEmoteUi: (emote) => set({ emote }),
}))

useGame.subscribe((s) => {
  try {
    const profiles = { ...s.profiles, [s.selectedCat]: profileFrom(s) }
    localStorage.setItem('gigi-selected-cat', s.selectedCat)
    localStorage.setItem('gigi-cat-progress', JSON.stringify(profiles))
  } catch {
    /* storage unavailable */
  }
})

if (typeof window !== 'undefined') (window as unknown as { __useGame: typeof useGame }).__useGame = useGame
