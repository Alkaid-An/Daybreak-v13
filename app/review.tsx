'use client'
import { useState, useEffect, useRef } from 'react'
import {
  Bookmark,
  Check,
  Search,
  Trash2,
  X,
  RotateCcw,
  PenLine,
} from 'lucide-react'
import { Pocket } from './paper'
import { bank, mark, grade, category, type Review } from './question-bank'

type Props = {
  items: Review[]
  change: (items: Review[]) => void
  status?: string
}
const number = (id: number) => String(id + 1).padStart(2, '0')
export function Collect({ items, change, id }: Props & { id: number }) {
  const kept = items.some((x) => x.id === id)
  return (
    <button
      className="keep-question"
      disabled={kept}
      onClick={() => change(mark(items, id))}
    >
      {kept ? <Check size={17} /> : <Bookmark size={17} />}
      {kept ? '已在错题本' : '加入错题本'}
    </button>
  )
}
export function ReviewBook(props: Props) {
  const [open, flip] = useState(false)
  return (
    <>
      <div className="review-corner">
        <Pocket review onOpen={() => flip(true)} />
        {props.items.length > 0 && <b>{props.items.length}</b>}
      </div>
      {open && <Book {...props} close={() => flip(false)} />}
    </>
  )
}
function Book({ items, change, status, close }: Props & { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null),
    page = useRef<HTMLDivElement>(null)
  const [all, toggle] = useState(false),
    [query, find] = useState(''),
    [selected, choose] = useState(items[0]?.id ?? -1)
  const [trying, attempt] = useState(false),
    [choice, answer] = useState(-1),
    [confirm, ask] = useState(false)
  const [draft, edit] = useState<string | null>(null),
    [message, tell] = useState('')
  const list = (all ? bank.map((_, i) => i) : items.map((x) => x.id)).filter(
    (id) => {
      const note = items.find((x) => x.id === id)?.note
      return [number(id), category(id), ...bank[id], note]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase())
    },
  )
  const item = items.find((x) => x.id === selected),
    q = bank[selected]
  const active = q && (list.includes(selected) || (trying && choice === q[2]))
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])
  function select(id: number) {
    choose(id)
    attempt(false)
    answer(-1)
    edit(null)
    ask(false)
    tell('')
    if (page.current) page.current.scrollTop = 0
  }
  function switchTab(next: boolean) {
    toggle(next)
    find('')
    select(next ? 0 : (items[0]?.id ?? -1))
  }
  function remove() {
    change(items.filter((x) => x.id !== selected))
    select(all ? selected : (list.find((i) => i !== selected) ?? -1))
    tell('已从错题本移除')
  }
  function submit(i: number) {
    if (choice >= 0) return
    answer(i)
    change(grade(items, [selected], [i]))
  }
  return (
    <dialog
      ref={dialog}
      className="review-book"
      aria-label="错题本"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <header>
        <b>错题本</b>
        <span>
          {items.length} 题待复习　·　{status}
        </span>
        <button aria-label="合上错题本" onClick={close}>
          <X size={21} />
        </button>
      </header>
      <div className="review-pages">
        <section>
          <nav>
            {['已收录', '全部题库'].map((t, i) => (
              <button
                key={t}
                aria-pressed={all === !!i}
                onClick={() => switchTab(!!i)}
              >
                {t}　{i ? bank.length : items.length}
              </button>
            ))}
          </nav>
          <label>
            <Search size={17} />
            <input
              type="search"
              value={query}
              placeholder="搜索题目、编号或批注"
              aria-label="搜索错题本"
              onChange={(e) => {
                find(e.target.value)
                select(-1)
              }}
            />
          </label>
          <div className="review-index">
            {list.map((id) => (
              <button
                key={id}
                aria-pressed={id === selected}
                onClick={() => select(id)}
              >
                <span>{number(id)}</span>
                {bank[id][0]}
                {all && items.some((x) => x.id === id) && (
                  <Bookmark size={15} fill="currentColor" />
                )}
              </button>
            ))}
            {!list.length && (
              <p>{query ? '没有匹配的题目。' : '暂时没有待复习的题目。'}</p>
            )}
          </div>
        </section>
        <div className="review-detail" ref={page}>
          <div role="status">{message}</div>
          {active ? (
            <>
              <small>
                第 {number(selected)} 题　/　{category(selected)}　
                {item
                  ? item.misses
                    ? '错过 ' + item.misses + ' 次'
                    : '手动收录'
                  : ''}
              </small>
              <h3>{q[0]}</h3>
              {trying ? (
                <>
                  <div className="review-options">
                    {q[1].map((v, i) => (
                      <button
                        key={i}
                        disabled={choice >= 0}
                        aria-pressed={choice === i}
                        onClick={() => submit(i)}
                      >
                        {'ABC'[i]}　{v}
                      </button>
                    ))}
                  </div>
                  {choice >= 0 && (
                    <div role="status">
                      <b>
                        {choice === q[2]
                          ? '答对了，已移出错题本。'
                          : '再复习一下，题目仍保留。'}
                      </b>
                      <p>{q[3]}</p>
                    </div>
                  )}
                  <div className="review-actions">
                    {choice === q[2] ? (
                      <button
                        className="red-btn"
                        onClick={() => switchTab(false)}
                      >
                        {items.length ? '继续复习' : '完成复习'}
                      </button>
                    ) : (
                      <>
                        <button onClick={() => select(selected)}>
                          返回题解
                        </button>
                        {choice >= 0 && (
                          <button
                            className="red-btn"
                            onClick={() => answer(-1)}
                          >
                            再试一次
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </>
              ) : (
                <>
                  {item && item.last !== -2 && (
                    <p>
                      上次作答　
                      {item.last === -1
                        ? '未作答'
                        : 'ABC'[item.last] + '　' + q[1][item.last]}
                    </p>
                  )}
                  <p className="review-key">
                    正确选项　{'ABC'[q[2]]}　{q[1][q[2]]}
                  </p>
                  <p>{q[3]}</p>
                  {item ? (
                    <>
                      {draft === null ? (
                        <div className="review-note">
                          <button onClick={() => edit(item.note)}>
                            <PenLine size={16} />
                            {item.note ? '编辑批注' : '写批注'}
                          </button>
                          <p>{item.note}</p>
                        </div>
                      ) : (
                        <>
                          <textarea
                            aria-label="错题批注"
                            maxLength={240}
                            placeholder="记下你容易混淆的地方…"
                            value={draft}
                            onChange={(e) => edit(e.target.value)}
                          />
                          <div className="review-actions">
                            <button onClick={() => edit(null)}>取消</button>
                            <button
                              className="red-btn"
                              onClick={() => {
                                change(
                                  items.map((x) =>
                                    x.id === selected
                                      ? { ...x, note: draft.trim() }
                                      : x,
                                  ),
                                )
                                edit(null)
                              }}
                            >
                              保存批注
                            </button>
                          </div>
                        </>
                      )}
                      {draft === null && (
                        <div className="review-actions">
                          {confirm ? (
                            <>
                              <span>连同批注移除？</span>
                              <button onClick={() => ask(false)}>取消</button>
                              <button className="red-btn" onClick={remove}>
                                确认移除
                              </button>
                            </>
                          ) : (
                            <>
                              <button onClick={() => ask(true)}>
                                <Trash2 size={16} />
                                移除
                              </button>
                              <button
                                className="red-btn"
                                onClick={() => {
                                  attempt(true)
                                  answer(-1)
                                  tell('')
                                }}
                              >
                                <RotateCcw size={16} />
                                重新作答
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </>
                  ) : (
                    <Collect
                      items={items}
                      change={(v) => {
                        tell('')
                        change(v)
                      }}
                      id={selected}
                    />
                  )}
                </>
              )}
            </>
          ) : (
            <div className="review-empty">
              <h3>{query ? '从目录中选择题目' : '温故知新'}</h3>
              <p>
                限时挑战交卷后，答错和未答的题都会收进这里。重新答对后，题目和批注会一起移出。
              </p>
              <button className="red-btn" onClick={() => switchTab(true)}>
                从题库选题
              </button>
            </div>
          )}
        </div>
      </div>
    </dialog>
  )
}
