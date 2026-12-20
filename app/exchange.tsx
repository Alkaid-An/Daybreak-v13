'use client'
import { useEffect, useState, useRef, type FormEvent } from 'react'
import clips from './clips.json'
import { useFilmSound } from './radio'
import { useEnclosure, Attachment, type Attached } from './attachments'
import {
  Paperclip,
  Bookmark,
  Check,
  Copy,
  MessagesSquare,
  PenLine,
  Send,
  UserPlus,
  UsersRound,
  X,
  Trash2,
} from 'lucide-react'
import { Print, byCode, trail, reason } from './wall'
import type { Wall } from './wall-data'
import { call, type Session } from './network'
type Person = {
  mine: number
  theirs: number
  id: string
  name: string
  sender: string
  accepted: number
  unread: number
}
type Item = Attached & {
  clipped?: number
  id: number
  sent: number
  body: string
  author: string
  name: string
  title: string
  replies: number
}
type Packet = { list: Item[]; root?: Item }
const date = (t: number) =>
  new Date(t).toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })

function useFeed<T>(
  session: Session,
  op: string,
  args: Record<string, unknown>,
  frequency = 3500,
) {
  const [data, set] = useState<T>(),
    [loading, pending] = useState(true),
    [error, warn] = useState(''),
    [tick, refresh] = useState(0)
  const query = JSON.stringify(args)
  useEffect(() => {
    let stale = false,
      timer = 0
    async function read() {
      if (stale) return
      if (!document.hidden || !data) {
        pending(true)
        try {
          const packet = await call<T>(op, JSON.parse(query), session.token)
          if (!stale) {
            set(packet)
            warn('')
          }
        } catch (e) {
          if (!stale) warn((e as Error).message)
        } finally {
          if (!stale) pending(false)
        }
      }
      if (!stale && frequency) timer = window.setTimeout(read, frequency)
    }
    read()
    return () => {
      stale = true
      clearTimeout(timer)
    }
  }, [session.token, op, query, frequency, tick])
  return { data, error, loading, reload: () => refresh((t) => t + 1) }
}
function useAction(session: Session) {
  const [busy, wait] = useState(false),
    [error, warn] = useState('')
  async function perform(
    op: string,
    body: Record<string, unknown>,
    success: (value: { id: number }) => void,
  ) {
    if (busy) return
    wait(true)
    warn('')
    try {
      success(await call<{ id: number }>(op, body, session.token))
    } catch (e) {
      warn((e as Error).message)
    } finally {
      wait(false)
    }
  }
  return { busy, error, perform }
}
function Signal({ busy, error }: { busy: boolean; error: string }) {
  return (
    <div className="hq-signal">
      {busy && (
        <i className="tracer" role="progressbar" aria-label="正在通信" />
      )}
      {error && <div role="alert">{error}</div>}
    </div>
  )
}
function MyNumber({ id }: { id: string }) {
  const [done, mark] = useState(false)
  return (
    <button
      title="复制我的身份号码"
      className="my-number"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(id)
          mark(true)
          setTimeout(() => mark(false), 2000)
        } catch {
          window.prompt('复制我的身份号码', id)
        }
      }}
    >
      {done ? <Check size={15} /> : <Copy size={15} />}
      {done ? '已复制' : id}
    </button>
  )
}
function Conversation({
  session,
  peer,
  reload,
}: {
  session: Session
  peer: Person
  reload: () => void
}) {
  const [draft, write] = useState(''),
    [older, history] = useState<Item[]>([]),
    [more, allow] = useState(true),
    [fetching, fetchMore] = useState(false)
  const [err, warn] = useState('')
  const feed = useFeed<Packet>(session, 'chat', { peer: peer.id }, 2500),
    action = useAction(session)
  const list = feed.data?.list || [],
    end = list.at(-1)?.id,
    box = useRef<HTMLDivElement>(null)
  const timeline = [
    ...older.filter((x) => x.id < (list[0]?.id || Infinity)),
    ...list,
  ]
  useEffect(() => {
    const el = box.current
    if (el) el.scrollTop = el.scrollHeight
  }, [end])
  async function earlier() {
    fetchMore(true)
    warn('')
    try {
      const v = await call<Packet>(
        'chat',
        { peer: peer.id, before: timeline[0].id },
        session.token,
      )
      history([...v.list, ...timeline])
      allow(v.list.length === 60)
    } catch (e) {
      warn((e as Error).message)
    } finally {
      fetchMore(false)
    }
  }
  const { file, picker, clear, reading } = useEnclosure(action.busy)
  function send(e: FormEvent) {
    e.preventDefault()
    if (!reading && (draft.trim() || file))
      action.perform('send', { peer: peer.id, body: draft, file }, () => {
        clear()
        write('')
        feed.reload()
      })
  }
  return (
    <div className="hq-chat">
      <div className="hq-head">
        <strong>{peer.name}</strong>
        <small>{peer.id}</small>
      </div>
      <Sharing session={session} peer={peer} reload={reload} />
      <Signal
        busy={feed.loading || action.busy || fetching}
        error={feed.error || action.error || err}
      />
      <div className="hq-log" ref={box} role="log" aria-label="私信记录">
        {more && list.length === 60 && (
          <button disabled={fetching} onClick={earlier}>
            查看更早消息
          </button>
        )}
        {feed.data && !list.length && (
          <div className="hq-empty">你们已成为同事。发送第一条消息吧。</div>
        )}
        {timeline.map((m) => (
          <div
            className={m.author === session.id ? 'letter mine' : 'letter'}
            key={m.id}
          >
            <small>
              {m.author === session.id ? '我' : peer.name}　{date(m.sent)}
            </small>
            <p>{m.body}</p>
            <Attachment session={session} item={m} />
          </div>
        ))}
      </div>
      <form className="hq-compose" onSubmit={send}>
        {picker}
        <textarea
          disabled={action.busy}
          aria-label="私信内容"
          maxLength={800}
          placeholder="输入消息，Enter 发送，Shift + Enter 换行"
          value={draft}
          onChange={(e) => write(e.target.value)}
          onKeyDown={(e) => {
            if (
              e.key === 'Enter' &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing
            ) {
              e.preventDefault()
              e.currentTarget.form?.requestSubmit()
            }
          }}
        />
        <button
          className="hq-primary"
          disabled={(!file && !draft.trim()) || reading || action.busy}
        >
          <Send size={16} />
          发送
        </button>
      </form>
    </div>
  )
}
export function Colleagues({ session }: { session: Session }) {
  const [number, type] = useState(''),
    [peer, focus] = useState(''),
    [notice, say] = useState('')
  const contacts = useFeed<{ people: Person[] }>(session, 'contacts', {}, 4000),
    action = useAction(session)
  const people = contacts.data?.people || [],
    friends = people.filter((p) => p.accepted),
    pending = people.filter((p) => !p.accepted)
  const current = friends.find((p) => p.id === peer) || friends[0]
  function update(op: string, id: string) {
    say('')
    action.perform(op, { peer: id }, () => {
      if (op === 'invite') {
        type('')
        say('申请已发送，等待对方确认。')
      }
      if (op === 'accept') focus(id)
      contacts.reload()
    })
  }
  return (
    <div className="hq-social">
      <div className="hq-head">
        <strong>我的身份号码</strong>
        <MyNumber id={session.id} />
      </div>
      <form
        className="hq-add"
        onSubmit={(e) => {
          e.preventDefault()
          update('invite', number)
        }}
      >
        <input
          aria-label="同事身份号码"
          maxLength={18}
          placeholder="输入同事的 DB- 身份号码"
          value={number}
          onChange={(e) => {
            say('')
            type(e.target.value.toUpperCase())
          }}
        />
        <button className="hq-primary" disabled={action.busy || !number.trim()}>
          <UserPlus size={17} />
          添加同事
        </button>
      </form>
      <Signal
        busy={contacts.loading || action.busy}
        error={contacts.error || action.error}
      />
      {notice && <small role="status">{notice}</small>}
      {pending.map((p) => (
        <div key={p.id} className="hq-request">
          <strong>{p.name}</strong>
          <small>{p.id}</small>
          {p.sender === session.id ? (
            <small>等待确认</small>
          ) : (
            <button
              disabled={action.busy}
              onClick={() => update('accept', p.id)}
            >
              接受
            </button>
          )}
          <button disabled={action.busy} onClick={() => update('remove', p.id)}>
            {p.sender === session.id ? '撤回申请' : '拒绝'}
          </button>
        </div>
      ))}
      <div className="hq-columns">
        <div className="hq-roster">
          <div>
            <UsersRound size={17} />
            同事通讯录　{friends.length}
          </div>
          {friends.map((p) => (
            <button
              key={p.id}
              aria-pressed={current?.id === p.id}
              onClick={() => focus(p.id)}
            >
              <strong>
                {p.name}
                {!!p.unread && <em>{p.unread}</em>}
              </strong>
              <small>{p.id}</small>
            </button>
          ))}
        </div>
        {current ? (
          <div>
            <Conversation
              session={session}
              peer={current}
              key={current.id}
              reload={contacts.reload}
            />
            <button
              className="unlink"
              onClick={() => {
                if (
                  confirm(
                    '解除与「' +
                      current.name +
                      '」的同事关系？双方将无法继续通信。',
                  )
                )
                  update('remove', current.id)
              }}
            >
              解除同事关系
            </button>
          </div>
        ) : (
          <div className="hq-empty">
            <MessagesSquare size={36} />
            <strong>建立第一条同事专线</strong>
            <span>
              把你的身份号码发给同伴，或输入对方的号码。
              <br />
              对方接受申请后，你们就能在这里私信。
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
function Discussion({
  session,
  thread,
  back,
}: {
  session: Session
  thread: number
  back: () => void
}) {
  const [editing, edit] = useState<Item | null>(null)
  const [reply, write] = useState(''),
    [older, history] = useState<Item[]>([]),
    [more, allow] = useState(true)
  const feed = useFeed<Packet>(session, 'topic', { thread }),
    action = useAction(session)
  const { file, picker, clear, reading } = useEnclosure(action.busy)
  const root = feed.data?.root,
    list = feed.data?.list || []
  const all = [
    ...older.filter((x) => x.id < (list[0]?.id || Infinity)),
    ...list,
  ]
  const box = useRef<HTMLDivElement>(null),
    down = useRef(false)
  useEffect(() => {
    if (down.current && box.current) {
      box.current.scrollTop = box.current.scrollHeight
      down.current = false
    }
  }, [list.at(-1)?.id])
  function entry(m: Item) {
    return (
      <div className="hq-post" key={m.id}>
        <div className="hq-head">
          <strong>{m.name}</strong>
          <small>
            {m.author}　{date(m.sent)}
          </small>
          {m.author === session.id && (
            <button
              aria-label={m.id === thread ? '编辑主题' : '编辑回复'}
              disabled={action.busy}
              onClick={() => edit({ ...m })}
            >
              <PenLine size={15} />
            </button>
          )}
          {m.author === session.id && (
            <button
              aria-label={m.id === thread ? '删除主题' : '删除回复'}
              disabled={action.busy}
              onClick={() => {
                if (
                  confirm(
                    m.id === thread
                      ? '删除主题及全部回复？'
                      : '删除自己的这条回复？',
                  )
                )
                  action.perform('delete', { thread: m.id }, () => {
                    if (m.id === thread) back()
                    else {
                      history(older.filter((r) => r.id !== m.id))
                      feed.reload()
                    }
                  })
              }}
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
        {editing?.id === m.id ? (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const changed = editing
              action.perform(
                'edit',
                { thread: m.id, title: changed.title, body: changed.body },
                () => {
                  history(older.map((v) => (v.id === m.id ? changed : v)))
                  edit(null)
                  feed.reload()
                },
              )
            }}
          >
            {m.id === thread && (
              <input
                aria-label="修改标题"
                maxLength={60}
                required
                value={editing.title}
                onChange={(e) => edit({ ...editing, title: e.target.value })}
              />
            )}
            <textarea
              aria-label="修改正文"
              maxLength={2000}
              required
              value={editing.body}
              onChange={(e) => edit({ ...editing, body: e.target.value })}
            />
            <button type="button" onClick={() => edit(null)}>
              取消
            </button>
            <button
              className="hq-primary"
              disabled={
                action.busy ||
                !editing.body.trim() ||
                (m.id === thread && !editing.title.trim())
              }
            >
              保存修改
            </button>
          </form>
        ) : (
          <>
            {m.title && <h3>{m.title}</h3>}
            <p>{m.body}</p>
            <Attachment session={session} item={m} />
            {m.author !== session.id && (
              <button
                className="clip-link"
                aria-pressed={!!m.clipped}
                disabled={action.busy}
                onClick={() =>
                  action.perform(
                    'clip',
                    { thread: m.id, remove: !!m.clipped },
                    () => {
                      history(
                        older.map((v) =>
                          v.id === m.id
                            ? { ...v, clipped: v.clipped ? 0 : 1 }
                            : v,
                        ),
                      )
                      feed.reload()
                    },
                  )
                }
              >
                <Bookmark
                  size={15}
                  fill={m.clipped ? 'currentColor' : 'none'}
                />
                {m.clipped
                  ? '已收藏至同事启发 · 移除'
                  : '收藏到笔记 · 同事启发'}
              </button>
            )}
          </>
        )}
      </div>
    )
  }
  return (
    <div className="hq-thread">
      <button onClick={back}>返回论坛</button>
      <Signal
        busy={feed.loading || action.busy}
        error={feed.error || action.error}
      />
      {root && (
        <>
          <div ref={box} className="thread-body">
            {entry(root)}
            {more && list.length === 50 && (
              <button
                disabled={action.busy}
                onClick={() =>
                  action.perform(
                    'topic',
                    { thread, before: all[0].id },
                    (v) => {
                      const previous = (v as unknown as Packet).list
                      history([...previous, ...all])
                      allow(previous.length === 50)
                    },
                  )
                }
              >
                查看更早回复
              </button>
            )}
            {all.map(entry)}
            {!all.length && <small>还没有回复，写下你的看法。</small>}
          </div>
          <form
            className="hq-compose"
            onSubmit={(e) => {
              e.preventDefault()
              action.perform('reply', { thread, body: reply, file }, () => {
                clear()
                write('')
                down.current = true
                feed.reload()
              })
            }}
          >
            {picker}
            <textarea
              aria-label="回复内容"
              maxLength={2000}
              placeholder="参与讨论…"
              disabled={action.busy}
              value={reply}
              onChange={(e) => write(e.target.value)}
            />
            <button
              className="hq-primary"
              disabled={action.busy || reading || (!file && !reply.trim())}
            >
              <Send size={16} />
              回复
            </button>
          </form>
        </>
      )}
    </div>
  )
}
function ForumList({
  session,
  open,
}: {
  session: Session
  open: (id: number) => void
}) {
  const [compose, edit] = useState(false),
    [title, head] = useState(''),
    [body, write] = useState(''),
    [pages, move] = useState<number[]>([])
  const before = pages.at(-1)
  const feed = useFeed<Packet>(session, 'forum', { before }, 5000),
    action = useAction(session)
  const list = feed.data?.list || []
  const { file, picker, clear, reading } = useEnclosure(action.busy)
  return (
    <div className="hq-forum">
      <div className="hq-head">
        <strong>内部论坛</strong>
        <small>所有登录学员可见</small>
        <button className="hq-primary" onClick={() => edit(!compose)}>
          {compose ? (
            <>
              <X size={16} />
              收起
            </>
          ) : (
            <>
              <PenLine size={16} />
              发布帖子
            </>
          )}
        </button>
      </div>
      <Signal
        busy={feed.loading || action.busy}
        error={feed.error || action.error}
      />
      {compose && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            action.perform('publish', { title, body, file }, (v) => open(v.id))
          }}
        >
          <input
            required
            aria-label="帖子标题"
            placeholder="主题 · 最多 60 字"
            maxLength={60}
            value={title}
            onChange={(e) => head(e.target.value)}
          />
          <textarea
            aria-label="帖子正文"
            placeholder="分享推理、学习心得或提问。涉及剧情请标注剧透，请勿发布个人隐私。"
            maxLength={2000}
            value={body}
            onChange={(e) => write(e.target.value)}
          />
          {picker}
          <button
            className="hq-primary"
            disabled={
              action.busy || reading || !title.trim() || (!file && !body.trim())
            }
          >
            确认发布
          </button>
        </form>
      )}
      {feed.data && !list.length && !compose && (
        <div className="hq-empty">
          <MessagesSquare size={35} />
          <strong>{before ? '已到最后一页' : '等待第一篇讨论'}</strong>
          {!before && '从一条难以解释的线索，或一道有争议的训练题开始。'}
        </div>
      )}
      <div className="topic-list">
        {list.map((post) => (
          <button key={post.id} onClick={() => open(post.id)}>
            <div>
              <strong>
                {post.asset && <Paperclip size={14} />} {post.title}
              </strong>
              <small>
                {post.name}　{date(post.sent)}
              </small>
            </div>
            <span>
              <MessagesSquare size={16} />
              {post.replies}
            </span>
          </button>
        ))}
      </div>
      {before && (
        <button onClick={() => move(pages.slice(0, -1))}>上一页</button>
      )}
      {list.length === 30 && (
        <button onClick={() => move([...pages, list[list.length - 1].id])}>
          下一页
        </button>
      )}
    </div>
  )
}
export function Forum({ session }: { session: Session }) {
  const [thread, open] = useState(0)
  return thread ? (
    <Discussion session={session} thread={thread} back={() => open(0)} />
  ) : (
    <ForumList session={session} open={open} />
  )
}

function SharedFile({
  session,
  peer,
  bit,
}: {
  session: Session
  peer: Person
  bit: number
}) {
  const volume = bit > 2 ? 619 : 502,
    [chosen, select] = useState('')
  const feed = useFeed<{ volume: number; notes?: string[]; wall?: Wall }>(
    session,
    'readShared',
    { volume, peer: peer.id, kind: bit === 1 || bit === 4 ? 'notes' : 'wall' },
    12000,
  )
  const { notes, wall } = feed.data?.volume === volume ? feed.data : {}
  const card = wall?.cards.find((c) => c.id === chosen)
  return (
    <div className="shared-file">
      <small>
        {volume} 案 · {bit === 1 || bit === 4 ? '线索笔记' : '线索板'}
      </small>
      <Signal busy={feed.loading} error={feed.error} />
      {!feed.error && notes && (
        <div className="hq-log">
          {notes.length ? (
            notes.map((n, i) => <p key={i}>{n}</p>)
          ) : (
            <small>对方还没有写下笔记。</small>
          )}
        </div>
      )}
      {!feed.error && wall && (
        <>
          <div className="shared-board">
            <div className="cork">
              <svg
                className="yarn"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden
              >
                {wall.lines.map((s, i) => (
                  <polyline
                    key={i}
                    points={trail(s, wall.cards)}
                    className={reason(s) ? 'match' : ''}
                  />
                ))}
              </svg>
              {wall.cards.map((c) => (
                <button
                  key={c.id}
                  className={'tacked ' + (c.code ? 'print' : 'memo')}
                  style={
                    {
                      left: c.x + '%',
                      top: c.y + '%',
                      '--lean':
                        ((c.id.charCodeAt(c.id.length - 1) % 7) - 3) * 1.7 +
                        'deg',
                    } as React.CSSProperties
                  }
                  onClick={() => select(c.id)}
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
          <p>
            {card?.code
              ? byCode(card.code).title + '　' + byCode(card.code).body
              : card?.text ||
                (!wall.cards.length
                  ? '板上还没有照片或便签。'
                  : '点击照片或便签查阅内容。')}
          </p>
        </>
      )}
    </div>
  )
}
function Sharing({
  session,
  peer,
  reload,
}: {
  session: Session
  peer: Person
  reload: () => void
}) {
  const [bit, view] = useState(0),
    action = useAction(session)
  const kinds = ['502 笔记', '502 线索板', '619 笔记', '619 线索板']
  useEffect(() => {
    if (bit && !(bit & peer.theirs)) view(0)
  }, [peer.theirs, bit])
  return (
    <div className="sharing">
      <div className="share-actions">
        {kinds.map((kind, i) => (
          <button
            key={kind}
            aria-pressed={bit === 1 << i}
            disabled={!(peer.theirs & (1 << i))}
            onClick={() => view(bit === 1 << i ? 0 : 1 << i)}
          >
            {peer.theirs & (1 << i)
              ? bit === 1 << i
                ? '收起'
                : '查看'
              : '未开放'}
            {kind}
          </button>
        ))}
      </div>
      <details>
        <summary>
          对这位同事开放我的资料　{peer.mine ? '已共享' : '仅自己可见'}
        </summary>
        <small>
          按案卷选择共享范围，含该案已归档笔记和后续更新。取消勾选可随时停止共享。
        </small>
        {kinds.map((kind, i) => (
          <label key={kind}>
            <input
              type="checkbox"
              checked={!!(peer.mine & (1 << i))}
              disabled={action.busy}
              onChange={() =>
                action.perform(
                  'share',
                  { peer: peer.id, mask: peer.mine ^ (1 << i) },
                  reload,
                )
              }
            />
            {kind}
          </label>
        ))}
        <Signal busy={action.busy} error={action.error} />
      </details>
      {!!bit && !!(bit & peer.theirs) && (
        <SharedFile
          key={peer.id + bit}
          session={session}
          peer={peer}
          bit={bit}
        />
      )}
    </div>
  )
}
function FilmLibrary() {
  const [selected, pick] = useState(0),
    [failed, fail] = useState(false)
  const current = clips[selected]
  const film = useFilmSound()
  useEffect(() => () => film(false), [film])
  const clock = (n: number) =>
    Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0')
  return (
    <div className="screening">
      <div className="film-viewer">
        <video
          key={current.file}
          src={'/films/' + current.file}
          poster={'/films/' + current.file.replace('.mp4', '.webp')}
          controls
          playsInline
          preload="none"
          aria-label={current.title}
          onPlay={() => film(true)}
          onPause={() => film(false)}
          onEnded={() => film(false)}
          onError={() => {
            film(false)
            fail(true)
          }}
        />
        {failed && (
          <p role="alert">
            暂时无法加载。
            <a
              href={'/films/' + current.file}
              target="_blank"
              rel="noopener noreferrer"
            >
              单独打开视频
            </a>
          </p>
        )}
        <small>学习视频　/　{clock(current.seconds)}</small>
        <h3>{current.title}</h3>
        <p>{current.summary}</p>
        <div className="film-notice">{current.warning}</div>
      </div>
      <div className="film-list" aria-label="学习视频列表">
        {clips.map((v, i) => (
          <button
            key={v.file}
            aria-pressed={selected === i}
            onClick={(e) => {
              if (selected === i) return
              film(false)
              fail(false)
              pick(i)
              if (window.innerWidth <= 760)
                e.currentTarget
                  .closest('.screening')
                  ?.scrollIntoView({ block: 'start' })
            }}
          >
            <img src={'/films/' + v.file.replace('.mp4', '.webp')} alt="" />
            <span>
              {v.title}
              <small>{clock(v.seconds)}</small>
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
export function Resources() {
  const [video, show] = useState(true)
  const links = [
    [
      '视频 · 央视《今日说法》',
      '国际禁毒日特别策划《上瘾的药片》　2025.06.26',
      'https://tv.cctv.com/2025/06/26/VIDEDFeAafBv3a5PVZKh1Co1250626.shtml',
    ],
    [
      '新闻 · 新华社',
      '国际禁毒日主题宣教活动聚焦青少年药物滥用　2025.06.13',
      'https://www.news.cn/legal/20250613/0d55bdb9d9a240f1aecff3bd3abde666/c.html',
    ],
    ['中国禁毒网', '禁毒动态、宣传教育与专题报道', 'https://www.nncc.org.cn/'],
    [
      '青少年毒品预防教育中心',
      '校园课程、知识竞赛与学习资源',
      'https://www.626-class.com/website/youth',
    ],
    [
      '最高人民法院',
      '涉毒典型案例与裁判要点',
      'https://www.court.gov.cn/zixun/xiangqing/503791.html',
    ],
    [
      '辽宁省卫生健康委',
      '青少年防范伪装毒品与药物滥用',
      'https://wsjk.ln.gov.cn/wsjk/jkln/jkzs/2025062708445836883/index.shtml',
    ],
    [
      '北京市人民政府',
      '呼叫 120 时需要提供哪些信息',
      'https://www.beijing.gov.cn/fuwu/bmfw/jhsyfwzdzx/2021nsjrkr/2021sjrkrjkzs/202107/t20210707_2431055.html',
    ],
    [
      '最高人民检察院',
      '缉毒民警张子权的故事',
      'https://www.spp.gov.cn/spp/zhuanlan/202203/t20220321_549834.shtml',
    ],
  ]
  return (
    <>
      <div className="media-tabs">
        <button aria-pressed={video} onClick={() => show(true)}>
          学习视频　{clips.length}
        </button>
        <button aria-pressed={!video} onClick={() => show(false)}>
          新闻与资料链接
        </button>
      </div>
      {video ? (
        <FilmLibrary />
      ) : (
        <div className="hq-resources">
          {links.map(([title, info, url]) => (
            <a key={url} href={url} target="_blank" rel="noopener noreferrer">
              <strong>{title}</strong>
              <span>{info}</span>
              <small>{new URL(url).hostname}</small>
            </a>
          ))}
        </div>
      )}
    </>
  )
}
