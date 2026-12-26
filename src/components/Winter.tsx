import { useEffect, useRef } from 'react'

export function Winter({ snow }: { snow: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let id = 0,
      last = 0,
      time = 0
    const flakes = Array.from({ length: 180 }, () => ({
      x: Math.random(),
      y: Math.random(),
      z: Math.random(),
      phase: Math.random() * 6,
    }))
    function render(now: number) {
      if (now - last > 1000 / 25 || !last) {
        const w = canvas.width,
          h = canvas.height
        ctx.clearRect(0, 0, w, h)
        time += Math.min(60, now - last) / 1000
        last = now
        for (let i = 0; i < Math.min(flakes.length, (w * h) / 1500); i++) {
          const { x, y, z, phase } = flakes[i]
          const tx = (w * x + 7 * Math.sin(time * 0.32 + phase) + (3 + 4 * z) * time) % w
          const ty = (h * y + (z * 10 + 5) * time) % h
          const inIntro = w / h < 1.07 ? ty < h * 0.41 : tx < w * 0.43 && ty < h * 0.71
          const fade = ty > h * 0.82 ? 0.65 : inIntro ? 0.42 : 1
          ctx.fillStyle = '#ebf8ff'
          ctx.globalAlpha = (0.21 + z * 0.59) * fade
          ctx.fillRect(Math.round(tx), Math.round(ty), z > 0.82 ? 2 : 1, z > 0.82 ? 2 : 1)
        }
      }
      if (!motion.matches && snow && !document.hidden) id = requestAnimationFrame(render)
    }
    function start() {
      cancelAnimationFrame(id)
      last = 0
      canvas.width = Math.round(canvas.clientWidth / (innerWidth < 600 ? 1.6 : 2.1))
      canvas.height = Math.round(canvas.clientHeight / (innerWidth < 600 ? 1.6 : 2.1))
      if (snow) render(performance.now())
    }
    const resize = new ResizeObserver(start)
    resize.observe(canvas)
    document.addEventListener('visibilitychange', start)
    motion.addEventListener('change', start)
    return () => {
      resize.disconnect()
      cancelAnimationFrame(id)
      document.removeEventListener('visibilitychange', start)
      motion.removeEventListener('change', start)
    }
  }, [snow])
  return (
    <div className="winter" aria-hidden="true">
      <picture>
        <source media="(max-aspect-ratio: 1/1), (max-width:550px)" srcSet="/valley-portrait.png" />
        <img className="valley" src="/valley.png" alt="" />
      </picture>
      <img className="moon" src="/moon.png" alt="" />
      <canvas className="snow" ref={ref} />
    </div>
  )
}
