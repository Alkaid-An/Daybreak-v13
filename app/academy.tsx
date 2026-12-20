'use client'
import { ReviewBook, Collect } from './review'
import {
  bank as pool,
  draw,
  validAttempt,
  category,
  grade,
} from './question-bank'
import { enrichment } from './lesson-assets'
import { useVolume } from './volume-context'
import { useEffect, useState, useRef } from 'react'
import { Corners, Turn } from './paper'
import { sources, sections, entries, general } from './training'
import {
  BookOpen,
  Clock3,
  Scale,
  Search,
  ShieldCheck,
  Fingerprint,
  ArrowRight,
  FileSearch,
  HeartPulse,
  Radio,
  Flower2,
  ChartNoAxesCombined,
  Brain,
} from 'lucide-react'
import type { Screen } from './investigation'
import type { Data } from './record'

const volumes = [
  ['案件实战', '五〇二案', '随案学习 · 5 题', Fingerprint],
  ['警员须知', '禁毒手册', '知识库 · 通识练习', ShieldCheck],
  ['考核模式', '限时挑战', '20 题 · 10 分钟', Clock3],
] as const
export function Shelf({
  next,
  data,
}: {
  next: (s: Screen) => void
  data: Data
}) {
  const { caption, clues } = useVolume()
  const [out, take] = useState(-1)
  useEffect(() => {
    if (out < 0) return
    const id = setTimeout(
      () => next((['casebook', 'guide', 'test'] as const)[out]),
      matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 720,
    )
    return () => clearTimeout(id)
  }, [out])
  return (
    <div className={'shelving' + (out >= 0 ? ' pulling' : '')}>
      <div className="rowbooks">
        {volumes.map(([title, sub, line, Icon], i) => (
          <div className={'slot vol' + i} key={title}>
            <button
              className={'spine' + (out === i ? ' chosen' : '')}
              onClick={() => {
                if (out < 0) take(i)
              }}
              aria-label={title}
            >
              <span>
                <Icon strokeWidth={1.25} />
                <em>卷 {['壹', '贰', '叁'][i]}</em>
              </span>
              <b>{title}</b>
              <small>{i === 0 ? caption : sub}</small>
            </button>
          </div>
        ))}
      </div>
      <div className="rail">
        {volumes.map(([title, , line], i) => (
          <button
            key={title}
            aria-label={'打开' + title}
            onClick={() => {
              if (out < 0) take(i)
            }}
          >
            {line}
            <small>
              {i === 0
                ? '已归档 ' +
                  (data.active === 619 ? data.case619 : data.case502).found
                    .length +
                  ' / ' +
                  clues.length
                : i === 1
                  ? data.practiceBest < 0
                    ? '九章 · 三十五节'
                    : '最佳 ' + data.practiceBest + ' / 15'
                  : data.testBest < 0
                    ? '限时作答'
                    : '最佳 ' + data.testBest + ' / 20'}
            </small>
          </button>
        ))}
      </div>
    </div>
  )
}
export function Guide({ practice }: { practice: () => void }) {
  const [idx, open] = useState(0),
    [q, find] = useState('')
  const [section, title, text, tip, src] = entries[idx]
  const lesson = enrichment[idx]
  const terms = (i: number) =>
    [
      sections[entries[i][0]],
      ...entries[i].slice(1, 4),
      ...Object.values(enrichment[i]),
    ]
      .join(' ')
      .toLowerCase()
  const [revealed, show] = useState(false)
  const reading = useRef<HTMLDivElement>(null)
  useEffect(() => {
    show(false)
    if (reading.current) reading.current.scrollTop = 0
  }, [idx])
  const scenario = [
    { correct: 1, options: ['先让同学闻一下', '提醒同伴停下，一起离开'] },
    { correct: 0, options: ['离开后从安全位置求助', '跟着同伴进屋找线索'] },
    { correct: 1, options: ['拿回去给朋友轮流看', '劝阻尝试并找老师'] },
    { correct: 0, options: ['在安全处反映疑点', '把住户照片发到论坛'] },
    { correct: 1, options: ['等朋友确认药名', '立即拨 120，讲清位置和症状'] },
    { correct: 0, options: ['描述你亲眼看到的情况', '直接认定粉末成分'] },
  ][idx - entries.findIndex((e) => e[0] === 5)]
  const [picked, pick] = useState(-1)
  useEffect(() => {
    pick(-1)
  }, [idx])
  const Icon = [
    Search,
    ShieldCheck,
    Scale,
    FileSearch,
    HeartPulse,
    Radio,
    Flower2,
    ChartNoAxesCombined,
    Brain,
  ][section]
  const [label, url] = sources[src]
  const list = entries
    .map(([s, t], i) => ({ s, t, i, terms: terms(i) }))
    .filter((item) => item.terms.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <div className="folder handbook guidebook">
      <div className="leaf">
        <div className="type">卷贰　/　警员须知</div>
        <label className="finder">
          <Search size={17} />
          <input
            type="search"
            aria-label="检索知识库"
            placeholder="搜名称、情境或法条"
            value={q}
            onChange={(e) => {
              const term = e.target.value
              find(term)
              const i = entries.findIndex((_, i) =>
                terms(i).includes(term.trim().toLowerCase()),
              )
              if (term.trim() && i >= 0) open(i)
            }}
          />
        </label>
        <div className="outline6">
          {!list.length && <p>未找到条目，请换个关键词。</p>}
          {sections.map((s, i) => {
            const items = list.filter((v) => v.s === i)
            return items.length ? (
              <section key={s}>
                <b>
                  〇{['一', '二', '三', '四', '五', '六', '七', '八', '九'][i]}
                  　{s}
                </b>
                {items.map(({ t, i }) => (
                  <button
                    key={t}
                    aria-pressed={i === idx}
                    onClick={() => open(i)}
                  >
                    {t}
                  </button>
                ))}
              </section>
            ) : null
          })}
        </div>
      </div>
      <div className="leaf">
        <div className="type">
          {sections[section]}　·　{idx + 1} / {entries.length}
        </div>
        <div className="guide-reading" tabIndex={0} ref={reading}>
          <h3>
            <Icon size={24} /> {title}
          </h3>
          <p>{text}</p>
          {section === 5 && scenario ? (
            <div className="guide-scenario">
              <b>现场判断 · 你会怎么做？</b>
              {scenario.options.map((option, i) => (
                <button
                  key={option}
                  aria-pressed={picked === i}
                  onClick={() => {
                    pick(i)
                    show(true)
                  }}
                >
                  {option}
                </button>
              ))}
              {revealed && (
                <strong role="status">
                  {picked === scenario.correct
                    ? '处置得当'
                    : '再想想怎样先保护自己'}
                </strong>
              )}
            </div>
          ) : null}
          {(section !== 5 || revealed) && <div className="inkline">{tip}</div>}
          <div className="lesson-insert" key={idx}>
            {lesson.image && (
              <figure>
                <a
                  target="_blank"
                  rel="noopener noreferrer"
                  href={lesson.image}
                >
                  <img loading="lazy" src={lesson.image} alt={lesson.caption} />
                </a>
                <figcaption>{lesson.caption}　·　点击放大</figcaption>
              </figure>
            )}
            <b>情境研判</b>
            <p>{lesson.scene}</p>
            <strong>{lesson.question}</strong>
            <details>
              <summary>查阅解析</summary>
              <p>{lesson.answer}</p>
            </details>
          </div>
        </div>
        <a target="_blank" href={url} rel="noreferrer">
          查阅原文 · {label} ↗
        </a>
        <div className="controls">
          <button className="red-btn" onClick={practice}>
            通识练习　15 题
          </button>
        </div>
      </div>
      <Turn kind="manual" />
      <Corners
        kind="manual"
        left={idx ? () => open(idx - 1) : undefined}
        right={idx + 1 < entries.length ? () => open(idx + 1) : undefined}
      />
    </div>
  )
}
const clock = (s: number) =>
  [Math.floor(s / 60), s % 60].map((k) => String(k).padStart(2, '0')).join(':')
const empty = (n: number) => Array<number>(n).fill(-1)
export function Assessment({
  accountId,
  timed,
  save,
  leave,
  trial,
  data,
  status,
}: {
  accountId?: string
  timed: boolean
  data: Data
  status: string
  save: (part: Partial<Data>) => void
  leave: () => void
  trial?: boolean
}) {
  const n = timed ? 20 : general.length,
    store = 'db-limit-13-' + (trial ? 'trial' : accountId)
  const [ids, order] = useState(() => Array.from({ length: n }, (_, i) => i))
  const bank = ids.map((i) => pool[i])
  const current = useRef({ data, save })
  current.current = { data, save }
  const [end, setEnd] = useState(0),
    [seconds, count] = useState(600),
    [idx, page] = useState(0),
    [answers, set] = useState(() => empty(n)),
    [results, show] = useState(false),
    [warn, ask] = useState(false)
  const [q, opts, key, why] = bank[idx],
    answered = answers.filter((x) => x >= 0).length
  const score = answers.filter((x, i) => x === bank[i][2]).length
  const done = useRef(false),
    title = timed ? '限时挑战' : '通识练习'
  function submit(a = answers) {
    if (done.current) return
    done.current = true
    if (timed) {
      try {
        sessionStorage.removeItem(store)
      } catch {}
    }
    const { data, save } = current.current
    const points = a.filter((v, i) => v === bank[i][2]).length
    save(
      timed
        ? {
            testBest: Math.max(points, data.testBest),
            reviews: grade(data.reviews, ids, a),
          }
        : { practiceBest: Math.max(points, data.practiceBest) },
    )
    ask(false)
    show(true)
    page(
      Math.max(
        0,
        a.findIndex((v, i) => v !== bank[i][2]),
      ),
    )
  }
  useEffect(() => {
    if (!timed) return
    try {
      const p = JSON.parse(sessionStorage.getItem(store) || 'null')
      if (validAttempt(p)) {
        order(p.ids)
        set(p.answers)
        setEnd(p.end)
        count(Math.max(0, Math.ceil((p.end - Date.now()) / 1000)))
        page(Math.max(0, p.answers.indexOf(-1)))
      }
    } catch {}
  }, [])
  useEffect(() => {
    if (!timed || !end || results || done.current) return
    try {
      sessionStorage.setItem(store, JSON.stringify({ end, answers, ids }))
    } catch {}
    const tick = () => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000))
      count(left)
      if (!left) submit()
    }
    tick()
    const id = setInterval(tick, 250)
    return () => clearInterval(id)
  }, [end, answers, results, ids, timed, store])
  function begin() {
    if (timed) order(draw(results ? ids : []))
    done.current = false
    set(empty(n))
    page(0)
    show(false)
    ask(false)
    setEnd(Date.now() + 600000)
    count(600)
  }
  function pick(i: number) {
    if (timed && Date.now() >= end) {
      submit()
      return
    }
    if (!timed && key === i && data.reviews.some((x) => x.id === ids[idx]))
      save({ reviews: data.reviews.filter((x) => x.id !== ids[idx]) })
    set(answers.map((v, j) => (j === idx ? i : v)))
    ask(false)
  }
  const book = (
    <ReviewBook
      items={data.reviews}
      change={(reviews) => save({ reviews })}
      status={trial ? '试玩' : status}
    />
  )
  if (timed && !end)
    return (
      <>
        <div className="folder handbook testbrief">
          <div className="leaf">
            <div className="type">卷叁　·　限时挑战</div>
            <h2>综合考核</h2>
            <div className="photo502">
              <img src="/interview.webp" alt="值班室" />
              <span>建宁市　/　夜班考场</span>
            </div>
          </div>
          <div className="leaf">
            <div className="type">考前须知</div>
            <h3>二十道单选题</h3>
            <p>
              从 70 道题中随机抽取 20 题，每题 5 分。限时 10
              分钟，未答题计零分。
            </p>
            <p>
              点题号或翻动页角切换题目。交卷前可以改选，交卷后可查解析。答错和未答的题自动收入错题本，再次答对后移出。
            </p>
            <div className="inkline">
              返回书架不会暂停计时。在本标签页重进考核可以续答，超时自动收卷。
            </div>
            <div className="controls">
              <button className="red-btn" onClick={begin}>
                开始考核　10:00
              </button>
            </div>
          </div>
          <Turn kind="manual" />
        </div>
        {book}
      </>
    )
  const go = (i: number) => {
    page(i)
    ask(false)
  }
  const showWhy = results || (!timed && answers[idx] !== -1)
  return (
    <>
      <div className="folder handbook assessment">
        <div className="leaf">
          <div className="type">建宁市　/　{title}</div>
          <h2>
            {results ? (
              score + ' / ' + n + ' 题正确'
            ) : timed ? (
              <span className={seconds < 60 ? 'urgent' : ''}>
                <Clock3 /> {clock(seconds)}
              </span>
            ) : (
              '随堂练习'
            )}
          </h2>
          {results ? (
            <b>
              {timed
                ? (seconds === 0 ? '时间到，已收卷　' : '已交卷　') +
                  score * 5 +
                  ' 分'
                : '已完成练习'}
              　
              {timed && n > score
                ? n - score + ' 题已归入错题本'
                : '错题 ' + (n - score) + ' 道'}
            </b>
          ) : (
            <b>
              已答 {answered} / {n}　　{timed ? '交卷前可改选' : '答后显示解析'}
            </b>
          )}
          <div className="numbers6">
            {answers.map((v, i) => (
              <button
                key={i}
                aria-label={'第 ' + (i + 1) + ' 题'}
                onClick={() => go(i)}
                aria-current={idx === i}
                className={
                  results || (!timed && v >= 0)
                    ? v === bank[i][2]
                      ? 'right6'
                      : 'wrong6'
                    : v >= 0
                      ? 'ink6'
                      : ''
                }
              >
                {i + 1}
              </button>
            ))}
          </div>
          {results ? (
            <div className="controls">
              <button onClick={leave}>{timed ? '返回书架' : '查阅手册'}</button>
              <button className="red-btn" onClick={begin}>
                再练一次
              </button>
            </div>
          ) : (
            <>
              {warn && (
                <p role="alert">还有 {n - answered} 题没答，确定交卷吗？</p>
              )}
              <div className="controls">
                {warn && (
                  <button onClick={() => go(answers.indexOf(-1))}>
                    去补答
                  </button>
                )}
                <button
                  className="red-btn"
                  disabled={!timed && answered < n}
                  onClick={() => {
                    if (answered < n && !warn) ask(true)
                    else submit()
                  }}
                >
                  {timed ? (warn ? '确认交卷' : '交卷') : '查看成绩'}
                </button>
              </div>
            </>
          )}
        </div>
        <div className="leaf">
          <div className="type">
            {category(ids[idx])}　　{idx + 1} / {n}
          </div>
          <h3>{q}</h3>
          <div className="options">
            {opts.map((v, i) => (
              <button
                key={i}
                aria-pressed={answers[idx] === i}
                disabled={showWhy}
                onClick={() => pick(i)}
              >
                {'ABC'[i]}　{v}
              </button>
            ))}
          </div>
          <Collect
            items={data.reviews}
            id={ids[idx]}
            change={(reviews) => save({ reviews })}
          />
          {showWhy && (
            <p className="feedback" role="status">
              {answers[idx] < 0
                ? '未作答'
                : answers[idx] === key
                  ? '答对了'
                  : '回答有误'}
              　正确选项 {'ABC'[key]}
              <br />
              {why}
            </p>
          )}
          {!timed && idx === n - 1 && answered < n && (
            <button onClick={() => go(answers.indexOf(-1))}>
              去未答题目 <ArrowRight size={16} />
            </button>
          )}
        </div>
        <Corners
          kind="manual"
          left={idx ? () => go(idx - 1) : undefined}
          right={idx < n - 1 ? () => go(idx + 1) : undefined}
        />
      </div>
      {timed && results && book}
    </>
  )
}
