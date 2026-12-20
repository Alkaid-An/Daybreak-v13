'use client'
import { useVolume } from './volume-context'
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from 'react'
import { type Record502, type Clue } from './case502'
import { Pocket } from './paper'

const places = ['不夜宫 KTV', '建宁化工厂', '环城高速', '市局审讯室']
const points = [
  [24, 34, -6],
  [67, 26, 4],
  [76, 65, -3],
  [39, 69, 5],
]
export function StreetMap({
  record: r,
  jump,
  solve,
  note,
}: {
  record: Record502
  jump: (i: number) => void
  solve: () => void
  note: () => void
}) {
  const {
      available,
      clues,
      dispatch,
      minutes,
      visits,
      id: volume,
    } = useVolume(),
    second = volume === 619
  const gate = available(r),
    all = r.found.length === clues.length
  const [alert, tell] = useState('')
  const blocked = second
    ? visits.map((_, i) =>
        i ? '先查完' + visits[i - 1].place + '，再来这里。' : '',
      )
    : [
        '',
        '',
        '请先勘查完后厨与化工厂，调取门岗车辆照。',
        '先核查高速路的车辆与物证。',
        '请先回化工厂复勘，核实楚慈的下落。',
      ]
  const line = second
    ? all
      ? '五处记录已经到齐。对照三组失踪者和两次报时，准备结案复核。'
      : dispatch[gate]
    : gate === 1 && r.found.length
      ? '两个人在同一家厂实习，却出现在两份不同的记录里。查完后厨和厂区，我们再对时间。'
      : all
        ? '证物已经到齐。把通话、门禁和口供放在一起，找出能互相印证的部分。'
        : dispatch[gate === 1 && !r.found.length ? 0 : gate]
  return (
    <div className="map-view">
      <div className={second ? 'city-map mountain' : 'city-map'}>
        <h2>
          {volume} <small>案发地勘查图</small>
        </h2>
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <path
            d={
              second
                ? 'M19 43 L48 26 L79 32 L68 66 L33 69'
                    .split(' L')
                    .slice(0, gate + 1)
                    .join(' L')
                : 'M24 34 L67 26' +
                  (gate >= 2 ? ' L76 65' : '') +
                  (gate >= 4 ? ' L39 69 L24 34' : '')
            }
          />
        </svg>
        {(second
          ? [
              [19, 43, -5],
              [48, 26, 2],
              [79, 32, 6],
              [68, 66, -3],
              [33, 69, 4],
            ]
          : points
        ).map(([x, y, rot], id) => {
          const step = second ? id : [0, 1, 2, 4][id],
            active = !second && step === 1 && gate >= 3 ? 3 : step,
            locked = active > gate
          const done = minutes(r, active) === visits[active].items.length
          const title = second
            ? [
                '天纵山营地',
                '天纵山农家乐',
                '江阳县 · 河湾',
                '凤凰林与土坑',
                '步家',
              ][id]
            : places[id] + (active === 3 ? ' · 复勘' : '')
          return (
            <div
              className={'pin-position' + (locked ? ' locked' : '')}
              key={id}
              style={
                {
                  left: x + '%',
                  top: y + '%',
                  '--rot': rot + 'deg',
                } as CSSProperties
              }
            >
              <button
                className="snapshot"
                aria-label={title + (locked ? ' 待解锁' : '')}
                onClick={() => (locked ? tell(blocked[active]) : jump(active))}
              >
                <img src={'/' + visits[step].image + '.webp'} alt="" />
                <i />
                <strong>{title}</strong>
                <span>
                  {locked
                    ? '待核查'
                    : done
                      ? '已勘查'
                      : minutes(r, active) +
                        ' / ' +
                        visits[active].items.length +
                        ' 条'}
                </span>
              </button>
              {!second && active === 3 && (
                <button className="first" onClick={() => jump(1)}>
                  回看初勘
                </button>
              )}
            </div>
          )
        })}
      </div>
      <div className="dispatch">
        <div>
          <b>严峫</b>
          <p role="status">{alert || line}</p>
        </div>
        {alert ? (
          <button onClick={() => tell('')}>知道了</button>
        ) : (
          all && (
            <button className="red-btn" onClick={solve}>
              {r.closed ? '结案报告' : '得出结论'}
            </button>
          )
        )}
      </div>
      <Pocket onOpen={note} />
    </div>
  )
}
const prompts: Record<string, string> = {
  A01: '先查门锁，再去核对监控里有几个人进了后厨。',
  A02: '把付款和进门的时刻写下来，中间还够见谁一面？',
  A03: '记下登记姓名。等拿到当晚门禁，再看这个人有没有时间赶来。',
  A04: '先记下残片的检验结果。到讯问室再核对交接人怎么说。',
  A05: '从十一秒的通话往后推三分钟，去找后门录像的证人。',
  B01: '缺口出现在哪一次交班？找第二份手写账目核实。',
  B02: '先对盘点表，再想想他为什么会半夜找导师。',
  B03: '把刷卡时间与后厨录像放在一起，谁还缺一个在场证明？',
  B04: '别只抄车牌。后面找车时，留意能认出它的修补痕迹。',
  C01: '对照门岗照，再找一件能确认车辆身份的东西。',
  C02: '登记车主不一定在开车。把车牌和车辆编号分两栏记。',
  C03: '记住手套的标记，回厂后去翻工具领用簿。',
  C04: '把路上的每个时间点倒排，看看和装卸口的出车记录合不合。',
  D01: '记下求助时间。再把保安实际到场时间放在它前后比较。',
  D02: '找最后经手钥匙的人，再看装卸口记录里谁在开车。',
  D03: '把口供时间和校准后的时间相减。求助电话响起时谁已经到了？',
  D04: '核对通行票与出厂时间，再判断楚慈是主动离开还是被带走。',
  E01: '把目击者改过的字和画面放在一起。看见交接不等于知道成分。',
  E02: '听清楚谁在后门交了东西。能不能接上最后一通电话和残片？',
  E03: '分清当事人的原话和旁人的推测。动机之外还要找交接证据。',
  E04: '把已知交付人和未知货源分开。哪一项现在还不能写进结论？',
  F01: '先核血迹来源。照片到达时，申晓奇还能不能接电话？',
  F02: '把视频和快递按时间排好。勒索开始时，失踪真的发生了吗？',
  F03: '先数一遍同学们提到的人名，到住处再数一次行李。',
  F04: '景区还没宣传，谁会知道路线？留意申晓奇的首次搜索日期。',
  F05: '分别给两次来电时间加上剩余时长，在时间线上圈出同一分钟。',
  G01: '对照谭爽前后两次回答，谁被她从出游名单里删掉了？',
  G02: '长发只能说明有人来过。再去另一间房找独立证据。',
  G03: '行李、发丝、同学证词分别指向几人？谁没在名单上？',
  G04: '记下五月九日。等见到旧照片，再查是谁先知道那条路线。',
  G05: '对照两案的血迹来源和倒计时，去找上一案活着的目击者。',
  H01: '把李雨欣记得的植物和地形写下来，回山时用来缩小范围。',
  H02: '先判断车从何处撞来，再看看有没有撞击解释不了的痕迹。',
  H03: '比对范正元旧案的弹痕。同源能不能证明是同一个人开枪？',
  H04: '把车上人员和联络时间列出来，分开核查枪击与绑架。',
  I01: '比较两个瓶子的时间和使用痕迹。有人比这批学生更早来过。',
  I02: '沿衣料所在的断枝向坡下看，和搜救记录里的落点比一比。',
  I03: '把身份鉴定和李雨欣的证言对照。为什么旧案终点成了新现场？',
  I04: '按年份列三组人，留出一列填后面名册上的姓氏。',
  I05: '对照李雨欣描述的电话。哪一步这一次没有发生？',
  J01: '监护关系能解释谁接触过步薇。再找他和前两案的共同点。',
  J02: '把名册上的姓氏与三组失踪者逐一配对。谁在负责物色人选？',
  J03: '字迹只能给出方向。另找能证明出发前就已知情的材料。',
  J04: '照片背面和五月九日的搜索记录，哪一份更早？谁先选定路线？',
  J05: '区分已确认的地点与未核实的货源。不要用代号补齐证据。',
  J06: '把想取代江停的人、提前选路线的人和负责联络的人分别写下。',
}
export function Field({
  record: r,
  open,
  note,
  back,
  solve,
  reading,
}: {
  reading: boolean
  record: Record502
  open: (c: Clue) => void
  note: () => void
  back: () => void
  solve: () => void
}) {
  const { visits, clues, available, dispatch, id: volume } = useVolume()
  const step = r.step,
    v = visits[step],
    items = clues.filter((c) => c.step === step),
    pending = items.filter((c) => !r.found.includes(c.code)),
    done = !pending.length
  const [glass, tool] = useState(true),
    [hint, hints] = useState(''),
    [target, aim] = useState<Clue | null>(null)
  const stage = useRef<HTMLDivElement>(null),
    touch = useRef({ x: 0, y: 0 })
  const [locked, lock] = useState<Clue | null>(null)
  const zooming = useRef(false)
  const opened = useRef(false)
  const image = useRef<HTMLDivElement>(null)
  function examine(c: Clue) {
    if (zooming.current) return
    zooming.current = true
    opened.current = false
    hints('')
    leave()
    lock(c)
  }
  useEffect(() => {
    if (!locked) return
    const layer = image.current!
    // Clamp the camera to the scene so even an edge clue fills the viewport.
    const scale = 2.65
    const offset = (v: number) =>
      Math.min(0, Math.max(100 - scale * 100, 50 - v * scale))
    const dx = offset(locked.x),
      dy = offset(locked.y)
    const transform = 'translate(' + dx + '%,' + dy + '%) scale(' + scale + ')'
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const animation = layer.animate(
      [
        { transform: 'none', opacity: 0.55 },
        { transform, opacity: 1 },
      ],
      {
        duration: reduced ? 0 : 735,
        easing: 'cubic-bezier(.23,.69,.21,1)',
        fill: 'both',
      },
    )
    let alive = true
    animation.finished.then(
      () => {
        if (alive) {
          opened.current = true
          open(locked)
        }
      },
      () => {},
    )
    return () => {
      alive = false
      animation.cancel()
    }
  }, [locked])
  useEffect(() => {
    if (!reading && opened.current) {
      zooming.current = false
      opened.current = false
      lock(null)
    }
  }, [reading])
  function move(x: number, y: number) {
    if (zooming.current) return null
    const el = stage.current!
    const box = el.getBoundingClientRect(),
      w = box.width,
      h = box.height
    x -= box.left
    y -= box.top
    const rad = Math.min(112, Math.max(48, w * 0.077)),
      zoom = glass ? 1.65 : 1
    el.style.setProperty('--x', x + 'px')
    el.style.setProperty('--y', y + 'px')
    el.style.setProperty('--w', w * zoom + 'px')
    el.style.setProperty('--h', h * zoom + 'px')
    el.style.setProperty('--rad', rad + 'px')
    el.style.setProperty('--px', rad - x * zoom + 'px')
    el.style.setProperty('--py', rad - y * zoom + 'px')
    el.classList.add('lit')
    let best = glass ? rad * 0.93 : rad * 1.23,
      nearest: Clue | null = null
    for (const c of items) {
      const dx = ((c.x * w) / 100 - x) * zoom,
        dy = ((c.y * h) / 100 - y) * zoom,
        dist = Math.hypot(dx, dy)
      if (dist < best) {
        best = dist
        nearest = c
        el.style.setProperty('--dx', dx + 'px')
        el.style.setProperty('--dy', dy + 'px')
      }
    }
    aim(nearest)
    return nearest
  }
  function leave() {
    stage.current?.classList.remove('lit')
    aim(null)
  }
  function focus(e: PointerEvent) {
    return move(e.clientX, e.clientY)
  }
  function suggest() {
    const c = pending[0]
    if (c)
      hints(
        '看看画面' +
          (c.y < 48 ? '上' : '下') +
          '半部，' +
          (c.x < 34 ? '偏左' : c.x < 65 ? '靠近中间' : '偏右') +
          '。' +
          prompts[c.code],
      )
  }
  const message = r.closed
    ? '本案已归档。你可以重新查验这些物证，或回到地图复查别处。'
    : done
      ? volume === 619
        ? v.handover
        : step <= 1 && available(r) === 1
          ? '这里查完了。另一处还有记录没核实，回地图看看。'
          : step === 0
            ? dispatch[2]
            : v.handover
      : hint || v.brief
  return (
    <div className={'site-field' + (locked ? ' examining' : '')}>
      <div className="scene-title">
        <small>{v.date}</small>
        <h2>{v.place}</h2>
      </div>
      <div
        className={'search-ground ' + (glass ? 'glass' : 'torch')}
        ref={stage}
        style={{ '--scene': 'url(/' + v.image + '.webp)' } as CSSProperties}
        onPointerMove={focus}
        onPointerDown={(e) => {
          if (zooming.current) return
          touch.current = { x: e.clientX, y: e.clientY }
          focus(e)
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === 'mouse') leave()
        }}
        onPointerCancel={leave}
        onPointerUp={(e) => {
          const c = focus(e)
          if (
            c &&
            Math.hypot(
              touch.current.x - e.clientX,
              touch.current.y - e.clientY,
            ) < 14
          ) {
            examine(c)
          }
        }}
      >
        {locked && (
          <div ref={image} className="clue-zoom">
            <i style={{ left: locked.x + '%', top: locked.y + '%' }} />
          </div>
        )}
        <div className="beam" />
        <div className="optics">
          <div />
          <i />
        </div>
        {target && (
          <span
            className={
              'glint' + (r.found.includes(target.code) ? ' known' : '')
            }
          >
            {r.found.includes(target.code) ? '✓' : ''}
          </span>
        )}
        {items.map((c) => (
          <button
            className="keyboard-evidence"
            key={c.code}
            aria-label={c.code + ' ' + c.title}
            style={{ left: c.x + '%', top: c.y + '%' }}
            onFocus={() => {
              const b = stage.current!.getBoundingClientRect()
              move(
                b.left + (b.width * c.x) / 100,
                b.top + (b.height * c.y) / 100,
              )
            }}
            onBlur={leave}
            onClick={(e) => {
              if (!e.detail) {
                examine(c)
              }
            }}
          >
            查验
          </button>
        ))}
      </div>
      <div className="tools">
        <button
          aria-pressed={glass}
          onClick={() => {
            leave()
            tool(true)
          }}
        >
          放大镜
        </button>
        <button
          aria-pressed={!glass}
          onClick={() => {
            leave()
            tool(false)
          }}
        >
          手电筒
        </button>
        {!done && (
          <button onClick={() => (hint ? hints('') : suggest())}>
            {hint ? '收起提示' : '请严峫提示'}
          </button>
        )}
      </div>
      <div className="scene-talk">
        <b>严峫</b>
        <p aria-live="polite">{message}</p>
        {done ? (
          <button onClick={r.found.length === clues.length ? solve : back}>
            {r.found.length === clues.length
              ? r.closed
                ? '结案报告'
                : '得出结论'
              : '返回地图'}
          </button>
        ) : (
          <span>移动或拖动搜寻，轻点反光处查验</span>
        )}
      </div>
      <Pocket onOpen={note} />
    </div>
  )
}
