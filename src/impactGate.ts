export function createImpactGate(cooldown: number) {
  let last = -Infinity
  return (time: number) => {
    if (time - last < cooldown) return false
    last = time
    return true
  }
}
