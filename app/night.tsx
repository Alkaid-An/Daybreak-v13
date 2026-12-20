'use client'
import {
  useState,
  useRef,
  type PointerEvent as PE,
  type CSSProperties,
} from 'react'
import { Atmosphere } from './atmosphere'
import { Turn } from './paper'

const zones = [
  [1, 3, 48, 42, 26, 26],
  [86.8, 3, 13.2, 44, 92.5, 23],
  [9, 63, 28.5, 30, 24, 77],
  [40, 68, 33, 24, 55, 79],
  [],
  [76, 68, 15, 21, 81, 80],
  [81.5, 40, 11, 27, 86, 48],
  [],
  [60, 32.5, 21, 23, 69, 44],
]
const pct = (v: number) => v + '%'
const bg = '/office.webp'
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n))
const deg = 180 / Math.PI
function lamp(x: number, y: number) {
  // Two rigid links from the base to the shade hinge, with a fixed elbow branch.
  const a = 175,
    b = 179,
    dx = x - 166,
    dy = y - 565
  const d = clamp(Math.hypot(dx, dy), 78, a + b - 0.05),
    theta = Math.atan2(dy, dx)
  const alpha = theta - Math.acos((a * a + d * d - b * b) / (2 * a * d))
  const ex = 166 + a * Math.cos(alpha),
    ey = 565 + a * Math.sin(alpha)
  const tx = 166 + d * Math.cos(theta),
    ty = 565 + d * Math.sin(theta)
  return {
    x: tx,
    y: ty,
    ex,
    ey,
    arm1: alpha * deg + 114.66,
    arm2: Math.atan2(ty - ey, tx - ex) * deg + 26.57,
  }
}
const start = lamp(253, 326)
type Drag = {
  kind: 'lamp' | 'glass'
  u: number
  v: number
  x: number
  y: number
  open: number
  dragged: boolean
}
function Picture({ id, path }: { id: string; path: string }) {
  return (
    <>
      <clipPath id={id}>
        <path d={path} />
      </clipPath>
      <image
        href={bg}
        width="1672"
        height="941"
        clipPath={'url(#' + id + ')'}
      />
    </>
  )
}
export function Night({
  labels,
  enter,
}: {
  labels: string[]
  enter: (n: number) => void
}) {
  const [lit, switchOn] = useState(true),
    [joint, setJoint] = useState(start),
    [gap, slide] = useState(0)
  const [over, hover] = useState(-1),
    [grab, take] = useState(''),
    [active, act] = useState('')
  const frame = useRef<HTMLDivElement>(null),
    drag = useRef<Drag | null>(null)
  const { x, y, ex, ey, arm1, arm2 } = joint
  const tilt = clamp((253 - x) * 0.125, -22, 19)
  const ang = tilt / deg
  const ox = x + 94 * Math.cos(ang) - 96 * Math.sin(ang),
    oy = y + 94 * Math.sin(ang) + 96 * Math.cos(ang)
  const height = Math.max(100, 681 - oy),
    spread = 130 + height * 0.7,
    hit = ox + height * Math.tan((18 - tilt) / deg)
  const light = clamp(36000 / (height * height), 0.2, 0.98)
  function down(e: PE<HTMLButtonElement>, kind: Drag['kind']) {
    if (e.button !== 0 || !e.isPrimary) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = {
      kind,
      u: e.clientX,
      v: e.clientY,
      x,
      y,
      open: gap,
      dragged: false,
    }
    take(kind)
  }
  function move(e: PE) {
    const d = drag.current
    if (!d || !e.isPrimary) return
    const r = frame.current!.getBoundingClientRect(),
      du = e.clientX - d.u,
      dv = e.clientY - d.v
    if (!d.dragged && Math.hypot(du, dv) < 4) return
    d.dragged = true
    if (d.kind === 'glass')
      slide(clamp(d.open - ((du / r.width) * 1672) / 210, 0, 1))
    else
      setJoint(
        lamp(
          clamp(d.x + (du / r.width) * 1672, 145, 494),
          clamp(d.y + (dv / r.height) * 941, 206, 448),
        ),
      )
  }
  function toggle(kind: Drag['kind']) {
    if (kind === 'lamp') switchOn((v) => !v)
    else slide((g) => (g > 0.45 ? 0 : 1))
  }
  function handle(kind: Drag['kind']) {
    return {
      onPointerDown: (e: PE<HTMLButtonElement>) => down(e, kind),
      onPointerMove: move,
      onPointerCancel: () => {
        drag.current = null
        take('')
      },
      onPointerUp: (e: PE) => {
        if (!e.isPrimary) return
        if (drag.current && !drag.current.dragged) toggle(kind)
        drag.current = null
        take('')
      },
      onClick: (e: { detail: number }) => {
        if (!e.detail) toggle(kind)
      },
      onPointerEnter: () => act(kind),
      onPointerLeave: () => act(''),
    }
  }
  const breeze = gap > 0.06
  return (
    <div
      ref={frame}
      className={
        'workroom shift ' +
        (lit ? 'lit' : 'unlit') +
        (breeze ? ' breezy' : '') +
        ' hot' +
        over +
        (grab ? ' held-' + grab : '')
      }
      style={{ '--breeze': gap, '--gap': pct(-gap * 36.3) } as CSSProperties}
    >
      <div className="setpiece">
        <div className="board-light" />
        {[
          [187, 26, 54, 83],
          [432, 330, 52, 49],
          [654, 233, 50, 46],
          [53, 350, 63, 52],
          [729, 351, 40, 50],
        ].map(([a, b, w, h], i) => (
          <i
            className="flutter"
            key={a}
            style={{
              left: pct(a / 16.72),
              top: pct(b / 9.41),
              width: pct(w / 16.72),
              height: pct(h / 9.41),
              backgroundSize: pct(167200 / w) + ' ' + pct(94100 / h),
              backgroundPosition:
                pct((a * 100) / (1672 - w)) + ' ' + pct((b * 100) / (941 - h)),
              animationDelay: -0.37 * i + 's',
            }}
          />
        ))}
        <div className="glassView">
          <div className="exposed" style={{ width: pct(gap * 36.3) }} />
          <div className="glazing">
            <i />
            <b />
          </div>
          <div className="window">
            <Atmosphere stage="office" />
          </div>
        </div>
        <div className="spine-in-room">
          <i />
        </div>
        <div className="chrysanthemum" />
        <div className="power">
          <i />
        </div>
        <div className="steam">
          {[0, 1, 2, 3, 4].map((i) => (
            <i
              key={i}
              style={{
                animationDelay: -i * 0.98 + 's',
                left: pct(i * 11 + 12),
              }}
            />
          ))}
        </div>
        <div className="desk-paper">
          {over === 3 && <Turn single kind="file" />}
        </div>
        <svg
          className="desk-rig"
          viewBox="0 0 1672 941"
          preserveAspectRatio="none"
        >
          <defs>
            <radialGradient id="pool">
              <stop stopColor="#ffcf88" stopOpacity=".88" />
              <stop offset=".53" stopColor="#ff9827" stopOpacity=".37" />
              <stop offset="1" stopColor="#ff9b47" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="column" x1="0" y1="0" x2="0" y2="100%">
              <stop stopColor="#ffb452" stopOpacity=".28" />
              <stop offset="1" stopColor="#d7903c" stopOpacity="0" />
            </linearGradient>
            <filter id="blur-lamp" x="-40%" width="180%" y="-40%" height="180%">
              <feGaussianBlur stdDeviation="17" />
            </filter>
          </defs>
          <g className="haze" style={{ mixBlendMode: 'screen' }}>
            <path
              d={`M${ox - 72},${oy} l141,-26 L${hit + spread},720 H${hit - spread} Z`}
              fill="url(#column)"
              filter="url(#blur-lamp)"
            />
            <ellipse
              cx={hit}
              cy="680"
              rx={spread}
              ry={spread * 0.49}
              fill="url(#pool)"
              opacity={light}
            />
            <ellipse
              cx={ox}
              cy={oy}
              rx="390"
              ry="340"
              fill="url(#pool)"
              opacity=".23"
            />
          </g>
          <g className="badge-lift">
            <Picture
              id="identity"
              path="M1281 736L1319 734 1316 722 1305 717 1295 691 Q1290 636 1371 646 L1494 671 Q1526 685 1515 735 L1479 730 1410 711 Q1338 680 1316 694 L1329 718 1345 731 1389 733 1444 817 1437 824 1328 825Z"
            />
          </g>
          <Picture
            id="foot"
            path="M94 631L96 608 148 589 149 559 182 551 202 586 Q289 590 276 638 Q231 662 130 649Z"
          />
          <g transform={`rotate(${arm1} 166 565)`}>
            <Picture
              id="lower"
              path="M144 577L81 423 77 399 105 396 131 462 164 523 187 553 184 575Z"
            />
          </g>
          <g
            transform={`translate(${ex - 93} ${ey - 406}) rotate(${arm2} 93 406)`}
          >
            <Picture
              id="upper"
              path="M74 397L232 310 256 307 278 323 265 353 109 428 84 423Z"
            />
          </g>
          <g
            transform={`translate(${x - 253} ${y - 326}) rotate(${tilt} 253 326)`}
          >
            <Picture
              id="shade"
              path="M235 318 Q258 251 292 290 L322 287 348 343 Q413 346 431 397 Q436 417 280 452 Q258 459 260 439 Q250 386 293 351 L251 355Z"
            />
            <ellipse
              className="bulb-off"
              cx="347"
              cy="423.5"
              rx="90"
              ry="14.6"
              transform="rotate(-18 347 423.5)"
              fill="#12161c"
            />
            <ellipse
              className="haze"
              cx="347"
              cy="423"
              rx="126"
              ry="95"
              fill="url(#pool)"
              opacity=".75"
            />
          </g>
        </svg>
      </div>
      <div className="nightfall" />
      <div className="flashlightning" />
      {zones.map(([l, t, w, h, cx, cy], i) =>
        w ? (
          <button
            key={i}
            className={'spot s' + i}
            style={
              {
                left: pct(l),
                top: pct(t),
                width: pct(w),
                height: pct(h),
                '--cx': pct((100 * (cx - l)) / w),
                '--cy': pct((100 * (cy - t)) / h),
              } as CSSProperties
            }
            onPointerEnter={() => hover(i)}
            onPointerLeave={() => hover(-1)}
            onFocus={() => hover(i)}
            onBlur={() => hover(-1)}
            onClick={() => {
              hover(-1)
              enter(i)
            }}
          >
            <span>
              {labels[i]}
              <i />
            </span>
          </button>
        ) : null,
      )}
      <button
        aria-label="台灯"
        aria-pressed={lit}
        className="adjust light-adjust"
        style={{ left: pct((ox - 91) / 16.72), top: pct((oy - 117) / 9.41) }}
        {...handle('lamp')}
        onKeyDown={(e) => {
          if (e.key.startsWith('Arrow')) {
            e.preventDefault()
            setJoint(
              lamp(
                clamp(
                  x + ({ ArrowRight: 18, ArrowLeft: -18 }[e.key] || 0),
                  145,
                  494,
                ),
                clamp(
                  y + ({ ArrowDown: 18, ArrowUp: -18 }[e.key] || 0),
                  206,
                  448,
                ),
              ),
            )
          }
        }}
      />
      <button
        aria-label="推拉窗"
        aria-pressed={breeze}
        className="adjust pane-adjust"
        {...handle('glass')}
        onKeyDown={(e) => {
          if (e.key.startsWith('Arrow')) {
            e.preventDefault()
            slide(clamp(gap + (e.key === 'ArrowLeft' ? 0.2 : -0.2), 0, 1))
          }
        }}
      />
      {(active || grab) && (
        <div className="touchHint">
          {(grab || active) === 'lamp'
            ? (lit ? '点击关灯' : '点击开灯') + '　·　拖动灯头调光'
            : '左右拖动窗扇　·　' +
              (breeze ? '已打开 ' + Math.round(gap * 100) + '%' : '已关闭')}
        </div>
      )}
    </div>
  )
}
