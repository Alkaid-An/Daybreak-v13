'use client'
import { useVolume } from './volume-context'
import { useEffect, useRef, useState } from 'react'

// A cylindrical strip mesh, bent progressively around the bound edge.
// Camera projection and per-strip lighting work even without GPU acceleration.
const clamp = (x: number) => Math.max(0, Math.min(1, x))
const curve = (x: number) => x * x * (3 - 2 * x)
function sheet(
  ctx: CanvasRenderingContext2D,
  texture: HTMLCanvasElement | HTMLImageElement,
  t: number,
  rigid = false,
) {
  const count = 72,
    height = 572,
    width = 440,
    flex = Math.sin(t * Math.PI)
  const vertices = [{ x: 0, y: 0, h: height, shade: 0, z: 0 }]
  let x = 0,
    z = 0
  for (let s = 1; s <= count; s++) {
    const u = s / count
    const angle = Math.PI * t + flex * (rigid ? 0.02 : 1.32) * (0.53 - u)
    x += (width * Math.cos(angle)) / count
    z += (width * Math.sin(angle)) / count
    const persp = 1500 / (1500 - z)
    vertices.push({
      x: x * persp + z * 0.08,
      y: (1 - persp) * height * 0.5 - z * 0.02,
      h: height * persp,
      shade: (1 - Math.abs(Math.cos(angle))) * 0.31,
      z,
    })
  }
  const edge = vertices[count]
  ctx.save()
  ctx.fillStyle = 'rgba(39,17,4,' + flex * 0.25 + ')'
  ctx.shadowColor = '#170901a6'
  ctx.shadowBlur = 18 + flex * 36
  ctx.fillRect(0, 7, edge.x + edge.z * 0.28, height)
  ctx.restore()
  const strips = vertices
    .slice(1)
    .map((v, i) => ({ v, i }))
    .sort((a, b) => a.v.z - b.v.z)
  for (const { i, v } of strips) {
    const start = vertices[i],
      dx = v.x - start.x
    if (Math.abs(dx) < 0.01) continue
    ctx.save()
    ctx.translate(start.x, start.y)
    ctx.transform(dx, v.y - start.y, 0, start.h, 0, 0)
    const bleed = 1 + 0.8 / Math.abs(dx)
    ctx.drawImage(
      texture,
      (i * texture.width) / count,
      0,
      texture.width / count,
      texture.height,
      0,
      0,
      bleed,
      1,
    )
    ctx.fillStyle = 'rgba(61,30,11,' + v.shade + ')'
    ctx.fillRect(0, 0, bleed, 1)
    ctx.restore()
  }
}
function makePage(
  base: HTMLImageElement,
  heading: string,
  index: number,
  volume: number,
) {
  const page = document.createElement('canvas')
  page.width = 440
  page.height = 572
  const ctx = page.getContext('2d')!
  ctx.fillStyle = '#e8d8b9'
  ctx.fillRect(0, 0, 440, 572)
  if (base.naturalWidth)
    ctx.drawImage(
      base,
      base.width * 0.54,
      base.height * 0.1,
      base.width * 0.36,
      base.height * 0.74,
      0,
      0,
      440,
      572,
    )
  ctx.fillStyle = '#4a3428'
  ctx.font = '25px Song,serif'
  ctx.fillText(heading, 53, 74)
  ctx.font = '14px monospace'
  ctx.fillText('N° ' + volume + '     /     0' + (index + 1), 54, 112)
  for (let i = 0; i < 13; i++) {
    ctx.fillStyle = '#593b2b51'
    ctx.fillRect(48, 146 + i * 29, 344, 1)
  }
  ctx.strokeStyle = '#913e32ab'
  ctx.lineWidth = 2
  ctx.strokeRect(310, 60, 78, 32)
  ctx.fillStyle = '#913e32'
  ctx.font = '18px Song,serif'
  ctx.fillText('归 档', 325, 83)
  return page
}
export function Turn({
  kind = 'file',
  reverse = false,
  single = false,
  mini = false,
  opened = true,
}: {
  kind?: 'file' | 'book' | 'manual'
  reverse?: boolean
  single?: boolean
  mini?: boolean
  opened?: boolean
}) {
  const { id: volume } = useVolume()
  const canvas = useRef<HTMLCanvasElement>(null),
    progress = useRef(0)
  useEffect(() => {
    const el = canvas.current!,
      ctx = el.getContext('2d')
    if (!ctx || window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      return
    const base = new Image(),
      cover = new Image()
    base.src = '/' + kind + '.webp'
    cover.src = '/cover.webp'
    let frame = 0,
      done = false
    Promise.all([base.decode(), cover.decode()])
      .catch(() => {})
      .then(() => {
        if (done) return
        const sheets = Array.from(
          { length: single ? 1 : mini ? 2 : 3 },
          (_, i) =>
            makePage(
              base,
              kind === 'file'
                ? '刑事案件卷宗'
                : kind === 'manual'
                  ? '禁毒知识手册'
                  : '调查手记',
              i,
              volume,
            ),
        )
        const start = performance.now(),
          initial = progress.current
        function draw(now: number) {
          if (!ctx || done) return
          const duration = mini ? 640 : single ? 680 : 1270
          const t = clamp((now - start) / duration)
          const time = mini ? clamp(initial + (opened ? 1 : -1) * t) : t
          progress.current = time
          ctx.setTransform(el.width / 1250, 0, 0, el.height / 900, 0, 0)
          ctx.clearRect(0, 0, 1250, 900)
          ctx.translate(625, 164)
          if (reverse) ctx.scale(-1, 1)
          if (mini && base.naturalWidth && time > 0) {
            ctx.save()
            const width = 490 * curve(clamp(time * 2))
            ctx.beginPath()
            ctx.rect(-width, -60, width + 520, 720)
            ctx.clip()
            ctx.drawImage(base, -486, -32, 972, 660)
            ctx.restore()
          }
          if (time < 1) {
            for (let i = sheets.length - 1; i >= 0; i--) {
              const p = curve(
                clamp(
                  single
                    ? time
                    : mini
                      ? (time - 0.23 - i * 0.12) / 0.65
                      : (time - i * 0.16) / 0.68,
                ),
              )
              if (p < 1) sheet(ctx, sheets[i], p)
            }
            if ((mini || kind === 'book') && time < 0.61 && cover.naturalWidth)
              sheet(ctx, cover, curve(time / 0.61), true)
          }
          if (t < 1 && (!mini || time !== (opened ? 1 : 0)))
            frame = requestAnimationFrame(draw)
        }
        draw(start + 1)
      })
    return () => {
      done = true
      cancelAnimationFrame(frame)
    }
  }, [kind, reverse, single, mini, opened, volume])
  return (
    <canvas
      aria-hidden
      className={mini ? 'tiny-turn' : 'paper-turn'}
      ref={canvas}
      width={mini ? 380 : 1250}
      height={mini ? 280 : 900}
    />
  )
}
export function Pocket({
  onOpen,
  review = false,
}: {
  onOpen: () => void
  review?: boolean
}) {
  const [open, set] = useState(false)
  return (
    <button
      className={'pocket' + (open ? ' peek' : '')}
      aria-label={review ? '错题本' : '线索笔记'}
      onPointerEnter={() => set(true)}
      onPointerLeave={() => set(false)}
      onFocus={() => set(true)}
      onBlur={() => set(false)}
      onClick={onOpen}
    >
      <span className="mini-binding">
        <Turn mini kind="book" opened={open} />
      </span>
      <span>{review ? '错题本' : '笔记本'}</span>
    </button>
  )
}

type CornerProps = {
  kind?: 'file' | 'manual' | 'book'
  left?: () => void
  right?: () => void
  label?: string
  previous?: string
  heading?: string
}
export function Corners({
  left,
  right,
  kind = 'file',
  label = '向后翻页',
  previous = '向前翻页',
  heading,
}: CornerProps) {
  const { id: volume } = useVolume()
  const ref = useRef<HTMLCanvasElement>(null),
    frame = useRef(0),
    texture = useRef<HTMLCanvasElement | null>(null)
  const flip = useRef<{
    dir: number
    x: number
    y: number
    ratio: number
    span: number
    finish: () => void
    settling?: boolean
  } | null>(null)
  useEffect(() => {
    const img = new Image()
    let cancel = false
    const name =
      heading ||
      (kind === 'book'
        ? '调查手记'
        : kind === 'manual'
          ? '禁毒知识手册'
          : '刑事案件卷宗')
    texture.current = makePage(img, name, 0, volume)
    img.src = '/' + kind + '.webp'
    img
      .decode()
      .then(() => {
        if (!cancel) texture.current = makePage(img, name, 0, volume)
      })
      .catch(() => {})
    return () => {
      cancel = true
      cancelAnimationFrame(frame.current)
      flip.current = null
    }
  }, [kind, heading, volume])
  function render(t: number) {
    const ctx = ref.current?.getContext('2d')
    if (!ctx || !texture.current || !flip.current) return
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, 1250, 900)
    if (t <= 0 || t >= 1) return
    ctx.translate(625, 164)
    ctx.scale(flip.current.dir, 1)
    ctx.globalAlpha = Math.min(1, t * 13, (1 - t) * 10)
    ctx.transform(1, -0.14 * Math.sin(t * Math.PI), 0, 1, 0, 0)
    sheet(ctx, texture.current, t)
  }
  function settle(commit: boolean) {
    const g = flip.current
    if (!g || g.settling) return
    g.settling = true
    const from = g.ratio,
      to = commit ? 1 : 0,
      start = performance.now()
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 1
      : Math.max(180, 670 * Math.abs(to - from))
    const draw = (now: number) => {
      const t = clamp((now - start) / duration)
      render(from + (to - from) * curve(t))
      if (t < 1) {
        frame.current = requestAnimationFrame(draw)
        return
      }
      flip.current = null
      if (commit) g.finish()
    }
    frame.current = requestAnimationFrame(draw)
  }
  function handle(dir: number, fn: () => void) {
    return (
      <button
        className={'curl ' + (dir === 1 ? 'next-curl' : 'prev-curl')}
        aria-label={dir === 1 ? label : previous}
        title={dir === 1 ? label : previous}
        onPointerDown={(e) => {
          if (e.button !== 0 || flip.current) return
          e.currentTarget.setPointerCapture(e.pointerId)
          flip.current = {
            dir,
            x: e.clientX,
            y: e.clientY,
            ratio: 0.025,
            span: (ref.current?.clientWidth || 800) * 0.55,
            finish: fn,
          }
          render(0.025)
        }}
        onPointerMove={(e) => {
          const g = flip.current
          if (
            !g ||
            g.settling ||
            !e.currentTarget.hasPointerCapture(e.pointerId)
          )
            return
          g.ratio = clamp(
            ((g.x - e.clientX) * dir + Math.max(0, g.y - e.clientY) * 0.23) /
              g.span,
          )
          render(g.ratio)
        }}
        onPointerUp={(e) => {
          const g = flip.current
          if (g)
            settle(
              g.ratio > 0.19 ||
                Math.hypot(g.x - e.clientX, g.y - e.clientY) < 9,
            )
        }}
        onPointerCancel={() => settle(false)}
        onClick={(e) => {
          if (e.detail === 0 && !flip.current) {
            flip.current = { dir, x: 0, y: 0, ratio: 0, span: 1, finish: fn }
            settle(true)
          }
        }}
      >
        <i />
      </button>
    )
  }
  return (
    <>
      <canvas
        className="paper-turn interactive"
        ref={ref}
        width="1250"
        height="900"
        aria-hidden
      />
      {left && handle(-1, left)}
      {right && handle(1, right)}
    </>
  )
}
