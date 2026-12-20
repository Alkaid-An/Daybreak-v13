'use client'
import { useCallback, useState, useEffect, useRef } from 'react'
import {
  NotebookPen,
  FolderOpen,
  Check,
  X,
  BookOpen,
  Search,
  FileText,
  PenLine,
  Trash2,
} from 'lucide-react'
import { Corners, Turn } from './paper'
import { IndexBook, Folders, Timeline } from './dossier'
import { EvidenceWall, byCode } from './wall'
import { matches } from './wall-data'
import { ReviewBook } from './review'
import { Shelf, Guide, Assessment } from './academy'
import { Hearing, Exam } from './hearing'
import { Receiver } from './radio'
import { StreetMap, Field } from './field'
import { CaseContext, useVolume } from './volume-context'
import { volumes, photo, type Volume } from './volumes'
import { Ink } from './ink'
import { fresh, type Clue, type Record502 } from './case502'
import {
  unlocked619,
  getCase,
  getNotes,
  patchCase,
  rankOf,
  type Data,
} from './record'

export type Screen =
  | 'archive'
  | 'wall'
  | 'map'
  | 'file'
  | 'records'
  | 'notes'
  | 'library'
  | 'scene'
  | 'solve'
  | 'report'
  | 'quiz'
  | 'casebook'
  | 'guide'
  | 'practice'
  | 'test'
type Props = {
  accountId?: string
  trial?: boolean
  initial: Screen
  data: Data
  save: (patch: Partial<Data>) => void
  status: string
  exit: () => void
}
const pad = (n: number) => String(n).padStart(2, '0')
function EvidencePhoto({ item: source }: { item: Clue }) {
  const item = photo(source.code),
    { id } = useVolume()
  // Center the actual clicked object in a zoomed photograph even near the image edges.
  const x = Math.max(0, Math.min(100, (item.x - 16.67) * 1.5)),
    y = Math.max(0, Math.min(100, (item.y - 16.67) * 1.5))
  return (
    <div
      className="e-photo"
      style={{
        backgroundImage: 'url(/' + item.image + '.webp)',
        backgroundPosition: x + '% ' + y + '%',
      }}
    >
      <span>
        {id} / {item.code}
      </span>
    </div>
  )
}
function Notes({
  notes,
  save,
  status,
  seed,
}: {
  notes: string[]
  save: (n: string[]) => void
  status: string
  seed: string
}) {
  const { caption } = useVolume()
  const [value, write] = useState(seed),
    [edit, select] = useState(-1),
    [search, filter] = useState(''),
    [del, remove] = useState(-1)
  const input = useRef<HTMLTextAreaElement>(null)
  const matches = notes
    .map((n, i) => ({ n, i }))
    .filter(({ n }) => n.toLowerCase().includes(search.trim().toLowerCase()))
  function reset() {
    write('')
    select(-1)
    remove(-1)
  }
  return (
    <div className="notes-layout">
      <div>
        <div className="type">建宁　·　{caption}　/　随身手记</div>
        <h2>{edit < 0 ? '线索笔记' : '修改笔记'}</h2>
        <textarea
          ref={input}
          maxLength={300}
          value={value}
          placeholder="记录时间、人物和你尚未证实的猜测…"
          onChange={(e) => write(e.target.value)}
        />
        <div className="split">
          <small>{value.length} / 300</small>
          <small>
            {status} · 共 {notes.length} 条
          </small>
        </div>
        <div className="controls">
          {edit >= 0 && <button onClick={reset}>取消</button>}
          <button
            className="red-btn"
            disabled={!value.trim() || (edit < 0 && notes.length >= 100)}
            onClick={() => {
              save(
                edit < 0
                  ? [value.trim(), ...notes]
                  : notes.map((n, i) => (i === edit ? value.trim() : n)),
              )
              reset()
              filter('')
            }}
          >
            <PenLine size={16} />
            {edit < 0 ? '添加笔记' : '保存修改'}
          </button>
        </div>
        {notes.length >= 100 && <p>已达 100 条上限，删除旧笔记后可再添加。</p>}
      </div>
      <div className="book-index">
        <label className="find">
          <Search size={18} />
          <input
            aria-label="搜索笔记"
            value={search}
            onChange={(e) => filter(e.target.value)}
            placeholder="搜索笔记"
          />
        </label>
        {!matches.length && (
          <p>
            {notes.length
              ? '没有匹配的笔记。'
              : '还没落笔。可以先记下一个疑问，或从物证里摘录原话。'}
          </p>
        )}
        {matches.map(({ n, i }) => (
          <div key={i} className="note">
            <p>{n}</p>
            {del === i ? (
              <>
                <span>删除这条笔记？</span>
                <button onClick={() => remove(-1)}>取消</button>
                <button
                  onClick={() => {
                    save(notes.filter((_, j) => i !== j))
                    reset()
                  }}
                >
                  确认删除
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => {
                    select(i)
                    write(n)
                    remove(-1)
                    input.current?.focus()
                  }}
                >
                  <PenLine size={14} />
                  编辑
                </button>
                <button disabled={edit >= 0} onClick={() => remove(i)}>
                  <Trash2 size={14} />
                  删除
                </button>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

export function Investigation({
  accountId,
  initial,
  data,
  save,
  status,
  exit,
  trial,
}: Props) {
  const [screen, go] = useState<Screen>(initial),
    [overlay, pop] = useState<'notes' | 'records' | 'order' | 'ready' | null>(
      null,
    ),
    [seed, copy] = useState(''),
    [item, inspect] = useState<Clue | null>(null)
  const [lesson, page] = useState(0),
    [reset, confirm] = useState(false),
    [start, intro] = useState(true)
  const [first, tab] = useState(0),
    [chosen, hold] = useState(''),
    [leaf, turn] = useState(0)

  const id = data.active,
    second = id === 619
  const {
    clues,
    visits,
    minutes,
    available,
    marginNotes,
    questions,
    lessons,
    caption,
    slides,
    links,
    title,
  } = volumes[id]
  const [cinema, project] = useState(false),
    dismiss = useCallback(() => project(false), [])
  function selectCase(volume: Volume, target?: Screen) {
    if (volume === 619 && !unlocked619(data)) return
    const closed = getCase(data, volume).closed
    choose([])
    say('')
    hold('')
    copy('')
    tab(0)
    page(0)
    save({ active: volume })
    next(target || (closed ? 'report' : 'file'))
    project(!target && !closed)
  }
  const [pair, choose] = useState<string[]>([]),
    [verdict, say] = useState('')
  function compare(code: string) {
    const joined = pair.includes(code)
      ? pair.filter((k) => k !== code)
      : [...pair.slice(-1), code]
    choose(joined)
    const key = [...joined].sort().join('/')
    say(
      joined.length === 2
        ? matches[key] ||
            '这两份材料暂时不能互相印证。再试试同一时间或同一件物品。'
        : '',
    )
  }
  const root = useRef<HTMLDivElement>(null),
    modal = useRef<HTMLDialogElement>(null)
  const r = getCase(data),
    step = r.step,
    visit = visits[step],
    count = minutes(r, step),
    complete = count === visit.items.length,
    all = r.found.length === clues.length
  const update = (v: Partial<Record502>) => save(patchCase(id, { ...r, ...v }))
  const [heading, lead, detail, source, url] = lessons[lesson]
  const progress = r.found.length + ' / ' + clues.length
  function next(s: Screen) {
    project(false)
    intro(false)
    pop(null)
    inspect(null)
    go(s)
    confirm(false)
    turn(0)
  }
  function jump(i: number) {
    if (i > available(r)) return
    update({ step: i })
    next('scene')
  }
  function openItem(c: Clue) {
    if (!r.found.includes(c.code)) {
      update({ found: [...r.found, c.code] })
      if (r.found.length === clues.length - 1) pop('ready')
    }
    inspect(c)
  }
  function note(text = '', page = 0) {
    tab(page)
    copy(text)
    inspect(null)
    pop('notes')
  }
  function wall() {
    next('wall')
  }
  function solve() {
    if (!all) {
      next('map')
      return
    }
    next(r.closed ? 'report' : 'solve')
  }
  function board() {
    if (r.closed) next('report')
    else if (all) pop('ready')
    else next('map')
  }
  function close() {
    if (cinema) dismiss()
    else if (item) inspect(null)
    else if (overlay) pop(null)
    else if (reset) confirm(false)
    else if (screen === 'scene') next('map')
    else if (screen === 'map') next('file')
    else if (screen === 'practice') next('guide')
    else if (['quiz', 'casebook', 'guide', 'test'].includes(screen))
      next('library')
    else if (screen === 'library' && initial !== 'library' && r.closed)
      next('report')
    else if (screen === 'solve') wall()
    else if (
      (screen === 'file' || screen === 'report') &&
      initial === 'archive'
    )
      next('archive')
    else if (screen === 'wall' && trial && initial === 'archive')
      next(r.closed ? 'report' : 'file')
    else exit()
  }
  const back =
    screen === 'practice'
      ? '返回手册'
      : ['quiz', 'casebook', 'guide', 'test'].includes(screen)
        ? '返回书架'
        : screen === 'library' && initial !== 'library' && r.closed
          ? '返回报告'
          : screen === 'solve'
            ? '返回线索板'
            : screen === 'map' ||
                (trial && initial === 'archive' && screen === 'wall')
              ? '返回卷宗'
              : screen === 'scene'
                ? '调查地图'
                : (screen === 'file' || screen === 'report') &&
                    initial === 'archive'
                  ? '归回档案'
                  : trial
                    ? '临时办公室'
                    : '返回办公室'
  useEffect(() => {
    if (item || overlay) {
      if (!modal.current?.open) modal.current?.showModal()
      modal.current?.scrollTo(0, 0)
    } else modal.current?.close()
  }, [item, overlay])
  useEffect(() => {
    root.current?.scrollTo(0, 0)
  }, [screen, step])
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) {
        e.preventDefault()
        close()
      }
    }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  })
  const order = () => pop('order')
  const notes = (
    <IndexBook
      first={first}
      record={r}
      pin={(code) => {
        hold(code)
        wall()
      }}
      wall={wall}
      timeline={order}
      solve={solve}
    >
      {r.closed ? (
        <div className="notes-layout closed-notes">
          <div>
            <div className="type">{caption}　·　只读</div>
            <h2>已归档笔记</h2>
            <p>本案已结案。照片、物证和人物关系保存在右侧分签中。</p>
            <button className="red-btn" onClick={solve}>
              查阅结案报告
            </button>
          </div>
          <div className="book-index">
            {getNotes(data).length ? (
              getNotes(data).map((n, i) => (
                <div className="note" key={i}>
                  <p>{n}</p>
                </div>
              ))
            ) : (
              <p>本案没有手写批注。</p>
            )}
          </div>
        </div>
      ) : (
        <Notes
          notes={getNotes(data)}
          save={(notes) => save(second ? { notes619: notes } : { notes })}
          seed={seed}
          status={status}
        />
      )}
    </IndexBook>
  )
  const records = (
    <div className="register">
      <div className="type">建宁　/　{caption}　　物证登记簿</div>
      <h2>
        案件记录 <em>{progress}</em>
      </h2>
      <div className="controls">
        <button onClick={order}>案情时间线</button>
        <button onClick={() => note('', 2)}>嫌疑人关系</button>
        <button className="red-btn" onClick={wall}>
          去线索板
        </button>
      </div>
      <div className="compare">
        <b>交叉核对</b>　{pair.join(' ＋ ') || '选择两件已归档的物证'}
        <p role="status">{verdict}</p>
      </div>
      {visits.map((v, i) => (
        <div key={i} className="entry502">
          <div className="split">
            <b>
              {v.date}　{i <= available(r) ? v.place : '待解锁'}
            </b>
            <button disabled={i > available(r)} onClick={() => jump(i)}>
              {minutes(r, i)} / {v.items.length}{' '}
            </button>
          </div>
          <div>
            {clues
              .filter((c) => c.step === i && r.found.includes(c.code))
              .map((c) => (
                <span key={c.code}>
                  <button onClick={() => openItem(c)}>
                    {c.code}　{c.title}
                  </button>
                  <button
                    className="pair"
                    aria-pressed={pair.includes(c.code)}
                    onClick={() => compare(c.code)}
                  >
                    {pair.includes(c.code) ? '取消' : '比对'}
                  </button>
                </span>
              ))}
          </div>
        </div>
      ))}
      <div className="controls">
        <button onClick={() => next('file')}>查看卷宗</button>
        {all && <button onClick={() => next('map')}>调查地图</button>}
        <button className="red-btn" onClick={board}>
          {r.closed ? '结案报告' : all ? '得出结论' : '前往现场'}
        </button>
      </div>
    </div>
  )
  return (
    <CaseContext.Provider value={id}>
      <div
        className={
          'invest ' +
          screen +
          (start ? ' entering' : '') +
          (cinema ? ' unsealed' : '')
        }
        ref={root}
      >
        {cinema && <Ink dismiss={dismiss} />}
        <div className="tool502" inert={cinema}>
          <button onClick={close}>{back}</button>
          {unlocked619(data) &&
            ['notes', 'library', 'wall'].includes(screen) && (
              <button
                className="switch-docket"
                onClick={() => selectCase(second ? 502 : 619, screen)}
              >
                切换至 {second ? 502 : 619} 案
              </button>
            )}
          <div className="space" />
          {screen === 'scene' || screen === 'map' || screen === 'wall' ? (
            <>
              {screen !== 'wall' && <button onClick={wall}>线索板</button>}
              <button aria-label="案件记录" onClick={() => pop('records')}>
                <FolderOpen size={18} />
                <span>案件记录</span>
              </button>
              {screen !== 'wall' && (
                <div className="counter">
                  <small>{screen === 'map' ? '已收集' : '现场线索'}</small>{' '}
                  {pad(screen === 'map' ? r.found.length : count)}{' '}
                  <i>
                    /{' '}
                    {pad(screen === 'map' ? clues.length : visit.items.length)}
                  </i>
                </div>
              )}
            </>
          ) : (
            <small>
              {trial
                ? '试玩 · 进度仅本次有效'
                : [
                      'library',
                      'casebook',
                      'test',
                      'guide',
                      'practice',
                      'quiz',
                    ].includes(screen)
                  ? '建宁　/　禁毒研习室'
                  : screen === 'archive'
                    ? '建宁 · 刑事案卷'
                    : caption + '　　建宁 · 刑侦支队'}
            </small>
          )}
          <Receiver />
        </div>
        {screen === 'archive' && <Folders data={data} select={selectCase} />}
        {screen === 'wall' && (
          <EvidenceWall
            key={id}
            record={r}
            save={(wall) => update({ wall })}
            status={status}
            photos={() => note('', 1)}
            chosen={chosen}
            clear={() => hold('')}
            read={openItem}
            timeline={order}
            solve={solve}
            map={() => next('map')}
            notes={() => note()}
          />
        )}
        {screen === 'file' && (
          <div className="folder dossier" inert={cinema}>
            {leaf === 0 ? (
              <>
                <div className="leaf leftleaf">
                  <div className="type">建宁市公安局　 /　 刑侦支队</div>
                  <h2>
                    {id} · {title}
                  </h2>
                  <div className="stamp">{r.closed ? '已归档' : '调查中'}</div>
                  {second ? (
                    <div className="photo502">
                      <img src="/619/shirt.webp" alt="血衣与快递袋" />
                      <span>06.19　12:00　 /　 申家报案</span>
                    </div>
                  ) : (
                    <div className="photo502">
                      <img src="/ktv.webp" alt="不夜宫 KTV 后厨" />
                      <span>05.02　21:30　 /　 不夜宫 KTV</span>
                    </div>
                  )}
                  <div className="fields">
                    <div>
                      档案编号<b>{id}</b>
                    </div>
                    <div>
                      嫌疑人
                      <b>
                        {r.closed ? (second ? '步薇等人' : '丁当等人') : '未知'}
                      </b>
                    </div>
                    <div>
                      带队警官<b>严峫</b>
                    </div>
                    <div>
                      {rankOf(data)}
                      <b>{data.name}</b>
                    </div>
                  </div>
                </div>
                <div className="leaf rightleaf">
                  <div className="type">
                    {second ? '六月十九日' : '五月四日'}　　值班记录，第 1 页
                  </div>
                  <h3>案情简介</h3>
                  {second ? (
                    <>
                      <p>
                        6 月 19
                        日中午，申家收到一张血衣照片和两亿元的勒索要求。可就在这之后，申晓奇还接通了视频。
                      </p>
                      <p>
                        天纵山的篝火熄灭时，同行者陆续回到住处。有人没有回来，谁又被从名单里抹去了？
                      </p>
                      <div className="inkline">
                        “先查清楚，上山的到底有几个人。”
                      </div>
                    </>
                  ) : (
                    <>
                      <p>
                        5 月 2 日晚，建宁市不夜宫 KTV
                        的后厨冷柜里发现一名年轻人。监控只拍到他独自走进后厨。门没上锁，他为什么没出来？
                      </p>
                      <p>
                        死者冯宇光，建宁化工厂实习生。失踪的背包在二手店出现，购买记录上却是他室友的名字。
                      </p>
                      <div className="inkline">“先替我查查那只包。”　严峫</div>
                    </>
                  )}
                  <button className="log-link" onClick={() => pop('records')}>
                    <FileText size={18} />
                    线索记录　{progress}
                  </button>
                  <div className="last">
                    {r.found.length
                      ? r.found.slice(-3).map((code) => {
                          const c = clues.find((i) => i.code === code)!
                          return (
                            <button key={code} onClick={() => openItem(c)}>
                              {code}　{c.title}
                            </button>
                          )
                        })
                      : '尚未收集线索，现场发现将自动归档。'}
                  </div>
                  <div className="controls">
                    {all && (
                      <button onClick={() => next('map')}>调查地图</button>
                    )}
                    <button onClick={() => note()}>
                      <NotebookPen size={17} />
                      笔记本
                    </button>
                    <button className="red-btn" onClick={board}>
                      {r.closed
                        ? '结案报告'
                        : all
                          ? '得出结论'
                          : r.found.length
                            ? '继续搜证'
                            : '开始搜证'}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="leaf">
                  <div className="type">第二页　　案发地索引</div>
                  <h2>勘查日志</h2>
                  <div className="options">
                    {visits.map((v, i) => (
                      <button
                        key={i}
                        disabled={i > available(r)}
                        onClick={() => jump(i)}
                      >
                        {v.date}　{i <= available(r) ? v.place : '待核查'}　
                        {minutes(r, i)}/{v.items.length}
                      </button>
                    ))}
                  </div>
                  <div className="controls">
                    <button onClick={wall}>查看线索板</button>
                    <button onClick={order}>完整时间线</button>
                  </div>
                </div>
                <div className="leaf">
                  <div className="type">询问提纲　　严峫</div>
                  <h3>先把三个问题记下来</h3>
                  {second ? (
                    <>
                      <p>一、血衣寄来时，申晓奇在哪里？</p>
                      <p>二、谁提议去一座尚未开放的山？</p>
                      <p>三、绑匪为什么精确报时到分钟？</p>
                    </>
                  ) : (
                    <>
                      <p>
                        一、谁付了背包的钱？登记人的名字能说明他当晚就在现场吗？
                      </p>
                      <p>
                        二、从最后一通电话到进入后厨，中间的十五分钟发生了什么？
                      </p>
                      <p>
                        三、如果刁勇说的时间是真的，楚慈打给导师时，谁在仓库门外？
                      </p>
                    </>
                  )}
                  <div className="inkline">一份口供，至少再找一件物证。</div>
                  <div className="controls">
                    <button className="red-btn" onClick={board}>
                      {all ? '得出结论' : '调查地图'}
                    </button>
                  </div>
                </div>
              </>
            )}
            <Corners
              left={leaf ? () => turn(0) : undefined}
              right={!leaf ? () => turn(1) : undefined}
            />
            <Turn />
          </div>
        )}
        {screen === 'map' && (
          <StreetMap record={r} jump={jump} note={() => note()} solve={board} />
        )}
        {screen === 'scene' && (
          <Field
            key={step}
            reading={!!item}
            record={r}
            open={openItem}
            note={() => note()}
            back={() => next('map')}
            solve={board}
          />
        )}
        {screen === 'records' && (
          <div className="paper502 register-case">{records}</div>
        )}
        {screen === 'notes' && (
          <div key={id} className="paper502 wide502 leather">
            {notes}
          </div>
        )}
        {['library', 'guide', 'practice', 'casebook', 'quiz'].includes(
          screen,
        ) && (
          <ReviewBook
            items={data.reviews}
            change={(reviews) => save({ reviews })}
            status={trial ? '试玩' : status}
          />
        )}
        {screen === 'library' && <Shelf next={next} data={data} />}
        {screen === 'guide' && <Guide practice={() => next('practice')} />}
        {(screen === 'test' || screen === 'practice') && (
          <Assessment
            accountId={accountId}
            key={screen}
            timed={screen === 'test'}
            trial={trial}
            data={data}
            save={save}
            status={status}
            leave={() => next(screen === 'test' ? 'library' : 'guide')}
          />
        )}
        {screen === 'casebook' && (
          <div className="folder handbook">
            <div className="leaf">
              <div className="type">卷壹　·　案件实战　　{pad(lesson + 1)}</div>
              <h2>{heading}</h2>
              <div className="photo502">
                <img src={'/' + slides[lesson] + '.webp'} alt="案件资料照" />
                <span>
                  {caption}　·　
                  {r.found.includes(links[lesson]) ? '已归档' : '待调查'}
                </span>
              </div>
              <div className="inkline">{lead}</div>
              <button
                className="log-link"
                onClick={() => {
                  const id = links[lesson]
                  if (r.found.includes(id)) openItem(byCode(id))
                  else next('map')
                }}
              >
                {r.found.includes(links[lesson])
                  ? '查看关联物证'
                  : '前往现场调查'}
              </button>
            </div>
            <div className="leaf">
              <div className="type">
                现场判断　　/　　{pad(lesson + 1)}　·　04
              </div>
              <h3>如果换成你呢？</h3>
              <p>{detail}</p>
              {url ? (
                <a href={url} target="_blank" rel="noreferrer">
                  延伸阅读 · {source}
                </a>
              ) : (
                <small>案例来源 · {source}</small>
              )}
              <div className="controls">
                <small>
                  {r.best < 0 ? '共 5 题' : '最佳 ' + r.best + ' / 5'}
                </small>
                <button className="red-btn" onClick={() => next('quiz')}>
                  {r.answers.length === questions.length
                    ? '查看答题结果'
                    : r.answers.length
                      ? '继续答题'
                      : '开始答题'}
                </button>
              </div>
            </div>
            <Corners
              kind="manual"
              left={lesson ? () => page(lesson - 1) : undefined}
              right={lesson < 3 ? () => page(lesson + 1) : undefined}
            />
            <Turn kind="manual" />
          </div>
        )}
        {screen === 'quiz' && (
          <Exam
            answers={r.answers}
            best={r.best}
            items={data.reviews}
            change={(reviews) => save({ reviews })}
            commit={(answers, best) => {
              const key = (id === 619 ? 20 : 15) + answers.length - 1
              save({
                ...patchCase(id, { ...r, answers, best }),
                ...(answers.length &&
                answers.at(-1) === questions[answers.length - 1][2]
                  ? { reviews: data.reviews.filter((v) => v.id !== key) }
                  : {}),
              })
            }}
            leave={() => next('casebook')}
          />
        )}
        {screen === 'solve' && (
          <Hearing
            order={order}
            notes={() => note()}
            finish={() => {
              save({
                ...patchCase(id, {
                  ...r,
                  closed: true,
                  wall: { cards: [], lines: [] },
                }),
                promoted: true,
              })
              hold('')
              next('report')
            }}
          />
        )}
        {screen === 'report' && (
          <div className="paper502 report">
            <div className="type">{caption}　　已归档</div>
            <h2>{id} · 结案报告</h2>
            <b>
              {rankOf(data)}　{data.name}　 /　 审核　严峫
            </b>
            {second ? (
              <>
                <p>
                  一、血衣与失踪。申家收到的衣物沾的是鸟血。同行四人隐瞒了撮合计划，长发与补充证词证实步薇是第六名同行者。申晓奇发起邀约之前，步薇已选定凤凰林。
                </p>
                <p>
                  二、三组失踪者。先是滕文艳与王锐，再是李雨欣与贺良。贺良的埋骨地成为第三次遇险现场。两通电话均倒推至
                  6 月 21 日 20:09，搜救队循衣料找到申晓奇与步薇，两人获救。
                </p>
                <p>
                  三、策划与动机。名册、旧照和对质记录相互印证。步薇想得到黑桃 K
                  认可、取代江停，主动与汪兴业合谋，复刻童年绑架经历。汪兴业负责物色人选和联络。计划中断时，步薇也被同伙抛弃。
                </p>
                <p>
                  四、移交追查。江阳县枪击的弹头牵出范正元旧案。冼升荣与方片 J
                  的联系、范五的证词、汪兴业坠楼与七〇一室记录另案核查。现有证据尚不能证明“蓝金”的源头。
                </p>
              </>
            ) : (
              <>
                <p>
                  经办意见　｜　丁当是导致冯宇光死亡的直接行为人。她因嫉妒冯宇光与楚慈亲近，隐瞒了样品风险。5
                  月 2 日 19:12 通话，19:15 交接，19:27
                  冯宇光独自走进后厨，21:30
                  店员在冷柜内发现他并报案。衣袋余片和检材吻合，支持他因意识混乱躲入冷柜，最终因低温遇难。
                </p>
                <p>
                  楚慈当晚在厂。冯宇光买包想请室友搬回来，登记姓名一度误导了调查。5
                  月 8 日 02:11 刁勇已到仓库，02:12 楚慈向导师求助，03:06
                  被挟持离厂。残车、手套和派车单把调查引向佳兴，警方救出楚慈，带回丁当等人。
                </p>
                <p>
                  严峫在报告末尾写道：“上游身份还没查清。把蓝签封存，把没证实的部分留给下一份案卷。”
                </p>
              </>
            )}
            {!second && (
              <button className="open-second" onClick={() => selectCase(619)}>
                619 血衣绑架案已解锁　·　查阅第二卷
              </button>
            )}
            <div className="split">
              <button onClick={() => note()}>归档笔记</button>
              <button onClick={() => pop('records')}>已归档 {progress}</button>
              <span>知识问答　{r.best < 0 ? '未作答' : r.best + ' / 5'}</span>
            </div>
            <div className="controls">
              <button onClick={() => next('archive')}>查阅其他案卷</button>
              {reset ? (
                <>
                  <button onClick={() => confirm(false)}>取消</button>
                  <button
                    onClick={() => {
                      choose([])
                      say('')
                      update({ ...fresh, best: r.best, answers: r.answers })
                      next('file')
                      project(true)
                    }}
                  >
                    确认清空搜证进度并重查
                  </button>
                </>
              ) : (
                <button onClick={() => confirm(true)}>重新调查</button>
              )}
              <button className="red-btn" onClick={() => next('library')}>
                <BookOpen size={17} />
                前往书架
              </button>
            </div>
          </div>
        )}
        <dialog
          className="modal502"
          ref={modal}
          onCancel={(e) => {
            e.preventDefault()
            close()
          }}
          onClick={(e) => {
            if (e.target === modal.current) close()
          }}
        >
          <div
            className={
              'paper502 ' +
              (item
                ? 'proof'
                : overlay === 'notes'
                  ? 'wide502 leather'
                  : 'wide502 register-case')
            }
          >
            <button className="close502" onClick={close} aria-label="关闭">
              <X size={20} />
            </button>
            {item ? (
              <>
                <div className="exhibit">
                  <EvidencePhoto item={item} />
                  <div className="inkline">{marginNotes[item.code][1]}</div>
                </div>
                <div className="statement">
                  <div className="type">
                    {visits[item.step].place}　/　{item.kind}
                  </div>
                  <h2>{item.title}</h2>
                  <p>{marginNotes[item.code][0]}</p>
                  <p>{item.body}</p>
                  <div className="controls">
                    {!r.closed && (
                      <button
                        onClick={() =>
                          note(
                            '【' +
                              id +
                              ' · ' +
                              item.code +
                              '】' +
                              item.title +
                              '\n' +
                              item.body +
                              '\n' +
                              marginNotes[item.code][1] +
                              '\n',
                          )
                        }
                      >
                        <NotebookPen size={17} />
                        摘录到笔记
                      </button>
                    )}
                    <button className="red-btn" onClick={close}>
                      <Check size={16} />
                      已归档
                    </button>
                  </div>
                </div>
              </>
            ) : overlay === 'notes' ? (
              notes
            ) : overlay === 'records' ? (
              records
            ) : overlay === 'order' ? (
              <Timeline record={r} read={(code) => openItem(byCode(code))} />
            ) : overlay === 'ready' ? (
              <div className="ready502">
                <div className="type">
                  {caption}　　勘查完毕　/　已收齐 {clues.length} 份材料
                </div>
                <h2>是否已得出结论？</h2>
                {second ? (
                  <p>
                    “谁最先提出去天纵山？把那台电脑的记录和步家的旧照一起拿来。”
                  </p>
                ) : (
                  <p>
                    严峫把灯往你这边挪了挪。“从那通十一秒的电话开始，告诉我，冯宇光见了谁？你又凭什么相信这份口供？”
                  </p>
                )}
                <div className="controls">
                  <button onClick={() => note()}>整理线索笔记</button>
                  <button onClick={order}>案情时间线</button>
                  <button onClick={() => note('', 2)}>嫌疑人关系</button>
                  <button onClick={wall}>再看线索板</button>
                  <button className="red-btn" onClick={solve}>
                    是，指认嫌疑人
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </dialog>
      </div>
    </CaseContext.Provider>
  )
}
