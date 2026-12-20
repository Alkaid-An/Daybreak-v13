'use client'
import { bufferFraction, loginArt, officeArt, warmImage } from './warmup'
import { MusicSwitch, useMusicPlayer } from './radio'
import { useEffect, useRef } from 'react'

const unit = (x: number) => Math.max(0, Math.min(1, x))
const ease = (t: number) => 1 - Math.pow(1 - unit(t), 3)
function tunnel(c: CanvasRenderingContext2D, t: number, w: number, h: number) {
  const r = Math.max(w, h),
    theta = t * 0.34 + 0.15 * t * t
  c.fillStyle = '#05050b'
  c.fillRect(-w, -h, 2 * w, 2 * h)
  c.save()
  c.rotate(theta)
  for (let k = 16; k >= -2; k--) {
    const z = k - ((t * 4 + t * t * 3) % 1)
    if (z <= -0.86) continue
    const s = (0.6 * r) / (z + 1),
      next = (0.6 * r) / (z + 1.94)
    const offset = k + Math.floor(t * 4 + t * t * 3) * -1
    c.globalAlpha = Math.min(1, 2.9 / (z + 1.5))
    for (let n = 0; n < 30; n++) {
      c.rotate(Math.PI / 15)
      const seed = Math.abs(Math.sin(n * 42 + offset * 4.1))
      if (seed > 0.96) continue
      const a = 1 + seed * 0.66,
        b = a + 0.25 + seed,
        u = 0.035 + 0.053 * seed
      c.strokeStyle = (n + k) % 4 ? '#e43648' : '#cfe5ff'
      c.lineWidth = Math.max(0.65, Math.min(3, s * 0.006))
      c.fillStyle = (n + k) % 5 ? '#140e17' : '#3c111e'
      c.beginPath()
      c.moveTo(s * a, -s * u)
      c.lineTo(next * a, -next * u)
      c.lineTo(next * a, next * u)
      c.lineTo(s * a, s * u)
      c.closePath()
      c.fill()
      c.stroke()
      c.strokeRect(a * s, -u * s, (b - a) * s, 2 * u * s)
      if (seed < 0.4)
        c.fillRect(s * a + 3, -u * s * 0.6, (b - a) * s * 0.6, 1.2 * u * s)
    }
  }
  c.restore()
  for (const side of [-1, 1]) {
    const q = 0.018 + 0.39 * unit(t / 2.4) ** 3
    const g = c.createRadialGradient(
      w * side * q,
      0,
      0,
      w * q * side,
      0,
      r * (0.16 + q),
    )
    g.addColorStop(0, '#fff7ef')
    g.addColorStop(0.07, side < 0 ? '#479aff' : '#ff233d')
    g.addColorStop(1, 'transparent')
    c.globalCompositeOperation = 'screen'
    c.fillStyle = g
    c.fillRect(-w, -h, w * 2, h * 2)
  }
  c.globalCompositeOperation = 'source-over'
  for (let i = 0; i < 4; i++) {
    const p = unit((t - 0.18 - i * 0.35) / 1.15)
    if (!p || p === 1) continue
    c.save()
    const side = i % 2 ? 1 : -1
    c.rotate(side * (0.28 + 0.22 * p))
    c.translate(0, side * h * (0.085 + Math.pow(p, 3) * 0.82))
    const scale = r * (0.014 + 0.084 * p * p)
    c.scale(scale / 100, scale / 100)
    c.globalAlpha = Math.min(1, p * 5, (1 - p) * 9)
    c.fillStyle = i % 3 === 2 ? '#d8cfbb' : '#c9a153'
    c.fillRect(-10000, -50, 20000, 100)
    c.fillStyle = '#191616'
    c.font = 'bold 51px sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (let l = -10; l <= 10; l++)
      c.fillText('◼　警 戒 线　 /　 DO NOT CROSS　', l * 860 - 600 * p, 0)
    c.restore()
  }
}
// A cut-paper silhouette assembled from abstract ink fragments.
const cuts = [
  'M54 91L230 91 222 110Q192 106 182 129L133 257 42 245Q33 240 45 214L88 123Q95 103 54 106Z',
  'M202 90H352V108H302L286 152Q284 161 265 161H188L191 149H267L279 111H230Q221 131 243 143Q212 140 215 111H206Z',
  'M117 179L164 185 132 260 37 249 42 234 95 228Z',
  'M62 48H221L202 96H52Z',
  'M197 49H356V94H180Z',
  'M109 47L116 38H138L143 49ZM319 48V40H338L344 51Z',
].map(
  (d, i) =>
    [
      d,
      [120, -121, 70, -71, 72, 160][i],
      [-72, 98, 151, -153, -86, 138][i],
    ] as const,
)
export function Prologue({
  end,
  office = false,
  movie,
  section,
  meter,
}: {
  section?: string
  meter?: { value: number }
  movie?: React.RefObject<HTMLVideoElement | null>
  office?: boolean
  end: () => void
}) {
  const player = useMusicPlayer()
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = ref.current!,
      c = el.getContext('2d')
    if (!c || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      end()
      return
    }
    const grain = document.createElement('canvas')
    grain.width = grain.height = 420
    const gc = grain.getContext('2d')!,
      noise = gc.createImageData(420, 420)
    for (let i = 0; i < noise.data.length; i += 4) {
      noise.data[i + 3] = Math.random() ** 6 * 88
    }
    gc.putImageData(noise, 0, 0)
    const paper = c.createPattern(grain, 'repeat')!,
      shapes = cuts.map(([d]) => new Path2D(d))
    // Use the actual login video and soundtrack buffers. Safari can defer
    // either stream until a gesture, so neither may block sign-in indefinitely.
    const assets = meter ? [] : office ? officeArt : loginArt
    let decoded = 0,
      audio = 0,
      video = 0
    for (const name of assets) {
      warmImage(name).then(
        () => decoded++,
        () => decoded++,
      )
    }
    function readiness() {
      if (meter) return meter.value
      const images = decoded / assets.length
      if (office) return images
      const a = player.current,
        v = movie?.current
      audio = Math.max(audio, Number(a?.dataset.songProgress || 0))
      video = Math.max(video, v?.error ? 1 : bufferFraction(v ?? null, 4))
      return images * 0.35 + audio * 0.35 + video * 0.3
    }
    let last = performance.now()
    const start = performance.now()
    let frame = 0,
      progress = 0,
      finish = 0
    function run(now: number) {
      const t = office ? 3.82 + (now - start) / (meter ? 335 : 540) : (now - start) / 1000
      if (t >= (office ? 19 : 7.6)) {
        end()
        return
      }
      if (t >= 4.12) {
        const target = Math.min(unit((t - 4.12) / 1.85), readiness())
        // Ease late completions over several frames instead of jumping.
        progress =
          t >= (office ? 18 : 7)
            ? 1
            : Math.max(
                progress,
                Math.min(target, progress + (now - last) / 240),
              )
        last = now
        if (progress === 1 && !finish) finish = t
        if (finish && t - finish > 0.51) {
          end()
          return
        }
      }
      const w = el.clientWidth,
        h = el.clientHeight,
        r = Math.min(devicePixelRatio, 1.5)
      if (el.width !== Math.round(w * r) || el.height !== Math.round(h * r)) {
        el.width = Math.round(w * r)
        el.height = Math.round(h * r)
      }
      c!.setTransform(r, 0, 0, r, 0, 0)
      const ctx = c!
      ctx.globalAlpha = 1
      if (t < 2.4) {
        ctx.save()
        ctx.translate(w * 0.5, h * 0.5)
        tunnel(ctx, t, w, h)
        ctx.restore()
        ctx.globalAlpha = unit((t - 1.98) / 0.42)
        ctx.fillStyle = '#fdf7ee'
        ctx.fillRect(0, 0, w, h)
      } else {
        const flight = progress,
          build = ease((t - 2.4) / 1.5),
          zoom = 1 + 1.6 * (1 - build)
        const v = ctx.createRadialGradient(
          w * 0.46,
          h * 0.45,
          0,
          w * 0.46,
          h * 0.45,
          Math.hypot(w, h) * 0.57,
        )
        v.addColorStop(0, '#ebe8e1')
        v.addColorStop(0.73, '#bdbebe')
        v.addColorStop(1, '#505056')
        ctx.fillStyle = v
        ctx.fillRect(0, 0, w, h)
        const u = Math.min(w / 1040, h / 525),
          lineY = h * 0.43,
          travel = flight * 285
        const cx = w * 0.5 - 505 * u
        ctx.save()
        ctx.translate(cx + u * (225 - travel), lineY)
        ctx.scale(u * zoom, u * zoom)
        ctx.rotate((1 - build) * 0.25)
        ctx.translate(-172, -72)
        ctx.fillStyle = '#101119'
        cuts.forEach(([, x, y], i) => {
          const k = 1 - ease((t - 2.38 - i * 0.132) / 0.96)
          ctx.save()
          ctx.translate(
            k * x - Math.sin(Math.PI * unit((t - 4.12) * 3.8)) * 26,
            k * y,
          )
          ctx.rotate(k * (i % 2 ? -0.48 : 0.41))
          ctx.fill(shapes[i])
          ctx.restore()
        })
        ctx.restore()
        ctx.save()
        ctx.translate(cx, lineY)
        ctx.scale(u, u)
        const tip = 409 + flight * 583
        ctx.globalAlpha = build
        ctx.fillStyle = '#49423c55'
        ctx.fillRect(409, 0, 586, 1)
        for (let i = 0; i <= 40; i++)
          ctx.fillRect(409 + i * 14.6, 14, 1, i % 4 ? 3 : 10)
        if (flight) {
          const tail = ctx.createLinearGradient(409 - travel, 0, tip, 0)
          tail.addColorStop(0, '#73676020')
          tail.addColorStop(0.7, '#8d1819')
          tail.addColorStop(1, '#d42721')
          ctx.fillStyle = tail
          ctx.fillRect(409 - travel, -2, tip - 409 + travel, 4)
          ctx.fillStyle = '#1d1515'
          ctx.beginPath()
          ctx.moveTo(tip - 18, -6)
          ctx.quadraticCurveTo(tip - 2, -6, tip + 5, 0)
          ctx.quadraticCurveTo(tip, 6, tip - 18, 6)
          ctx.fill()
        }
        ctx.fillStyle = '#26252a'
        ctx.font = 'bold 20px monospace'
        ctx.fillText(
          section ? '正在载入' + section : office ? '正在载入夜班办公室' : 'D A Y B R E A K    /    0 5 0 2',
          410,
          72,
        )
        ctx.textAlign = 'right'
        ctx.fillStyle = '#7c1a19'
        ctx.font = '40px Georgia'
        ctx.fillText(Math.round(flight * 100) + '%', 995, 77)
        ctx.restore()
        ctx.fillStyle = paper
        ctx.fillRect(0, 0, w, h)
        ctx.globalAlpha = finish ? unit((t - finish - 0.1) / 0.41) : 0
        ctx.fillStyle = '#090c12'
        ctx.fillRect(0, 0, w, h)
      }
      frame = requestAnimationFrame(run)
    }
    frame = requestAnimationFrame(run)
    return () => cancelAnimationFrame(frame)
  }, [end, office, movie, player, section, meter])
  return (
    <div className="prologue">
      {!section && <MusicSwitch intro />}
      <canvas ref={ref} aria-label={section ? '正在载入' + section : office ? '正在载入办公室' : '破晓片头'} />
    </div>
  )
}
