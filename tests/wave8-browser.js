// Run in the Vite browser after starting play, not a synthetic physics replica.
// await (await import('/tests/wave8-browser.js')).runWave8Checks()
export async function runWave8Checks() {
  const { _roots } = await import('/node_modules/.vite/deps/@react-three_fiber.js')
  const live = file => performance.getEntriesByType('resource').find(r => new URL(r.name).pathname === '/src/' + file)?.name ?? '/src/' + file
  const { game } = await import(live('game.ts'))
  const { useGame } = await import(live('store.ts'))
  const { input } = await import(live('input.ts'))
  const root = [..._roots.values()][0].store.getState()
  const report = []
  const check = (name, ok, detail) => { report.push({ name, ok: !!ok, detail }); if (!ok) throw new Error(JSON.stringify(report)) }
  const step = () => { for (const sub of root.internal.subscribers) sub.ref.current(root, .05) }
  const place = (x, z, speed = 0) => { game.pos.set(x, 0, z); game.vel.set(speed, 0, 0); game.speed = speed; game.grounded = true }
  root.setFrameloop('never')
  input.keys.clear(); input.joyActive = false
  try {
    useGame.setState({ screen: 'play' })
    const ball = root.scene.getObjectByName('toy-ball-0')
    const before = ball.position.x
    place(before - .8, ball.position.z, 3); step()
    const hitTime = game.pawAt
    check('ball physically moves and triggers a short paw swipe', ball.position.x > before && game.time - hitTime <= .1, { before, after: ball.position.x, hitTime })
    place(ball.position.x - .8, ball.position.z, 3); step()
    check('continuous ball contact respects feedback cooldown', game.pawAt === hitTime, { pawAt: game.pawAt })
    const points = [[1.5, -.8], [2.65, -.1], [1.75, .8], [.75, .15]]
    const follow = () => { const p = points[Math.floor(game.time * 1.25) % 4]; place(14 + p[0], -6.3 + p[1]); step() }
    for (let i = 0; i < 70; i++) follow()
    check('wand mission completes after three timed contacts', useGame.getState().done['toy-wand'], { happiness: useGame.getState().happiness })
    const reward = useGame.getState().happiness
    for (let i = 0; i < 70; i++) follow()
    check('completed wand cannot repeatedly award happiness', useGame.getState().happiness === reward, { before: reward, after: useGame.getState().happiness })
    place(17.35, -7.35, 8); step()
    place(24, 2)
    for (let i = 0; i < 20; i++) step()
    const box = root.scene.getObjectByName('toy-box-0')
    check('running knocks boxes over and completes mission', useGame.getState().done['toy-boxes'] && Math.abs(box.rotation.z) > .5, { rotation: box.rotation.z })
    const gl = root.gl.getContext()
    check('all compiled WebGL programs link', root.gl.info.programs.every(p => gl.getProgramParameter(p.program, gl.LINK_STATUS)), { programs: root.gl.info.programs.length })
    return report
  } finally { root.setFrameloop('always') }
}
