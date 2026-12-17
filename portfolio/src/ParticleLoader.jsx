import { useEffect, useRef } from 'react'

function createSilhouette() {
  const points = []
  const random = Math.random

  const addEllipsoid = (center, radii, count) => {
    for (let index = 0; index < count; index += 1) {
      const vertical = random() * 2 - 1
      const angle = random() * Math.PI * 2
      const horizontal = Math.sqrt(1 - vertical * vertical)
      points.push({
        x: center[0] + radii[0] * horizontal * Math.cos(angle),
        y: center[1] + radii[1] * vertical,
        z: center[2] + radii[2] * horizontal * Math.sin(angle),
      })
    }
  }

  const addSegment = (start, end, count, radius) => {
    const direction = end.map((value, index) => value - start[index])
    const length = Math.hypot(...direction)
    const axis = direction.map(value => value / length)
    const reference = Math.abs(axis[1]) < 0.85 ? [0, 1, 0] : [1, 0, 0]
    let tangent = [
      axis[1] * reference[2] - axis[2] * reference[1],
      axis[2] * reference[0] - axis[0] * reference[2],
      axis[0] * reference[1] - axis[1] * reference[0],
    ]
    const tangentLength = Math.hypot(...tangent)
    tangent = tangent.map(value => value / tangentLength)
    const bitangent = [
      axis[1] * tangent[2] - axis[2] * tangent[1],
      axis[2] * tangent[0] - axis[0] * tangent[2],
      axis[0] * tangent[1] - axis[1] * tangent[0],
    ]

    for (let index = 0; index < count; index += 1) {
      const along = random()
      const angle = random() * Math.PI * 2
      const offset = radius * Math.sqrt(random())
      points.push({
        x: start[0] + direction[0] * along + offset * (tangent[0] * Math.cos(angle) + bitangent[0] * Math.sin(angle)),
        y: start[1] + direction[1] * along + offset * (tangent[1] * Math.cos(angle) + bitangent[1] * Math.sin(angle)),
        z: start[2] + direction[2] * along + offset * (tangent[2] * Math.cos(angle) + bitangent[2] * Math.sin(angle)),
      })
    }
  }

  addEllipsoid([0, 0.73, 0], [0.13, 0.16, 0.12], 50)
  addSegment([0, 0.57, 0], [0, 0.48, 0], 14, 0.055)
  addEllipsoid([0, 0.22, 0], [0.29, 0.34, 0.15], 88)
  addEllipsoid([0, -0.08, 0], [0.24, 0.14, 0.14], 36)

  addSegment([-0.2, 0.42, 0], [-0.32, 0.16, 0.02], 30, 0.075)
  addSegment([-0.32, 0.16, 0.02], [0.17, 0.28, 0.12], 42, 0.062)
  addSegment([0.2, 0.42, 0], [0.32, 0.16, 0.02], 30, 0.075)
  addSegment([0.32, 0.16, 0.02], [-0.17, 0.25, 0.12], 42, 0.062)
  addEllipsoid([0.17, 0.28, 0.12], [0.055, 0.04, 0.045], 10)
  addEllipsoid([-0.17, 0.25, 0.12], [0.055, 0.04, 0.045], 10)

  addSegment([-0.12, -0.17, 0], [-0.14, -0.86, 0], 48, 0.075)
  addSegment([0.12, -0.17, 0], [0.14, -0.86, 0], 48, 0.075)
  addEllipsoid([-0.14, -0.89, 0.02], [0.09, 0.045, 0.14], 14)
  addEllipsoid([0.14, -0.89, 0.02], [0.09, 0.045, 0.14], 14)

  return points.map(target => ({
    target,
    start: {
      x: (random() - 0.5) * 1.5,
      y: (random() - 0.5) * 2.4,
      z: (random() - 0.5) * 0.9,
    },
    radius: 0.55 + random() * 0.9,
    phase: random() * Math.PI * 2,
    alpha: 0.55 + random() * 0.45,
  }))
}

function ParticleLoader({ active = true }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    if (!active) return undefined

    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return undefined

    const points = createSilhouette()
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
    let reducedMotion = motionPreference.matches
    let animationFrame = 0
    let startTime = performance.now()
    let width = 0
    let height = 0
    let scale = 0
    let pixelRatio = 1

    const draw = now => {
      const elapsed = Math.max(0, now - startTime)
      const progress = reducedMotion ? 1 : Math.min(1, elapsed / 1350)
      const eased = progress * progress * (3 - 2 * progress)
      const rotation = reducedMotion ? 0 : elapsed * 0.00005
      const cos = Math.cos(rotation)
      const sin = Math.sin(rotation)

      context.clearRect(0, 0, width, height)
      context.globalCompositeOperation = 'lighter'
      context.shadowColor = 'rgba(230, 238, 255, 0.65)'
      context.shadowBlur = 3

      points.forEach(point => {
        const drift = reducedMotion ? 0 : Math.sin(elapsed * 0.0014 + point.phase) * (1 - eased) * 0.045
        const x = point.start.x + (point.target.x - point.start.x) * eased + drift
        const y = point.start.y + (point.target.y - point.start.y) * eased
        const z = point.start.z + (point.target.z - point.start.z) * eased
        const rotatedX = x * cos - z * sin
        const rotatedZ = x * sin + z * cos
        const perspective = 4 / (4 + rotatedZ)
        const screenX = width * 0.5 + rotatedX * scale * perspective
        const screenY = height * 0.53 - y * scale * perspective
        const depthAlpha = Math.max(0.35, Math.min(1, 0.76 + rotatedZ * 0.18))

        context.globalAlpha = point.alpha * depthAlpha
        context.fillStyle = '#f3f6ff'
        context.beginPath()
        context.arc(screenX, screenY, point.radius, 0, Math.PI * 2)
        context.fill()
      })

      context.globalAlpha = 1
      context.globalCompositeOperation = 'source-over'
      if (!reducedMotion) animationFrame = window.requestAnimationFrame(draw)
    }

    const resize = () => {
      const bounds = canvas.getBoundingClientRect()
      if (!bounds.width || !bounds.height) return
      width = bounds.width
      height = bounds.height
      pixelRatio = Math.min(window.devicePixelRatio || 1, 1.25)
      canvas.width = Math.max(1, Math.round(width * pixelRatio))
      canvas.height = Math.max(1, Math.round(height * pixelRatio))
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
      scale = Math.min(width * 0.46, height * 0.42)
      if (reducedMotion) draw(startTime + 1500)
    }

    const onMotionChange = event => {
      reducedMotion = event.matches
      window.cancelAnimationFrame(animationFrame)
      if (reducedMotion) {
        draw(startTime + 1500)
      } else {
        startTime = performance.now()
        animationFrame = window.requestAnimationFrame(draw)
      }
    }

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas)
    if (motionPreference.addEventListener) {
      motionPreference.addEventListener('change', onMotionChange)
    } else {
      motionPreference.addListener(onMotionChange)
    }

    resize()
    if (reducedMotion) {
      draw(startTime + 1500)
    } else {
      animationFrame = window.requestAnimationFrame(draw)
    }

    return () => {
      resizeObserver.disconnect()
      if (motionPreference.removeEventListener) {
        motionPreference.removeEventListener('change', onMotionChange)
      } else {
        motionPreference.removeListener(onMotionChange)
      }
      window.cancelAnimationFrame(animationFrame)
    }
  }, [active])

  return <canvas ref={canvasRef} className="model-particle-canvas" aria-hidden="true" />
}

export default ParticleLoader
