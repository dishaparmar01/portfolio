import { useEffect, useRef } from 'react'

export default function ParticleField({ reducedMotion }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return undefined

    const host = canvas.parentElement
    const finePointer = window.matchMedia('(pointer: fine)').matches
    const mobile = window.matchMedia('(max-width: 700px)').matches
    const points = []
    let frame = 0
    let width = 0
    let height = 0

    const resize = () => {
      const bounds = host.getBoundingClientRect()
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5)
      width = bounds.width
      height = bounds.height
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      points.length = 0
      const count = mobile ? 24 : 52
      for (let i = 0; i < count; i += 1) {
        points.push({
          x: Math.random() * width,
          y: Math.random() * height,
          dx: (Math.random() - 0.5) * 0.18,
          dy: (Math.random() - 0.5) * 0.18,
          radius: Math.random() * 1.4 + 0.4,
        })
      }
    }

    const draw = () => {
      context.clearRect(0, 0, width, height)
      const driftX = finePointer ? (window.innerWidth / 2 - pointerX) * 0.007 : 0
      const driftY = finePointer ? (window.innerHeight / 2 - pointerY) * 0.007 : 0

      points.forEach((point, index) => {
        if (!reducedMotion) {
          point.x += point.dx
          point.y += point.dy
          if (point.x < -4 || point.x > width + 4) point.dx *= -1
          if (point.y < -4 || point.y > height + 4) point.dy *= -1
        }

        const x = point.x + driftX
        const y = point.y + driftY
        context.beginPath()
        context.arc(x, y, point.radius, 0, Math.PI * 2)
        context.fillStyle = 'rgba(190, 207, 255, 0.48)'
        context.fill()

        for (let next = index + 1; next < points.length; next += 1) {
          const other = points[next]
          const dx = x - other.x
          const dy = y - other.y
          const distance = Math.sqrt(dx * dx + dy * dy)
          if (distance < 118) {
            context.beginPath()
            context.moveTo(x, y)
            context.lineTo(other.x, other.y)
            context.strokeStyle = `rgba(132, 157, 231, ${(1 - distance / 118) * 0.12})`
            context.lineWidth = 0.7
            context.stroke()
          }
        }
      })

      if (!reducedMotion) frame = window.requestAnimationFrame(draw)
    }

    let pointerX = window.innerWidth / 2
    let pointerY = window.innerHeight / 2
    const onPointerMove = event => {
      pointerX = event.clientX
      pointerY = event.clientY
    }
    const onResize = () => {
      window.cancelAnimationFrame(frame)
      resize()
      draw()
    }

    resize()
    draw()
    if (finePointer && !reducedMotion) window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('resize', onResize, { passive: true })

    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('resize', onResize)
    }
  }, [reducedMotion])

  return <canvas className="particle-field" ref={canvasRef} aria-hidden="true" />
}
