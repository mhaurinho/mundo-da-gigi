// Shared mutable orbit: no React renders per pointer move/frame.
export const cameraControl = { yaw: 0, elevation: .62, distance: 14.5, actualYaw: 0 }
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))
export function adjustCamera(yaw = 0, elevation = 0, distance = 0) {
  cameraControl.yaw = Math.atan2(Math.sin(cameraControl.yaw + yaw), Math.cos(cameraControl.yaw + yaw))
  cameraControl.elevation = clamp(cameraControl.elevation + elevation, .32, 1.05)
  cameraControl.distance = clamp(cameraControl.distance + distance, 8, 20)
}
export function resetCamera() {
  cameraControl.yaw = 0; cameraControl.elevation = .62; cameraControl.distance = 14.5
}
export function cameraOffset(portrait: boolean, orbit = cameraControl) {
  const r = orbit.distance * (portrait ? 1.4 : 1)
  const h = Math.cos(orbit.elevation) * r
  return { x: Math.sin(orbit.yaw) * h, y: Math.sin(orbit.elevation) * r, z: Math.cos(orbit.yaw) * h }
}
export function relativeMove(x: number, z: number, yaw: number) {
  return { x: x * Math.cos(yaw) + z * Math.sin(yaw), z: z * Math.cos(yaw) - x * Math.sin(yaw) }
}
export function bearingTo(dx: number, dz: number, yaw: number) {
  const a = Math.atan2(dx, -dz) + yaw
  return Math.atan2(Math.sin(a), Math.cos(a))
}
