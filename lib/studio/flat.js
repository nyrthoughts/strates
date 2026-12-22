// Without WebGL, draw boxes, lines and text on a 2D canvas so the explanation still works.
import { Color, Matrix4, Vector3 } from 'three'
import { FOV, RAD } from './camera.js'

const sides = [
  [0, 1, 3, 2],
  [4, 5, 7, 6],
  [0, 4, 6, 2],
  [1, 5, 7, 3],
  [2, 3, 7, 6],
  [0, 1, 5, 4],
]
const white = new Color('#ffffff')
const light = [0.7, 0.92, 0.6, 0.7, 1.2, 0.5]

export function drawFlat(scene, camera, canvas) {
  const pen = canvas.getContext('2d')
  const { width, height } = canvas
  pen.clearRect(0, 0, width, height)
  scene.updateMatrixWorld(true)
  const project = (p) => {
    p.project(camera)
    return [((1 + p.x) * width) / 2, ((1 - p.y) * height) / 2, p.z]
  }
  const faces = []
  const overlays = []
  const polygon = (points) => {
    pen.beginPath()
    points.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)))
  }
  function box({ min, max }, matrix, color, alpha, backdrop) {
    const points = Array.from({ length: 8 }, (_, i) =>
      project(
        new Vector3(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).applyMatrix4(matrix),
      ),
    )
    sides.forEach((side, i) => {
      const ps = side.map((j) => points[j])
      // A floor or a wall is so large that its center can be nearer than the blocks in front of it.
      const depth = ps.reduce((sum, p) => sum + p[2], 0) / 4 + (backdrop ? 10 : 0)
      faces.push([depth, ps, color.clone().multiplyScalar(light[i]).getStyle(), alpha])
    })
  }
  scene.traverseVisible((o) => {
    if (o.isSprite) {
      const world = o.getWorldPosition(new Vector3())
      const [x, y] = project(world.clone())
      const scale = o.getWorldScale(new Vector3())
      const k = height / (2 * Math.tan((FOV * RAD) / 2) * -world.applyMatrix4(camera.matrixWorldInverse).z)
      const w = scale.x * k
      const h = scale.y * k
      overlays.push([
        3,
        () => {
          pen.globalAlpha = o.material.opacity
          pen.drawImage(o.material.map.image, x - w * o.center.x, y - h * (1 - o.center.y), w, h)
        },
      ])
    } else if (!o.isMesh) return
    else if (o.userData.curve) {
      const all = o.userData.curve
      const shown = all.slice(0, Math.max(2, Math.ceil(all.length * (o.userData.drawn ?? 1))))
      const points = shown.map((p) => project(p.clone().applyMatrix4(o.matrixWorld)))
      overlays.push([
        1,
        () => {
          pen.globalAlpha = o.material.opacity
          pen.strokeStyle = o.material.color.getStyle()
          pen.lineWidth = Math.max(1.5, height / 260)
          polygon(points)
          pen.stroke()
        },
      ])
    } else if (o.userData.print) {
      const { w, h, canvas: image } = o.userData.print
      const [a, b, c] = [
        [-w / 2, h / 2],
        [w / 2, h / 2],
        [-w / 2, -h / 2],
      ].map(([x, y]) => project(new Vector3(x, y, 0).applyMatrix4(o.matrixWorld)))
      overlays.push([
        2,
        () => {
          pen.save()
          pen.globalAlpha = o.material.opacity
          pen.setTransform(
            (b[0] - a[0]) / image.width,
            (b[1] - a[1]) / image.width,
            (c[0] - a[0]) / image.height,
            (c[1] - a[1]) / image.height,
            a[0],
            a[1],
          )
          pen.drawImage(image, 0, 0)
          pen.restore()
        },
      ])
    } else {
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
      if (o.isInstancedMesh) {
        const matrix = new Matrix4()
        const color = new Color()
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, matrix)
          if (o.instanceColor) o.getColorAt(i, color)
          else color.copy(o.material.color ?? white)
          box(o.geometry.boundingBox, matrix.premultiply(o.matrixWorld), color, o.material.opacity)
        }
      } else if (o.material.color) box(o.geometry.boundingBox, o.matrixWorld, o.material.color, o.material.opacity, o.userData.backdrop)
    }
  })
  faces.sort((a, b) => b[0] - a[0])
  for (const [, points, color, alpha] of faces) {
    polygon(points)
    pen.closePath()
    pen.globalAlpha = alpha
    pen.fillStyle = color
    pen.fill()
  }
  overlays.sort((a, b) => a[0] - b[0]).forEach(([, draw]) => draw())
  pen.globalAlpha = 1
}
