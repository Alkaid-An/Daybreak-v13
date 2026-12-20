'use client'
import { useEffect, useRef } from 'react'

export type Stage = 'login' | 'film' | 'office'
const tau = Math.PI * 2
const clamp = (x: number) => Math.min(1, Math.max(0, x))
export function Atmosphere({ stage }: { stage: Stage }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext('2d')!
    const still = matchMedia('(prefers-reduced-motion:reduce)').matches
    if (still) return
    let w = 0,
      h = 0,
      frame = 0
    const size = () => {
      const r = Math.min(devicePixelRatio, 1.5)
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = w * r
      canvas.height = h * r
      ctx.setTransform(r, 0, 0, r, 0, 0)
    }
    size()
    window.addEventListener('resize', size)
    const seeds = Array.from({ length: 440 }, () =>
      Array.from({ length: 7 }, () => Math.random()),
    )
    // Perspective projection of a cupped petal rotating about its stem and transverse axis.
    function petal(
      x: number,
      y: number,
      s: number,
      theta: number,
      phi: number,
      white: boolean,
    ) {
      const a = Math.cos(theta),
        b = Math.sin(theta),
        c = Math.cos(phi),
        d = Math.sin(phi)
      const path = new Path2D()
      function pt(u: number, v: number) {
        const z = 0.34 * u * u + 0.13 * v * v + 0.11 * u * v
        const rx = u * c - z * d,
          depth = u * d + z * c,
          k = s / (1 + depth * 0.22)
        return [x + k * (rx * a - v * b), y + k * (v * a + rx * b)] as const
      }
      path.moveTo(...pt(0, 1))
      path.bezierCurveTo(
        ...pt(-0.45, 0.8),
        ...pt(-1.42, -0.74),
        ...pt(-0.54, -0.92),
      )
      path.bezierCurveTo(
        ...pt(-0.16, -1.13),
        ...pt(-0.2, -0.68),
        ...pt(0.17, -0.91),
      )
      path.bezierCurveTo(...pt(0.98, -1.28), ...pt(1.19, 0.31), ...pt(0, 1))
      const g = ctx.createLinearGradient(...pt(-0.5, -0.78), ...pt(0.7, 0.84))
      g.addColorStop(0, white ? '#fffef2' : '#ff4939')
      g.addColorStop(0.45, white ? '#eee7d6' : '#b90c19')
      g.addColorStop(1, white ? '#8997a4' : '#3e0008')
      ctx.fillStyle = g
      ctx.fill(path)
    }
    const t0 = performance.now()
    function draw(now: number) {
      const t = (now - t0) / 1000
      ctx.clearRect(0, 0, w, h)
      if (stage !== 'film') {
        ctx.beginPath()
        for (const [u, v, z, q] of seeds) {
          const y = ((v + t * (0.7 + z * 0.8)) % 1) * 1.2 * h - 0.1 * h
          const x = (u * w * 1.25 - 0.17 * y + w * 1.25) % (w * 1.25),
            l = 5 + q * q * 34
          ctx.moveTo(x, y)
          ctx.lineTo(x - l * 0.17, y + l)
        }
        ctx.lineWidth = 0.7
        ctx.strokeStyle = 'rgba(193,221,250,.22)'
        ctx.stroke()
        if (stage === 'login') {
          for (let i = 0; i < 13; i++) {
            const [a, b, c, d, f] = seeds[i]
            const k = (b + t * (0.026 + d * 0.02)) % 1
            const x =
              ((a * 0.59 + 0.12 * k + 0.036 * Math.sin(k * 7 + c * 8)) % 0.65) *
              w
            ctx.globalAlpha = 0.75 * clamp(5 * k) * clamp((1 - k) * 6)
            petal(
              x,
              h * (0.93 - k * 0.85),
              3 + f * f * 10,
              t * 0.65 + c * 7,
              t * 1.2 + d * 6,
              false,
            )
          }
        }
      } else {
        if (t < 5.7) {
          // Moving pockets of firelight, concentrated on the burning horizon.
          ctx.globalCompositeOperation = 'screen'
          for (let i = 0; i < 20; i++) {
            const [x, y, z, f] = seeds[i]
            const phase = (t * (0.65 + z) + f) % 1
            const r = Math.max(1, w * (0.035 + 0.1 * y))
            const cx = w * (x + 0.016 * Math.sin(t * 6 + f * 40)),
              cy = h * (0.61 - 0.21 * phase - 0.12 * z)
            const light = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
            light.addColorStop(0, '#ffad27')
            light.addColorStop(0.46, '#ef47086b')
            light.addColorStop(1, '#d2180000')
            ctx.globalAlpha = Math.sin(phase * Math.PI) * clamp(5.06 - t) * 0.54
            ctx.fillStyle = light
            ctx.fillRect(cx - r, cy - r, r * 2, r * 2)
          }
          ctx.globalCompositeOperation = 'source-over'
          for (const [a, b, c, d, f] of seeds) {
            const k = (b + t * (0.12 + 0.55 * d)) % 1
            ctx.globalAlpha = clamp((5.7 - t) * 2) * Math.sin(k * Math.PI)
            ctx.fillStyle = c > 0.5 ? '#ff9a32' : '#fffbc1'
            ctx.beginPath()
            ctx.ellipse(
              w * (a + 0.08 * k + 0.02 * Math.sin(t * 3 + a * 122)),
              h * (1 - k),
              0.6 + f * 1.3,
              1 + f * d * 4,
              0.48 * Math.cos(t * 3 + a * 122),
              0,
              tau,
            )
            ctx.fill()
          }
        }
        for (let i = 0; i < 135; i++) {
          const [a, b, c, d, f, g, j] = seeds[i]
          if (t >= 5.05 && t < 11) {
            const k = Math.max(0, t - 5.05 - c * 0.38),
              p = 1 - Math.exp(-k * 1.5)
            ctx.globalAlpha = clamp(k * 12) * clamp(10.9 - t)
            petal(
              w *
                (0.5 +
                  (a - 0.5) * p * 1.35 +
                  k * 0.04 +
                  0.08 * Math.sin(k * 2 + c * 9) * p),
              h *
                (0.55 +
                  (b - 0.55) * p -
                  0.16 * k * d +
                  0.06 * Math.cos(k * 3 + a * 7) * p),
              (p * (5 + f ** 4 * 56)) / (1 + k * 0.17),
              g * 8 + k * 2,
              k * (2 + 3 * j) + g * 6,
              false,
            )
          }
          if (t >= 10.6) {
            const k = t - 10.6,
              burst = Math.max(0, t - 15.5) ** 2
            const r = 0.2 + c * 0.55 + burst * 0.22,
              angle = a * tau + k * (0.25 + f * 0.3)
            ctx.globalAlpha = clamp(k - b * 2) * clamp(17.65 - t)
            petal(
              w * (0.5 + Math.cos(angle) * r + 0.06 * Math.sin(k * 3 + g * 5)),
              h * (0.49 + Math.sin(angle) * r * 1.1),
              3 + d ** 5 * 26 + burst * 8,
              angle + k * 1.4,
              k * (1.6 + j) + b * 8,
              true,
            )
          }
        }
      }
      ctx.globalAlpha = 1
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', size)
    }
  }, [stage])
  return <canvas ref={ref} aria-hidden="true" className={'weather ' + stage} />
}
