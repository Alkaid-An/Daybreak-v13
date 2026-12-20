'use client'
import { useVolume } from './volume-context'
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as PE,
  type CSSProperties,
} from 'react'
import { evidence, photo } from './volumes'
import { type Clue, type Record502 } from './case502'
import {
  matches,
  linkKey,
  type Card,
  type Wall,
  type Stroke,
  type Point,
} from './wall-data'

export const byCode = (code: string) => evidence.find((c) => c.code === code)!
export function Print({ code }: { code: string }) {
  const c = photo(code)
  const offset = (n: number) => Math.max(0, Math.min(100, (n - 16.667) * 1.5))
  return (
    <>
      <span
        className="crop"
        style={{
          backgroundImage: 'url(/' + c.image + '.webp)',
          backgroundPosition: offset(c.x) + '% ' + offset(c.y) + '%',
        }}
      />
      <span className="caption">
        {code}　{c.title}
      </span>
    </>
  )
}
type Props = {
  record: Record502
  save: (w: Wall) => void
  status: string
  photos: () => void
  read: (c: Clue) => void
  chosen: string
  clear: () => void
  timeline: () => void
  solve: () => void
  map: () => void
  notes: () => void
}
const bound = (n: number, m = 0) => Math.max(m, Math.min(100 - m, n))
type Gesture = { at: Point; moving?: Card; line?: Stroke }
const mix = (a: number, b: number, t: number) => a * (1 - t) + b * t
// Reanchor a drawn path to its pins when either photograph moves.
export function trail(s: Stroke, cards: Card[]) {
  const src = cards.find((c) => c.id === s.from),
    dest = cards.find((c) => c.id === s.to)
  const end = s.points.length - 1,
    l = s.points[0],
    r = s.points[end]
  return s.points
    .map((p, i) => {
      const t = i / end
      return [
        p.x + mix((src?.x ?? l.x) - l.x, (dest?.x ?? r.x) - r.x, t),
        p.y + mix((src?.y ?? l.y) - l.y, (dest?.y ?? r.y) - r.y, t),
      ].join(',')
    })
    .join(' ')
}
export function reason(s: Stroke) {
  return s.from && s.to ? matches[linkKey(s.from, s.to)] : ''
}
export function EvidenceWall({
  record,
  save,
  status,
  read,
  photos,
  chosen,
  clear,
  timeline,
  solve,
  map,
  notes,
}: Props) {
  const w = record.wall
  const surface = useRef<HTMLDivElement>(null),
    hand = useRef<Gesture | null>(null)
  const [pen, draw] = useState(false),
    [msg, tell] = useState(''),
    [focus, select] = useState(''),
    [draft, setDraft] = useState<Card | null>(null),
    [line, sketch] = useState<Stroke | null>(null)
  const [edit, type] = useState<string | null>(null),
    [editing, setEdit] = useState(''),
    [history, past] = useState<Wall[]>([])
  const [glow, light] = useState<string[]>([])
  const selected = w.cards.find((c) => c.id === focus)
  const cards = draft
    ? [...w.cards.filter((c) => c.id !== draft.id), draft]
    : w.cards
  const { caption, clues, id } = useVolume()
  const total = record.found.length === clues.length
  const linked = w.lines.filter((l) => reason(l)).length
  function commit(next: Wall) {
    past((h) => [...h.slice(-23), w])
    save(next)
    setDraft(null)
    sketch(null)
  }
  useEffect(() => {
    if (chosen) {
      const card = w.cards.find((c) => c.code === chosen)
      draw(false)
      select('')
      tell('')
      setDraft(card || { x: 50, y: 45, id: chosen, code: chosen })
      clear()
    }
  }, [chosen])
  function point(e: PE): Point {
    const b = surface.current!.getBoundingClientRect()
    return {
      x: bound(((e.clientX - b.left) * 100) / b.width),
      y: bound(((e.clientY - b.top) * 100) / b.height),
    }
  }
  function near(p: Point) {
    return [...cards]
      .reverse()
      .find((c) => Math.abs(c.x - p.x) < 7.6 && Math.abs(c.y - p.y) < 11.8)
  }
  function place(c: Card, p: Point): Card {
    return { ...c, x: bound(p.x, 8), y: bound(p.y, 13) }
  }
  function down(e: PE<HTMLDivElement>) {
    if (e.button !== 0 || !e.isPrimary || edit !== null) return
    const p = point(e),
      c = near(p)
    tell('')
    light([])
    select('')
    e.currentTarget.setPointerCapture(e.pointerId)
    if (pen) {
      const line: Stroke = {
        from: c?.id,
        points: [c ? { x: c.x, y: c.y } : p, p],
      }
      hand.current = { at: p, line }
      sketch(line)
      return
    }
    const moving = draft ? place(draft, p) : c
    if (moving) {
      hand.current = { at: p, moving }
      setDraft(moving)
    }
  }
  function move(e: PE) {
    if (!e.isPrimary) return
    const p = point(e),
      g = hand.current
    if (g?.line) {
      const a = g.line.points,
        last = a[a.length - 1]
      if (Math.hypot(last.x - p.x, last.y - p.y) < 0.28) return
      if (a.length > 118) g.line.points = a.filter((_, i) => i % 2 === 0)
      g.line.points.push(p)
      sketch({ ...g.line })
      return
    }
    if (g?.moving)
      setDraft(
        place(g.moving, {
          x: g.moving.x + p.x - g.at.x,
          y: g.moving.y + p.y - g.at.y,
        }),
      )
    else if (draft) setDraft(place(draft, p))
  }
  function up(e: PE) {
    const g = hand.current
    if (!g || !e.isPrimary) return
    hand.current = null
    const end = point(e),
      dest = near(end)
    if (g.line) {
      const s = g.line
      sketch(null)
      if (w.lines.length >= 96) {
        tell('画线已满，先擦去一条。')
        return
      }
      if (dest && dest.id !== s.from) {
        s.to = dest.id
        s.points.push({ x: dest.x, y: dest.y })
      } else s.points.push(end)
      if (
        s.points.length <= 3 &&
        !s.to &&
        Math.hypot(g.at.x - end.x, g.at.y - end.y) < 0.4
      ) {
        tell('按住笔，从一张照片画到另一张。')
        return
      }
      if (
        s.from &&
        s.to &&
        w.lines.some(
          (l) =>
            l.from && l.to && linkKey(l.from, l.to) === linkKey(s.from!, s.to!),
        )
      ) {
        tell(reason(s) || '这两项已经连过线了。')
        if (reason(s)) light([s.from, s.to])
        return
      }
      commit({ ...w, lines: [...w.lines, s] })
      if (reason(s)) {
        light([s.from!, s.to!])
        tell(reason(s))
      } else
        tell(
          s.from && s.to
            ? '连线已保留。现有材料还不足以证明两者直接相关。'
            : '已留下笔迹。',
        )
    } else if (g.moving) {
      const c = place(g.moving, {
        x: g.moving.x + end.x - g.at.x,
        y: g.moving.y + end.y - g.at.y,
      })
      const old = w.cards.find((i) => i.id === c.id)
      if (!old && w.cards.length >= 48) {
        tell('板面已满，先取下一张。')
        setDraft(null)
        return
      }
      if (!old || old.x !== c.x || old.y !== c.y)
        commit({ ...w, cards: [...w.cards.filter((k) => k.id !== c.id), c] })
      else setDraft(null)
      select(c.id)
    }
  }
  function cancel() {
    hand.current = null
    setDraft(null)
    sketch(null)
    select('')
    draw(false)
    tell('')
    light([])
    type(null)
  }
  function memo() {
    if (!edit?.trim()) return
    if (editing) {
      commit({
        ...w,
        cards: w.cards.map((c) =>
          c.id === editing ? { ...c, text: edit.trim() } : c,
        ),
      })
      select(editing)
    } else setDraft({ id: 'm-' + Date.now(), text: edit.trim(), x: 50, y: 45 })
    type(null)
    draw(false)
  }
  const tip = record.closed
    ? '本案已归档，线索板已清空。可在笔记本查阅原始照片和批注。'
    : draft
      ? (draft.code ? '照片' : '便签') + '在手中，拖到板上松开或点选位置。'
      : msg ||
        (pen
          ? '按住鼠标自由画线。连接两张照片，核对证据。'
          : selected
            ? '拖动可换位置，取下时一并移除相连的线。'
            : !record.found.length
              ? '先去现场搜证，或在右下角拿一张便签写下猜想。'
              : !w.cards.length
                ? '从右下角拿照片，打开现场相册，选一张贴到板上。'
                : '移动照片和便签，拿起红笔连接两张照片。')
  return (
    <div className="board-stage">
      <div className="board-scroll">
        <div
          ref={surface}
          aria-label={caption + '线索板'}
          className={'cork ' + (pen ? 'drawing' : draft ? 'placing' : '')}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={cancel}
          onDragStart={(e) => e.preventDefault()}
        >
          <svg
            className="yarn"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden
          >
            {[...w.lines, ...(line ? [line] : [])].map((s, i) => (
              <polyline
                key={i}
                points={trail(s, cards)}
                className={reason(s) ? 'match' : ''}
              />
            ))}
          </svg>
          {cards.map((c, i) => (
            <button
              key={c.id}
              aria-label={
                c.code ? '板上 ' + byCode(c.code).title : '便签 ' + c.text
              }
              className={
                'tacked ' +
                (c.code ? 'print' : 'memo') +
                (focus === c.id ? ' selected' : '') +
                (glow.includes(c.id) ? ' lit-up' : '') +
                (draft?.id === c.id ? ' held' : '')
              }
              style={
                {
                  left: c.x + '%',
                  top: c.y + '%',
                  '--lean':
                    ((c.id.charCodeAt(c.id.length - 1) % 7) - 3) * 1.7 + 'deg',
                } as CSSProperties
              }
              onClick={(e) => {
                if (!e.detail) {
                  if (draft) {
                    commit({ ...w, cards })
                    setDraft(null)
                  }
                  select(c.id)
                }
              }}
              onKeyDown={(e) => {
                if (e.key.startsWith('Arrow')) {
                  e.preventDefault()
                  const p = place(c, {
                    x:
                      c.x +
                      (e.key === 'ArrowLeft'
                        ? -2
                        : e.key === 'ArrowRight'
                          ? 2
                          : 0),
                    y:
                      c.y +
                      (e.key === 'ArrowUp'
                        ? -2
                        : e.key === 'ArrowDown'
                          ? 2
                          : 0),
                  })
                  if (draft) setDraft(p)
                  else
                    commit({
                      ...w,
                      cards: w.cards.map((k) => (k.id === p.id ? p : k)),
                    })
                }
              }}
            >
              {c.code ? (
                <>
                  <Print code={c.code} />
                  <i />
                </>
              ) : (
                <span>{c.text}</span>
              )}
            </button>
          ))}
        </div>
      </div>
      <div className="board-head">
        <div>
          <h2>{caption} · 线索板</h2>
          <small>
            {record.found.length} 张照片　{linked} 组印证　{status}
          </small>
        </div>
        <div>
          <button onClick={map}>调查地图</button>
          <button onClick={timeline}>时间线</button>
          {total && (
            <button className="red-btn" onClick={solve}>
              {record.closed ? '结案报告' : '指认嫌疑人'}
            </button>
          )}
        </div>
      </div>
      <div className="bench">
        <div className="instructions">
          <p role="status" className={glow.length ? 'success' : ''}>
            {tip}
          </p>
          {draft ? (
            <button onClick={cancel}>放回</button>
          ) : selected ? (
            <>
              {selected.code ? (
                <button onClick={() => read(byCode(selected.code!))}>
                  查看证物
                </button>
              ) : (
                <button
                  onClick={() => {
                    type(selected.text!)
                    setEdit(selected.id)
                  }}
                >
                  修改便签
                </button>
              )}
              <button
                onClick={() => {
                  commit({
                    cards: w.cards.filter((c) => c.id !== focus),
                    lines: w.lines.filter(
                      (l) => l.from !== focus && l.to !== focus,
                    ),
                  })
                  cancel()
                }}
              >
                取下
              </button>
              <button onClick={cancel}>完成</button>
            </>
          ) : (
            <>
              <button onClick={notes}>线索笔记</button>
              {!!history.length && (
                <button
                  onClick={() => {
                    cancel()
                    save(history[history.length - 1])
                    past(history.slice(0, -1))
                  }}
                >
                  撤销
                </button>
              )}
              {!!w.lines.length && (
                <button
                  onClick={() => {
                    cancel()
                    commit({ ...w, lines: w.lines.slice(0, -1) })
                  }}
                >
                  擦去末笔
                </button>
              )}
            </>
          )}
        </div>
        {!record.closed && (
          <div className="kit">
            <button
              aria-pressed={pen}
              onClick={() => {
                cancel()
                draw(!pen)
              }}
            >
              <img src="/pencil.webp" alt="" />
              {pen ? '放下笔' : '拿笔'}
            </button>
            <button
              onClick={() => {
                cancel()
                photos()
              }}
            >
              <span className="mini-photo">
                <img
                  src={
                    '/' +
                    (record.found.length
                      ? byCode(record.found.at(-1)!).image
                      : id === 619
                        ? '619/camp'
                        : 'ktv') +
                    '.webp'
                  }
                  alt=""
                />
              </span>
              拿照片
            </button>
            <button
              onClick={() => {
                cancel()
                type('')
                setEdit('')
              }}
            >
              <img src="/memo.webp" alt="" />
              写便签
            </button>
          </div>
        )}
      </div>
      {edit !== null && (
        <div className="memo-shade">
          <div className="write-memo">
            <h3>{editing ? '修改便签' : '留一张便签'}</h3>
            <textarea
              autoFocus
              aria-label="便签内容"
              maxLength={90}
              placeholder="把疑点写在这里…"
              value={edit}
              onChange={(e) => type(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.stopPropagation()
                  type(null)
                }
              }}
            />
            <div className="controls">
              <button onClick={() => type(null)}>取消</button>
              <button
                className="red-btn"
                disabled={!edit.trim()}
                onClick={memo}
              >
                {editing ? '保存修改' : '拿去张贴'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
