import { EMOTES, toggleEmote } from './emotes'
import { useGame } from './store'
import { isTouch } from './Scene'

function Btn({ e }: { e: (typeof EMOTES)[number] }) {
  const active = useGame((s) => s.emote === e.kind)
  return (
    <button
      className={`ebtn ${active ? 'on' : ''}`}
      aria-label={e.label}
      title={`${e.label} (${e.key})`}
      onPointerDown={(ev) => {
        ev.preventDefault()
        ev.stopPropagation()
        toggleEmote(e.kind)
      }}
    >
      <span className="eico">{e.icon}</span>
      {isTouch ? null : <span className="ekey">{e.key}</span>}
      <span className="elbl">{e.label}</span>
    </button>
  )
}

/** Touch: uma fileira compacta acima do joystick. Desktop: dois grupos nos cantos inferiores (atalhos 1–5). */
export function EmoteBar() {
  if (isTouch) {
    return (
      <div className="emotes touch">
        {EMOTES.map((e) => <Btn key={e.kind} e={e} />)}
      </div>
    )
  }
  return (
    <>
      <div className="emotes left">{EMOTES.slice(0, 3).map((e) => <Btn key={e.kind} e={e} />)}</div>
      <div className="emotes right">{EMOTES.slice(3).map((e) => <Btn key={e.kind} e={e} />)}</div>
    </>
  )
}
