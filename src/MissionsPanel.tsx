import { useGame, MISSIONS } from './store'
import { CATS } from './Cat'

export function MissionsButton() {
  const open = useGame((s) => s.missionsOpen)
  const set = useGame((s) => s.setMissionsOpen)
  const done = useGame((s) => s.done)
  const n = MISSIONS.filter((m) => done[m.id]).length
  return (
    <button className={`panel mute mbtn ${open ? 'open' : ''}`} onClick={() => set(!open)} aria-label="missões">
      📋
      <i className={n === MISSIONS.length ? 'full' : ''}>{n}/{MISSIONS.length}</i>
    </button>
  )
}

export function MissionsPanel() {
  const open = useGame((s) => s.missionsOpen)
  const done = useGame((s) => s.done)
  const tried = useGame((s) => s.tried)
  const set = useGame((s) => s.setMissionsOpen)
  if (!open) return null
  const n = MISSIONS.filter((m) => done[m.id]).length
  const name = CATS[useGame.getState().selectedCat].name
  return (
    <div className="panel missions">
      <div className="m-head">
        <b>🏆 Missões de {name}</b>
        <button onClick={() => set(false)} aria-label="fechar">✕</button>
      </div>
      <div className="m-prog"><div style={{ width: `${(n / MISSIONS.length) * 100}%` }} /></div>
      <ul>
        {MISSIONS.map((m) => (
          <li key={m.id} className={done[m.id] ? 'ok' : ''}>
            <span className="chk">{done[m.id] ? '✅' : '⬜'}</span>
            <span className="mi">{m.icon}</span>
            <span className="mt">
              {m.label}
              {m.total && !done[m.id] ? <em> ({Math.min(tried.length, m.total)}/{m.total})</em> : null}
            </span>
          </li>
        ))}
      </ul>
      <p className="m-foot">Cada missão rende +5 de felicidade 🧡</p>
    </div>
  )
}

export function MissionToast() {
  const t = useGame((s) => s.missionToast)
  if (!t) return null
  return (
    <div className="mission-toast" key={t.id}>
      <span className="trophy">🏆</span>
      <div>
        <b>Missão completa! ✅</b>
        <small>{t.text} · +5 💗</small>
      </div>
    </div>
  )
}
