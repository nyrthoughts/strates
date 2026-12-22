import { Vector3 } from 'three'

export const RAD = Math.PI / 180
export const FOV = 30

// Camera position that shows every point, for a viewing direction and an aspect ratio.
// Each point bounds the distance along two half-planes per axis, so the tightest fit has a closed form.
export function frame(points, yaw, pitch, aspect, pad = 0.06) {
  const toCamera = new Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
  const right = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw))
  const above = new Vector3().crossVectors(toCamera, right)
  const fit = (axis, tan) => {
    let a = -Infinity
    let b = -Infinity
    for (const p of points) {
      const near = p.dot(toCamera)
      const across = p.dot(axis) / tan
      a = Math.max(a, near + across)
      b = Math.max(b, near - across)
    }
    return { depth: (a + b) / 2, center: ((a - b) / 2) * tan }
  }
  const tan = Math.tan((FOV * RAD) / 2) * (1 - pad * 2)
  const x = fit(right, tan * aspect)
  const y = fit(above, tan)
  const depths = points.map((p) => p.dot(toCamera))
  // Aim at the middle of the subject, so that orbiting turns around it.
  const middle = (Math.max(...depths) + Math.min(...depths)) / 2
  return {
    target: right.multiplyScalar(x.center).addScaledVector(above, y.center).addScaledVector(toCamera, middle),
    distance: Math.max(x.depth, y.depth) - middle,
    yaw,
    pitch,
  }
}
