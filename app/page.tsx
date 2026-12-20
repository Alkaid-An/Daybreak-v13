'use client'
import { useState, useEffect, useRef } from 'react'
import {
  Sunrise,
  BookOpen,
  FolderOpen,
  NotebookPen,
  IdCard,
  Flower2,
  Crosshair,
  ScanFace,
  HelpCircle,
  X,
  CloudLightning,
  RotateCcw,
  LogOut,
  Monitor,
  Maximize,
  Minimize,
  ChevronDown,
  MapPin,
  Check,
  ShieldCheck,
} from 'lucide-react'
import { call, type Session } from './network'
import { Film, Login, Insignia } from './entry'
import { Memorial } from './memorial'
import { PersonnelFile } from './personnel'
import { Dispatch } from './dispatch'
import { Night } from './night'
import { Prologue } from './prologue'
import { useCallback, useLayoutEffect } from 'react'
import { SectionLoad } from './section-load'
import { Soundtrack, MusicSwitch, Receiver } from './radio'
import { type Stage } from './atmosphere'
import { Reader } from './attachments'
import { Investigation, type Screen } from './investigation'
import { init, normalize, type Data } from './record'
import { volumes } from './volumes'
import { getCase } from './record'
import { cases, learn, quiz } from './content'
const links = [
  ['线索板', ScanFace, 27, 26],
  ['禁毒知识', BookOpen, 92, 23],
  ['案件档案', FolderOpen, 24, 76],
  ['线索笔记', NotebookPen, 55, 78],
  ['实战训练', Crosshair, 0, 0],
  ['个人档案', IdCard, 81, 81],
  ['英烈纪念', Flower2, 86, 47],
  ['使用指南', HelpCircle, 0, 0],
  ['前线情报', Monitor, 69, 44],
] as const
export default function Page() {
  return (
    <Soundtrack>
      <Game />
    </Soundtrack>
  )
}
function Game() {
  const [d, set] = useState(init),
    [panel, show] = useState(-1),
    [ci, index] = useState(0),
    [feedback, reply] = useState(false),
    [q, answer] = useState<number[]>([]),
    [edit, select] = useState(-1),
    [draft, write] = useState(''),
    [status, sync] = useState('载入中'),
    [time, tick] = useState(''),
    [full, expand] = useState(false),
    [back, from] = useState(false),
    [search, find] = useState('')
  const [stage, change] = useState<Stage>('login'),
    [tip, tell] = useState('')
  const room = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (stage === 'office' && room.current)
      room.current.scrollLeft =
        (room.current.scrollWidth - room.current.clientWidth) * 0.25
  }, [stage])
  useEffect(() => {
    if (tip) {
      const id = setTimeout(() => tell(''), 3000)
      return () => clearTimeout(id)
    }
  }, [tip])
  useEffect(() => {
    const alert = (e: BeforeUnloadEvent) => {
      if (dirty.current) {
        e.preventDefault()
        e.returnValue = true
      }
    }
    window.addEventListener('beforeunload', alert)
    return () => window.removeEventListener('beforeunload', alert)
  }, [])
  const [session, identify] = useState<Session | null>(null),
    [arriving, transfer] = useState(false),
    [leaving, depart] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null),
    queue = useRef(Promise.resolve()),
    rev = useRef(0),
    serial = useRef(0),
    dirty = useRef(false)
  function enter(user: Session) {
    identify(user)
    rev.current = user.rev
    set(user.data)
    sync('已同步')
    dirty.current = false
    index(
      user.data.paths[0].length === 3 && user.data.paths[1].length < 3 ? 1 : 0,
    )
    change('film')
  }
  const arrive = useCallback(() => {
    transfer(false)
    change('office')
  }, [])
  function save(part: Partial<Data>) {
    if (!session) {
      if (guest) set((old) => normalize({ ...old, ...part }))
      return
    }
    const next = normalize({ ...d, ...part }),
      seq = ++serial.current
    set(next)
    sync('保存中')
    dirty.current = true
    queue.current = queue.current.then(async () => {
      try {
        const saved = await call<{ rev: number }>(
          'save',
          { data: next, rev: rev.current },
          session.token,
        )
        rev.current = saved.rev
        if (seq === serial.current) {
          sync('已同步')
          dirty.current = false
        }
      } catch (e) {
        if (seq === serial.current) {
          sync('同步失败')
          tell((e as Error).message)
        }
      }
    })
  }
  async function logout() {
    if (guest) {
      try {
        sessionStorage.removeItem('db-limit-13-trial')
      } catch {}
      set(init)
      sync('载入中')
      change('login')
      practice(false)
      return
    }
    if (leaving || !session) return
    depart(true)
    await queue.current
    if (
      dirty.current &&
      !confirm('有改动尚未同步，退出将丢失这些改动。确认退出？')
    ) {
      depart(false)
      return
    }
    try {
      await call('logout', {}, session.token)
    } catch {
      tell('本地已退出，服务器会话将在到期后失效')
    }
    set(init)
    identify(null)
    depart(false)
    sync('载入中')
    change('login')
  }
  useEffect(() => {
    const update = () => {
      tick(
        new Date().toLocaleTimeString('zh-CN', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }),
      )
      expand(!!document.fullscreenElement)
    }
    update()
    const id = setInterval(update, 10000)
    document.addEventListener('fullscreenchange', update)
    return () => {
      clearInterval(id)
      document.removeEventListener('fullscreenchange', update)
    }
  }, [])
  useLayoutEffect(() => {
    const el = dialog.current
    if (!el) return
    if (panel >= 0) {
      if (!el.open) el.showModal()
      el.scrollTop = 0
    } else el.close()
  }, [panel, feedback, ci, q.length])
  const c = cases[ci],
    path = d.paths[ci],
    n = path.length,
    step = c.steps[feedback ? n - 1 : n],
    done = d.paths.filter((p) => p.length === 3).length,
    total = d.paths.flat().length
  function open(i: number) {
    from(i === 3 && panel === 0)
    show(i)
    reply(false)
    select(-1)
    write('')
    find('')
    if (i === 4) answer([])
  }
  function start(i: number) {
    index(i)
    open(0)
  }
  function choose(a: number) {
    save({ paths: d.paths.map((p, i) => (i === ci ? [...p, a] : p)) })
    reply(true)
  }
  function score(arr: number[]) {
    return arr.filter((a, i) => quiz[i][4] === a).length
  }
  function record(a: number) {
    const arr = [...q, a]
    answer(arr)
    if (arr.length === 3) save({ best: Math.max(d.best, score(arr)) })
  }

  const movie = useRef<HTMLVideoElement>(null)
  const [opening, boot] = useState(true),
    end = useCallback(() => boot(false), [])
  const [guest, practice] = useState(false)
  function preview() {
    practice(true)
    set({ ...init, name: '小林' })
    sync('试玩 · 不存档')
    change('office')
    show(-1)
    anchor(2)
    screen('archive')
  }
  const [view, screen] = useState<Screen | null>(null),
    [origin, anchor] = useState(-1)

  const moving = useRef<Animation | null>(null)
  useEffect(() => {
    const focus = view ? origin : panel,
      area = room.current,
      el = area?.querySelector<HTMLElement>('.workroom')
    if (!el || !area || matchMedia('(prefers-reduced-motion: reduce)').matches)
      return
    if (focus < 0 || !links[focus]?.[2]) {
      const prev = moving.current
      if (prev) {
        // Keep desk objects from catching a click while the camera is pulling back.
        el.inert = true
        prev.playbackRate = -1.7
        prev.play()
        moving.current = null
        const unlock = () => {
          el.inert = false
        }
        prev.finished.then(unlock, unlock)
      }
      return
    }
    const x = [25.2, 93, 23.5, 56, 0, 81, 86, 0, 69][focus],
      y = [22.5, 24, 77, 80, 0, 82, 47, 0, 44][focus]
    const z = [2.03, 2.7, 2.72, 2.67, 1, 3, 2.6, 1, 2.35][focus]
    const dx =
      area.clientWidth / 2 + area.scrollLeft - (el.clientWidth * x) / 100
    const dy = area.clientHeight / 2 - (el.clientHeight * y) / 100
    el.style.transformOrigin = x + '% ' + y + '%'
    moving.current = el.animate(
      [
        { transform: 'none' },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + z + ')' },
      ],
      {
        duration: view ? 1110 : 710,
        easing: 'cubic-bezier(.43,0,.18,1)',
        fill: 'both',
      },
    )
  }, [origin, panel, view])

  function object(i: number) {
    const map: Partial<Record<number, Screen>> = {
      0: 'wall',
      1: 'library',
      2: 'archive',
      3: 'notes',
    }
    if (map[i]) {
      show(-1)
      anchor(i)
      screen(map[i]!)
    } else open(i)
  }
  const r = getCase(d),
    { clues, title } = volumes[d.active]
  return (
    <main className={stage}>
      {opening && <Prologue end={end} movie={movie} />}
      {!opening && (!view || stage !== 'office') && (
        <header>
          {stage !== 'film' && (
            <div className="brand">
              <Insignia />
              <div>
                {stage === 'office'
                  ? guest
                    ? '临时办公室 · 不存档'
                    : '破晓 · 夜班办公室'
                  : '禁毒教育模拟系统'}
                <small>
                  {stage === 'office'
                    ? 'DAYBREAK  /  OPERATIONS'
                    : 'ANTI-DRUG EDUCATION SYSTEM'}
                </small>
              </div>
            </div>
          )}
          <div className="space" />
          {stage === 'office' && (
            <>
              <time>
                <CloudLightning size={18} />
                {time}
              </time>
              <button
                title="重播序章"
                aria-label="重播序章"
                onClick={() => change('film')}
              >
                <RotateCcw />
              </button>
              <button
                title="使用指南"
                aria-label="使用指南"
                onClick={() => open(7)}
              >
                <HelpCircle />
              </button>
            </>
          )}
          {stage === 'office' && <Receiver />}
          <MusicSwitch />
          <button
            className="wide"
            title="切换全屏"
            aria-label="切换全屏"
            onClick={async () => {
              try {
                if (document.fullscreenElement) await document.exitFullscreen()
                else await document.documentElement.requestFullscreen()
              } catch {
                tell('当前窗口暂不支持全屏')
              }
            }}
          >
            {full ? <Minimize /> : <Maximize />}
          </button>
          {stage === 'office' && (
            <button
              title={guest ? '退出试玩' : '退出登录'}
              aria-label={guest ? '退出试玩' : '退出登录'}
              disabled={leaving}
              onClick={logout}
            >
              <LogOut />
            </button>
          )}
        </header>
      )}
      {tip && (
        <div className="tip" role="status">
          {tip}
        </div>
      )}
      {stage === 'login' && (
        <Login
          preview={preview}
          enter={enter}
          movie={movie}
          opening={opening}
        />
      )}
      {stage === 'film' &&
        (arriving ? (
          <Prologue office end={arrive} />
        ) : (
          <Film finish={() => transfer(true)} />
        ))}
      {leaving && (
        <div className="exit-shade">
          正在退出
          <div className="tracer" />
        </div>
      )}
      {stage === 'office' && status === '保存中' && (
        <div
          className="tracer hq-save"
          role="status"
          aria-label="正在同步进度"
        />
      )}
      {stage === 'office' && status === '同步失败' && (
        <button className="hq-retry" onClick={() => save({})}>
          同步失败 · 重试
        </button>
      )}
      {stage === 'office' && (
        <>
          <div className="pan" inert={!!view} ref={room}>
            <Night labels={links.map((a) => a[0])} enter={object} />
          </div>
          <div className="pan-hint">左右滑动探索办公室</div>
          {view ? (
            <Reader.Provider value={session}>
              <Investigation
                trial={guest}
                accountId={session?.id}
                initial={view}
                data={d}
                save={save}
                status={status}
                exit={() => screen(null)}
              />
            </Reader.Provider>
          ) : (
            <footer>
              <button onClick={() => object(2)}>
                <MapPin size={18} />
                <span>{r.closed ? '已归档' : '当前任务'}</span>
                <b>
                  {d.active} · {title}
                </b>
                <em>
                  {r.found.length} / {clues.length}
                </em>
                <div className="bar">
                  <div
                    style={{
                      width: (r.found.length / clues.length) * 100 + '%',
                    }}
                  />
                </div>
              </button>
              <button title="个人档案" onClick={() => open(5)}>
                <ShieldCheck size={19} />
                {d.name}
              </button>
            </footer>
          )}
        </>
      )}
      <dialog
        aria-label={
          panel === 5 ? '个人档案' : panel === 6 ? '英烈纪念' : undefined
        }
        data-object={panel}
        ref={dialog}
        onCancel={() => show(-1)}
        onClick={(e) => {
          if (e.target === dialog.current) show(-1)
        }}
      >
        {panel === 6 ? (
          <Memorial
            session={session}
            flower={d.flower}
            offer={() => save({ flower: true })}
            close={() => show(-1)}
            status={status}
          />
        ) : panel === 5 ? (
          <PersonnelFile
            id={session?.id ?? '试玩 · 无身份号码'}
            data={d}
            status={status}
            save={save}
            close={() => show(-1)}
            visit={object}
          />
        ) : (
          <article key={panel}>
            {status === '保存中' && (
              <div
                className="tracer"
                role="progressbar"
                aria-label="上传进度"
              />
            )}
            <div className="top">
              {panel === 8 ? <Monitor size={20} /> : <Sunrise size={21} />}{' '}
              破晓　/　
              {panel === 0 ? '往期剧情' : links[panel]?.[0] || '使用指南'}
              <div className="space" />
              <button aria-label="关闭" onClick={() => show(-1)}>
                <X />
              </button>
            </div>
            {panel === 0 && (
              <>
                <small>
                  案卷 0{ci + 1}　·　{c.role}　·　虚构情境
                </small>
                <h1>{c.title}</h1>
                {step ? (
                  <>
                    {!n && <p>{c.intro}</p>}
                    <h3>
                      {step[0]}　{step[1]}
                    </h3>
                    <p>{step[2]}</p>
                    {feedback ? (
                      <>
                        <section>
                          <b>
                            {step[6] === path[n - 1] ? '判断得当' : '重新思考'}
                            　·　{step[3 + path[n - 1]]}
                          </b>
                          <p>{step[5]}</p>
                        </section>
                        <button className="action" onClick={() => reply(false)}>
                          {n === 3 ? '查看复盘' : '继续调查'}
                        </button>
                      </>
                    ) : (
                      <>
                        {[0, 1].map((a) => (
                          <button
                            className="row"
                            key={a}
                            onClick={() => choose(a)}
                          >
                            {a ? 'B' : 'A'}　{step[3 + a]}
                          </button>
                        ))}
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <h3>
                      结案复盘　·　
                      {path.filter((a, i) => a === c.steps[i][6]).length} / 3
                      次判断得当
                    </h3>
                    {c.steps.map((s, i) => (
                      <details key={i}>
                        <summary>
                          {s[0]}　{s[1]}　·　
                          {path[i] === s[6] ? '判断得当' : '建议回看'}
                        </summary>
                        <p>你的选择　{s[3 + path[i]]}</p>
                        <p>{s[5]}</p>
                      </details>
                    ))}
                    <button
                      className="action"
                      onClick={() => (done === 2 ? open(4) : start(1 - ci))}
                    >
                      {done === 2 ? '进入实战训练' : '下一份案卷'}
                    </button>
                    <button
                      onClick={() => {
                        if (confirm('重置本案的三次选择？笔记将保留。'))
                          save({
                            paths: d.paths.map((p, i) => (i === ci ? [] : p)),
                          })
                      }}
                    >
                      重新体验
                    </button>
                  </>
                )}
                <aside>
                  <button onClick={() => open(3)}>
                    <NotebookPen size={17} />
                    线索笔记
                  </button>
                  <button onClick={() => open(2)}>切换案卷</button>
                </aside>
              </>
            )}
            {panel === 1 && (
              <>
                <h1>禁毒知识库</h1>
                {learn.map(([t, p], i) => (
                  <details key={t} open={i === 0}>
                    <summary>
                      {t}
                      <ChevronDown size={18} />
                    </summary>
                    <p>{p}</p>
                  </details>
                ))}
                <p>
                  <a
                    href="https://www.spp.gov.cn/spp/sp/202606/t20260626_730607.shtml"
                    target="_blank"
                    rel="noreferrer"
                  >
                    延伸阅读 · 最高检《那颗“糖” 他接了》
                  </a>
                </p>
                <button className="action" onClick={() => open(4)}>
                  开始训练
                </button>
              </>
            )}
            {panel === 2 && (
              <>
                <h1>案件档案</h1>
                {cases.map((item, i) => (
                  <button className="row case" key={i} onClick={() => start(i)}>
                    <small>
                      DB–0{i + 1}　/　{item.role}
                    </small>
                    <h2>{item.title}</h2>
                    <p>{item.intro}</p>
                    <b>
                      {
                        ['开始调查', '继续调查', '继续调查', '查看复盘'][
                          d.paths[i].length
                        ]
                      }
                      　{d.paths[i].length} / 3
                    </b>
                  </button>
                ))}
              </>
            )}
            {panel === 3 && (
              <>
                <h1>线索笔记</h1>
                <textarea
                  maxLength={300}
                  placeholder="写下你的发现或疑问…"
                  value={draft}
                  onChange={(e) => write(e.target.value)}
                />
                <button
                  className="action"
                  disabled={
                    !draft.trim() || (edit < 0 && d.notes.length >= 100)
                  }
                  onClick={() => {
                    save({
                      notes:
                        edit < 0
                          ? [draft.trim(), ...d.notes]
                          : d.notes.map((x, i) =>
                              i === edit ? draft.trim() : x,
                            ),
                    })
                    write('')
                    select(-1)
                    find('')
                  }}
                >
                  {edit < 0 ? '添加笔记' : '保存修改'}
                </button>
                {edit >= 0 ? (
                  <button
                    onClick={() => {
                      select(-1)
                      write('')
                    }}
                  >
                    取消修改
                  </button>
                ) : (
                  back && <button onClick={() => open(0)}>返回剧情</button>
                )}
                <small>
                  {status}　·　{d.notes.length} / 100
                </small>
                {d.notes.length > 0 && (
                  <input
                    placeholder="搜索笔记"
                    value={search}
                    onChange={(e) => find(e.target.value)}
                  />
                )}
                {d.notes.map(
                  (note, i) =>
                    note.includes(search) && (
                      <section key={i}>
                        <p>{note}</p>
                        <button
                          onClick={() => {
                            select(i)
                            write(note)
                            dialog.current!.scrollTop = 0
                          }}
                        >
                          编辑
                        </button>
                        <button
                          disabled={edit >= 0}
                          onClick={() => {
                            if (confirm('删除这条笔记？'))
                              save({ notes: d.notes.filter((_, j) => j !== i) })
                          }}
                        >
                          删除
                        </button>
                      </section>
                    ),
                )}
              </>
            )}
            {panel === 4 &&
              (q.length < 3 ? (
                <>
                  <small>情境判断　/　{q.length + 1} OF 3</small>
                  <h2>{quiz[q.length][0]}</h2>
                  {[0, 1].map((a) => (
                    <button className="row" key={a} onClick={() => record(a)}>
                      {quiz[q.length][a + 1]}
                    </button>
                  ))}
                </>
              ) : (
                <>
                  <h1>答对 {score(q)} / 3 题</h1>
                  <h3>
                    {score(q) === 3
                      ? '已获得「防范先锋」徽章'
                      : '查看解析，再试一次'}
                  </h3>
                  {quiz.map(([t, a, b, p, k], i) => (
                    <section key={t}>
                      <b>
                        {q[i] === k ? '正确' : '错题'}　·　{t}
                      </b>
                      <p>{p}</p>
                    </section>
                  ))}
                  <button className="action" onClick={() => open(5)}>
                    查看档案
                  </button>
                  <button onClick={() => answer([])}>再练一次</button>
                </>
              ))}
            {panel === 8 && (
              <Dispatch
                session={session}
                data={d}
                archive={() => object(2)}
                board={(active) => {
                  if (active !== d.active) save({ active })
                  object(0)
                }}
              />
            )}
            {panel === 7 && (
              <>
                <h1>欢迎来到夜班办公室</h1>
                <p>
                  点击台灯开关，拖动灯头调光。向左推窗、向右关窗。点桌上档案堆，先查
                  502，结案后解锁 619
                  案。拖动右下角或点按翘角翻页。从勘查图上已开放的地点出发，619
                  案按顺序解锁五个现场。移动放大镜或手电筒，照出反光后点击查验。实在找不到，就请严峫提示。在线索板拿照片，选中后拖放到板上，用红笔连接照片。金线代表两份证据能够互证。
                </p>
                <p>
                  点击桌上的笔记本记录线索。在书架学习和答题。限时挑战从 70
                  题中随机抽 20
                  题，答错和未答的题会收入右下角错题本，再答对就会移出。在电脑查看前线情报、观看学习视频。点击桌上的证件或右下角代号，编辑个人档案、查看训练成绩。物证收齐后，在嫌疑人名单指认凶手。首次结案转为正式警员，本案线索板清空，笔记收为只读，点击已归档的案卷查看结案报告。
                </p>
                <p>
                  本系统仅供禁毒教育，两案与情境训练均为虚构，警员须知中的真实案例附有法院原文。点击白菊进入烈士陵园，向无名缉毒英雄献花、留下寄语。进度随账号同步。在前线情报中用虚拟身份号码添加同事，或在内部论坛与其他学员交流。帖子、回复和私信可以附一份
                  1 MB 以内的图片、PDF 或
                  TXT。其他学员的帖子和回复可以收藏到笔记的「同事启发」。
                </p>
                <button className="action" onClick={() => object(2)}>
                  打开案件档案
                </button>
              </>
            )}
          </article>
        )}
      </dialog>
      {stage === 'office' && view && (
        <SectionLoad key={view} label={links[origin]?.[0] || '案件档案'} selector=".invest" />
      )}
      {stage === 'office' && [5, 6, 7, 8].includes(panel) && (
        <SectionLoad key={panel} label={links[panel][0]} selector="dialog[data-object]" />
      )}
    </main>
  )
}
