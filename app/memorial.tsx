'use client'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { BookOpen, Feather, ChevronLeft, X, RotateCw } from 'lucide-react'
import { call, type Session } from './network'

const verses = [
  '戒毒和缉毒一样，都是至死方休的战争。',
  '致敬无名英雄。',
  '此心光明，此地埋名。',
]
type Entry = {
  id: number
  body: string
  sent: number
  name: string
  mine: number
  edited: number
}
type Page = { list: Entry[]; more: boolean }
function Blossom() {
  return (
    <svg viewBox="-52 -52 104 104" aria-hidden="true">
      <defs>
        <linearGradient id="silk" x2="0" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".7" stopColor="#efede2" />
          <stop offset="1" stopColor="#a29e7a" />
        </linearGradient>
        <radialGradient id="pollen">
          <stop stopColor="#ffeab2" />
          <stop offset="1" stopColor="#a08242" />
        </radialGradient>
      </defs>
      {[1, 0.81, 0.61, 0.44].map((k, j) => (
        <g key={k} transform={'scale(' + k + ') rotate(' + j * 9 + ')'}>
          {Array.from({ length: 21 }, (_, i) => (
            <path
              key={i}
              transform={
                'rotate(' +
                (360 / 21) * i +
                ') scale(1 ' +
                (0.96 + 0.055 * Math.cos(i * 71)) +
                ')'
              }
              d="M0 -5 Q-10 -31 -5 -44 Q1 -54 5 -42 Q8 -30 0 -5"
              fill="url(#silk)"
              stroke="#bab09c"
              strokeWidth=".56"
            />
          ))}
        </g>
      ))}
      <circle r="8" fill="url(#pollen)" />
      {Array.from({ length: 18 }, (_, i) => (
        <circle
          key={i}
          cx={Math.sin(i * 2.4) * Math.sqrt(i) * 1.7}
          cy={Math.cos(i * 2.4) * Math.sqrt(i) * 1.7}
          r="1.35"
          fill="#dabb68"
        />
      ))}
    </svg>
  )
}
function Petals({ gift }: { gift: boolean }) {
  return (
    <div
      className={'petal-field ' + (gift ? 'offering' : 'arrival')}
      aria-hidden
    >
      {Array.from({ length: 52 }, (_, i) => {
        const a = i * 2.4,
          r = 0.5 + (i % 13) / 24
        return (
          <i
            key={i}
            style={
              {
                '--dx': Math.sin(a) * r * 75 + 'vw',
                '--dy': (gift ? -46 : 8) + Math.cos(a) * r * 62 + 'vh',
                '--twist': 180 + ((i * 137) % 750) + 'deg',
                '--drift': Math.cos(i) * 12 + 'vw',
                animationDelay: (i % 17) * 0.034 + 's',
                animationDuration: 2.5 + (i % 11) * 0.19 + 's',
                width: 9 + (i % 8) + 'px',
              } as CSSProperties
            }
          />
        )
      })}
    </div>
  )
}
export function Memorial({
  session,
  flower,
  offer,
  close,
  status,
}: {
  session: Session | null
  flower: boolean
  offer: () => void
  close: () => void
  status: string
}) {
  const [bloom, scatter] = useState(0),
    [lifted, light] = useState(flower),
    [verse, write] = useState('')
  const [mode, view] = useState<'garden' | 'read' | 'write'>('garden')
  const [mine, filter] = useState(false),
    [stack, paginate] = useState<number[]>([]),
    [refresh, reload] = useState(0)
  const [data, set] = useState<Page>(),
    [reading, load] = useState(false),
    [busy, wait] = useState(false),
    [error, warn] = useState('')
  const [draft, type] = useState(''),
    [selected, edit] = useState(0),
    [confirm, ask] = useState(0)
  const drawer = useRef<HTMLDivElement>(null),
    back = useRef<HTMLButtonElement>(null)
  const before = stack.at(-1)
  useEffect(() => {
    if (!verse) return
    const t = setTimeout(() => write(''), 3900 + verse.length * 98)
    return () => clearTimeout(t)
  }, [verse])
  useEffect(() => {
    if (mode === 'garden') return
    drawer.current?.focus()
    if (drawer.current) drawer.current.scrollTop = 0
    if (mode !== 'read' || !session) return
    let active = true
    load(true)
    warn('')
    set(undefined)
    call<Page>('tributes', { before, mine }, session.token)
      .then((result) => {
        if (active) set(result)
      })
      .catch((e) => {
        if (active) warn(e.message)
      })
      .finally(() => {
        if (active) load(false)
      })
    return () => {
      active = false
    }
  }, [mode, session, before, mine, refresh])
  function change(next: typeof mode) {
    if (busy) return
    warn('')
    ask(0)
    view(next)
    if (next === 'garden') back.current?.focus()
  }
  function compose(entry?: Entry) {
    edit(entry?.id || 0)
    type(entry?.body || '')
    change('write')
  }
  function read(own = false) {
    paginate([])
    filter(own)
    change('read')
    reload((n) => n + 1)
  }
  async function submit(remove = 0) {
    if (busy || (!remove && !draft.trim())) return
    wait(true)
    warn('')
    try {
      if (session)
        await call(
          remove ? 'removeTribute' : selected ? 'editTribute' : 'leaveTribute',
          { thread: remove || selected, body: draft.trim() },
          session.token,
        )
      if (remove) {
        ask(0)
        paginate([])
        reload((n) => n + 1)
      } else {
        view('garden')
        write(draft.trim())
        type('')
        edit(0)
        back.current?.focus()
      }
    } catch (e) {
      warn((e as Error).message)
    } finally {
      wait(false)
    }
  }
  function give() {
    scatter((n) => n + 1)
    light(true)
    if (!flower) offer()
  }
  return (
    <div
      className={
        'garden' + (lifted ? ' sunlight-in' : '') + (verse ? ' inscribed' : '')
      }
    >
      <div
        className="cenotaph"
        role="img"
        aria-label="山间烈士陵园里，一座座无字碑静立在白菊之间"
      />
      <div className="cloud-bank" aria-hidden>
        <i />
        <i />
      </div>
      <div className="garden-shade" />
      <Petals key={bloom} gift={!!bloom} />
      <div className="garden-frame" inert={mode !== 'garden'}>
        <div className="garden-head">
          <button ref={back} onClick={close}>
            <ChevronLeft size={18} />
            返回办公室
          </button>
          <span>英烈纪念　 /　 烈士陵园</span>
        </div>
        <div className="dedication">
          <small>无字碑　·　衣冠冢</small>
          <h1>此地埋名</h1>
          <p>
            每一座无字碑，都代表一位缉毒英雄。
            <br />
            谨以白菊，致敬每一个无名的你。
          </p>
        </div>
        <div className="garden-actions">
          <button onClick={() => compose()}>
            <Feather size={20} />
            留下寄语
          </button>
          <button
            className="offer"
            aria-label={flower ? '再次献花' : '献花'}
            onClick={give}
          >
            <span key={bloom} className={bloom ? 'rebloom' : ''}>
              <Blossom />
            </span>
            {flower ? '再献一束' : '敬献白菊'}
          </button>
          <button onClick={() => read()}>
            <BookOpen size={20} />
            寄语簿
          </button>
        </div>
        <div className="garden-status" role="status">
          {status === '同步失败'
            ? '献花尚未同步，返回办公室可重试'
            : bloom
              ? '白菊已献，愿英魂长安。'
              : flower
                ? '你曾在此献花。'
                : ''}
        </div>
      </div>
      {verse && (
        <div
          className="glow-words"
          role="status"
          style={
            { '--fade': verse.length * 0.098 + 2.1 + 's' } as CSSProperties
          }
        >
          <div aria-label={verse}>
            {Array.from(verse).map((letter, i) => (
              <span
                aria-hidden
                key={i}
                style={{ animationDelay: i * 0.098 + 's' }}
              >
                {letter}
              </span>
            ))}
          </div>
          {!session && <small>试玩预览 · 未公开</small>}
        </div>
      )}
      {mode !== 'garden' && (
        <div
          className="garden-veil"
          onClick={(e) => {
            if (e.currentTarget === e.target) change('garden')
          }}
        >
          <div
            className="garden-book"
            role="region"
            aria-label="英烈寄语"
            ref={drawer}
            tabIndex={-1}
          >
            <div className="book-heading">
              <h2>
                {mode === 'write'
                  ? selected
                    ? '修改寄语'
                    : '留下寄语'
                  : '寄语簿'}
              </h2>
              <button
                disabled={busy}
                aria-label="回到陵园"
                onClick={() => change('garden')}
              >
                <X />
              </button>
            </div>
            {mode === 'write' ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  submit()
                }}
              >
                <p>选一句寄语，或写下你想说的话。</p>
                {verses.map((v) => (
                  <button
                    type="button"
                    className="verse-option"
                    disabled={busy}
                    key={v}
                    aria-pressed={v === draft}
                    onClick={() => type(v)}
                  >
                    {v}
                  </button>
                ))}
                <textarea
                  value={draft}
                  aria-label="寄语内容"
                  disabled={busy}
                  onChange={(e) =>
                    type(e.target.value.replace(/[\r\n]+/g, ' '))
                  }
                  placeholder="写给无名英雄…"
                  maxLength={48}
                />
                <small>
                  {draft.length} / 48　
                  {session
                    ? '署警员代号，所有登录学员可见。请勿填写个人隐私。'
                    : '试玩仅预览书写效果，登录后才能公开寄语。'}
                </small>
                <div className="book-buttons">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => (selected ? read(true) : change('garden'))}
                  >
                    取消
                  </button>
                  <button
                    disabled={busy || !draft.trim()}
                    className="ink-submit"
                  >
                    {busy
                      ? '正在送达…'
                      : !session
                        ? '预览寄语'
                        : selected
                          ? '保存修改'
                          : '寄出寄语'}
                  </button>
                </div>
              </form>
            ) : (
              <>
                {session ? (
                  <>
                    <div className="tribute-tabs">
                      <button
                        disabled={busy}
                        aria-pressed={!mine}
                        onClick={() => read()}
                      >
                        全部寄语
                      </button>
                      <button
                        disabled={busy}
                        aria-pressed={mine}
                        onClick={() => read(true)}
                      >
                        我的寄语
                      </button>
                      <button
                        disabled={busy || reading}
                        onClick={() => read(mine)}
                        aria-label="刷新寄语"
                      >
                        <RotateCw size={16} />
                      </button>
                    </div>
                    {reading && <p role="status">正在翻阅…</p>}
                    {data && !data.list.length && (
                      <p>{mine ? '你还没有留下寄语。' : '这里还没有寄语。'}</p>
                    )}
                    {data?.list.map((e) => (
                      <div className="tribute-line" key={e.id}>
                        <p>{e.body}</p>
                        <small>
                          {e.name}　
                          {new Date(e.sent).toLocaleDateString('zh-CN')}
                          {e.edited ? ' · 已编辑' : ''}
                        </small>
                        {!!e.mine && (
                          <div>
                            {confirm === e.id ? (
                              <>
                                <span>撤下这条寄语？</span>
                                <button disabled={busy} onClick={() => ask(0)}>
                                  取消
                                </button>
                                <button
                                  disabled={busy}
                                  onClick={() => submit(e.id)}
                                >
                                  确认删除
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  disabled={busy}
                                  onClick={() => compose(e)}
                                >
                                  编辑
                                </button>
                                <button
                                  disabled={busy}
                                  onClick={() => ask(e.id)}
                                >
                                  删除
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                    <div className="book-buttons">
                      {!!stack.length && (
                        <button
                          disabled={busy}
                          onClick={() => paginate(stack.slice(0, -1))}
                        >
                          上一页
                        </button>
                      )}
                      {data?.more && (
                        <button
                          disabled={busy}
                          onClick={() =>
                            paginate([...stack, data.list.at(-1)!.id])
                          }
                        >
                          下一页
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <p>
                    登录后，可以阅读其他学员的寄语。试玩时可以预览自己的寄语。
                  </p>
                )}
                <button
                  className="ink-submit"
                  disabled={busy}
                  onClick={() => compose()}
                >
                  留下寄语
                </button>
              </>
            )}
            {error && <p role="alert">{error}</p>}
          </div>
        </div>
      )}
    </div>
  )
}
