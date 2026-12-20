'use client'
import { createContext, useContext, useState, useEffect, useRef } from 'react'
import { Paperclip, Download, Bookmark, Trash2 } from 'lucide-react'
import { call, type Session } from './network'
export const Reader = createContext<Session | null>(null)
export type Attached = { asset?: string; filename?: string }
type Clip = Attached & {
  name: string
  title: string
  body: string
  saved: number
  post: number
}
type Upload = { name: string; content: string }
export function useEnclosure(busy: boolean) {
  const [file, select] = useState<Upload>(),
    [error, warn] = useState(''),
    [reading, wait] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  function clear() {
    select(undefined)
    warn('')
  }
  function choose(f?: File) {
    if (!f) return
    clear()
    if (
      !f.size ||
      f.size > 1048576 ||
      f.name.length > 100 ||
      !/\.(jpe?g|png|webp|txt|pdf)$/i.test(f.name)
    ) {
      warn(
        '请选择 1 MB 以内的 JPG、PNG、WebP、PDF 或 TXT，文件名不超过 100 字。',
      )
      return
    }
    const reader = new FileReader()
    wait(true)
    reader.onload = () =>
      select({ name: f.name, content: String(reader.result).split(',')[1] })
    reader.onerror = () => warn('读取失败，请重新选择文件。')
    reader.onloadend = () => wait(false)
    reader.readAsDataURL(f)
  }
  const picker = (
    <div className="enclose">
      <input
        hidden
        type="file"
        accept=".jpg,.jpeg,.png,.webp,.pdf,.txt"
        ref={input}
        onChange={(e) => {
          choose(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      <button
        type="button"
        disabled={busy || reading}
        title="JPG / PNG / WebP / PDF / TXT，限 1 MB"
        onClick={() => input.current?.click()}
      >
        <Paperclip size={16} />
        {reading ? '正在读取' : file ? file.name : '添加附件 · ≤1 MB'}
      </button>
      {file && (
        <button type="button" disabled={busy} onClick={clear}>
          移除
        </button>
      )}
      {error && <small role="alert">{error}</small>}
    </div>
  )
  return { file, picker, clear, reading }
}
export function Attachment({
  item,
  session,
}: {
  item: Attached
  session: Session
}) {
  const [url, set] = useState(''),
    [error, warn] = useState(''),
    [busy, wait] = useState(false),
    [picture, image] = useState(false)
  const active = useRef(true)
  useEffect(() => {
    active.current = true
    return () => {
      active.current = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [url])
  if (!item.asset) return null
  async function load() {
    warn('')
    wait(true)
    try {
      const { content, mime } = await call<{ mime: string; content: string }>(
        'download',
        { asset: item.asset },
        session.token,
      )
      if (!active.current) return
      const file = new Blob(
        [Uint8Array.from(atob(content), (x) => x.charCodeAt(0))],
        { type: mime },
      )
      image(mime.startsWith('image/'))
      set(URL.createObjectURL(file))
    } catch (e) {
      warn((e as Error).message)
    } finally {
      wait(false)
    }
  }
  return (
    <div className="attached">
      {url ? (
        <>
          {picture && <img src={url} alt={item.filename} />}
          <a href={url} download={item.filename}>
            <Download size={16} />
            保存 {item.filename}
          </a>
          <button onClick={() => set('')}>收起</button>
        </>
      ) : (
        <button disabled={busy} onClick={load}>
          <Paperclip size={16} />
          {busy ? '正在读取…' : item.filename}
        </button>
      )}
      {error && <small role="alert">{error}</small>}
    </div>
  )
}
export function Inspirations() {
  const session = useContext(Reader),
    [clips, set] = useState<Clip[]>(),
    [post, focus] = useState(0),
    [error, warn] = useState(''),
    [busy, wait] = useState(false),
    [tick, refresh] = useState(0)
  useEffect(() => {
    let stale = false
    if (session)
      call<{ list: Clip[] }>('clips', {}, session.token)
        .then((v) => {
          if (!stale) set(v.list)
        })
        .catch((e) => {
          if (!stale) warn(e.message)
        })
    return () => {
      stale = true
    }
  }, [session, tick])
  const current = clips?.find((c) => c.post === post) || clips?.[0]
  async function remove() {
    if (!current || !session || !confirm('从「同事启发」移除这条摘录？')) return
    warn('')
    wait(true)
    try {
      await call('clip', { thread: current.post, remove: true }, session.token)
      set(clips?.filter((c) => c.post !== current.post))
    } catch (e) {
      warn((e as Error).message)
    } finally {
      wait(false)
    }
  }
  return (
    <div className="notes-layout divided">
      <div className="book-list">
        <div className="type">内部论坛　/　仅自己可见</div>
        <h2>
          同事启发 <small>{clips?.length || 0} 条</small>
        </h2>
        <div className="list-sheet">
          {clips?.map((c) => (
            <button
              key={c.post}
              aria-pressed={current?.post === c.post}
              onClick={() => focus(c.post)}
            >
              <Bookmark size={15} /> {c.title} · {c.name}
            </button>
          ))}
        </div>
        {error ? (
          <p role="alert">
            {error}
            <button
              onClick={() => {
                warn('')
                refresh(tick + 1)
              }}
            >
              重试
            </button>
          </p>
        ) : !session ? (
          <p>试玩时无法收藏，登录后即可使用。</p>
        ) : !clips ? (
          <p>正在翻找摘录…</p>
        ) : !clips.length ? (
          <p>暂无摘录。到「前线情报」的内部论坛，收藏其他学员的帖子或回复。</p>
        ) : null}
      </div>
      <div className="book-index clipping">
        {current && session ? (
          <div key={current.post}>
            <small>
              {current.name}　·　
              {new Date(current.saved).toLocaleDateString('zh-CN')} 摘录
            </small>
            <h3>{current.title}</h3>
            <p>{current.body}</p>
            <Attachment session={session} item={current} />
            <button disabled={busy} onClick={remove}>
              <Trash2 size={15} /> 移除收藏
            </button>
          </div>
        ) : (
          <div className="inkline">
            “把别人的推断写在一旁，回到现场，看看有哪些证据支持它。”
          </div>
        )}
      </div>
    </div>
  )
}
