'use client'
import { useEffect, useRef } from 'react'
import { useVolume } from './volume-context'

const mottos = {
  502: ['是备考神器，还是夺命杀器。'],
  619: ['“仲夏夜茫，七月未央”', '神秘新型毒品“蓝金”从何而来。'],
}
export function Ink({ dismiss }: { dismiss: () => void }) {
  const { id } = useVolume(),
    ref = useRef<HTMLCanvasElement>(null)
  const lines = mottos[id]
  useEffect(() => {
    const el = ref.current!,
      ctx = el.getContext('2d')
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const guard = setTimeout(dismiss, reduced ? 1800 : 4900)
    let stopped = false,
      frame = 0
    async function reveal() {
      if (!ctx || reduced) return
      await Promise.race([
        document.fonts.load('108px Shou', lines.join('')).catch(() => {}),
        new Promise((ok) => setTimeout(ok, 300)),
      ])
      if (stopped) return
      const w = el.width,
        h = el.height
      const mask = document.createElement('canvas')
      mask.width = w
      mask.height = h
      const pen = mask.getContext('2d')!
      pen.fillStyle = 'white'
      pen.textAlign = 'center'
      pen.textBaseline = 'middle'
      lines.forEach((line, j) => {
        const size = j ? 78 : 108
        pen.font = size + 'px Shou,KaiTi,serif'
        const width = pen.measureText(line).width
        let left = (w - width) / 2
        for (const char of line) {
          const advance = pen.measureText(char).width
          pen.save()
          pen.translate(
            left + advance / 2,
            h / 2 +
              (lines.length === 1 ? 0 : j ? 68 : -62) +
              (Math.random() - 0.5) * 8,
          )
          pen.rotate((Math.random() - 0.5) * 0.09)
          pen.fillText(char, 0, 0)
          pen.restore()
          left += advance
        }
      })
      const pixels = pen.getImageData(0, 0, w, h).data
      const grains: {
        x: number
        y: number
        v: number
        birth: number
        decay: number
        drift: number
        fall: number
      }[] = []
      for (let y = 0; y < h; y += 2)
        for (let x = 0; x < w; x += 2) {
          if (pixels[(y * w + x) * 4 + 3] < 75) continue
          const v = Math.random()
          grains.push({
            x,
            y,
            v,
            birth:
              (x / w) * 0.73 +
              v * 0.32 +
              (lines.length > 1 && y > h / 2 ? 0.35 : 0),
            decay: 2.38 + (x / w) * 0.63 + v * 0.32,
            drift: Math.random() * 180 - 40,
            fall: Math.random() * 185,
          })
        }
      if (!grains.length) return
      el.classList.add('painted')
      const start = performance.now()
      function draw(now: number) {
        const t = (now - start) / 1000
        ctx!.clearRect(0, 0, w, h)
        for (const g of grains) {
          const rise = Math.max(0, (g.birth - t) * 2.2),
            ash = Math.max(0, (t - g.decay) * 1.28)
          if (rise >= 1 || ash >= 1) continue
          ctx!.globalAlpha = (1 - rise) * (1 - ash)
          ctx!.fillStyle =
            ash > 0.24
              ? g.v > 0.55
                ? '#ad907b'
                : '#653933'
              : g.v > 0.75
                ? '#ff523b'
                : g.v > 0.16
                  ? '#db261c'
                  : '#901411'
          ctx!.fillRect(
            g.x +
              (ash * ash - rise) * g.drift +
              ash * Math.sin(g.y + ash * 9) * 16,
            g.y + rise * rise * g.fall - ash * (g.fall + 15),
            2.45,
            2.45,
          )
        }
        if (t < 4.15) frame = requestAnimationFrame(draw)
        else dismiss()
      }
      frame = requestAnimationFrame(draw)
    }
    reveal()
    return () => {
      stopped = true
      cancelAnimationFrame(frame)
      clearTimeout(guard)
    }
  }, [id, dismiss, lines])
  return (
    <button
      type="button"
      className="ink-screen"
      aria-label={'跳过开卷动画 · ' + lines.join(' ')}
      onClick={dismiss}
    >
      <canvas ref={ref} width={1560} height={530} />
      <span>
        {lines.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </span>
      <small>跳过开卷</small>
    </button>
  )
}
