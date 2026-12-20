'use client'
import { useEffect, useRef, useState } from 'react'
import { Camera, Check, Copy, PenLine, Upload, X } from 'lucide-react'
import { Insignia } from './entry'
import { unlocked619, rankOf, validPortrait, type Data } from './record'

type Props = {
  id: string
  data: Data
  status: string
  save: (patch: Partial<Data>) => void
  close: () => void
  visit: (i: number) => void
}

async function preparePhoto(file: File) {
  if (
    !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
    file.size > 10 * 1024 * 1024
  )
    throw Error('请选择 10 MB 以内的 JPG、PNG 或 WebP 图片。')
  const source = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    canvas.width = 360
    canvas.height = 480
    const ctx = canvas.getContext('2d')!
    const w = Math.min(source.width, source.height * 0.75),
      h = w / 0.75
    ctx.fillStyle = '#eeeade'
    ctx.fillRect(0, 0, 360, 480)
    ctx.drawImage(
      source,
      (source.width - w) / 2,
      (source.height - h) / 2,
      w,
      h,
      0,
      0,
      360,
      480,
    )
    for (const quality of [0.86, 0.72, 0.55]) {
      const image = canvas.toDataURL('image/jpeg', quality)
      if (validPortrait(image)) return image
    }
    throw Error('图片无法压缩，请换一张。')
  } finally {
    source.close()
  }
}
function portraitStyle(value: string) {
  return value.length > 1
    ? { backgroundImage: 'url(' + value + ')', backgroundSize: 'cover' }
    : {
        backgroundImage: 'url(/officers.webp)',
        backgroundPosition:
          (Number(value) % 2 ? '100%' : '0') +
          ' ' +
          (Number(value) > 1 ? '100%' : '0'),
      }
}
function Band({
  label,
  en,
  children,
}: {
  label: string
  en: string
  children?: React.ReactNode
}) {
  return (
    <div className="pf-band">
      <h2>{label}</h2>
      <span>{en}</span>
      {children}
    </div>
  )
}
export function Results({ data }: { data: Data }) {
  const rows = [
    ['502 实战', data.case502.best, 5],
    ['619 实战', data.case619.best, 5],
    ['通识练习', data.practiceBest, 15],
    ['综合考核', data.testBest, 20],
  ] as const
  return (
    <div className="pf-results">
      <div>
        <span>禁毒知识库</span>
        <span>最佳成绩</span>
        <span>正确率</span>
      </div>
      {rows.map(([title, score, total]) => {
        const pct = score < 0 ? null : Math.round((1000 * score) / total) / 10
        return (
          <div key={title}>
            <strong>{title}</strong>
            <span>
              {score < 0
                ? title === '619 实战' && !unlocked619(data)
                  ? '未解锁'
                  : '未训练'
                : score +
                  ' / ' +
                  total +
                  (total === 20 ? ' · ' + score * 5 + ' 分' : '')}
            </span>
            <span>
              <i>
                <u style={{ width: (pct ?? 0) + '%' }} />
              </i>
              {pct === null ? '—' : pct + '%'}
            </span>
          </div>
        )
      })}
    </div>
  )
}
export function PersonnelFile({ id, data, status, save, close, visit }: Props) {
  const [copied, mark] = useState(false)
  const [editing, edit] = useState(false),
    [alias, rename] = useState(data.name),
    [pledge, write] = useState(data.pledge)
  const [photo, select] = useState(data.portrait),
    [busy, setBusy] = useState(false),
    [error, warn] = useState('')
  const picker = useRef<HTMLInputElement>(null),
    nameField = useRef<HTMLInputElement>(null)
  const promoted = rankOf(data) === '正式警员'
  useEffect(() => {
    if (copied) {
      const t = setTimeout(() => mark(false), 1800)
      return () => clearTimeout(t)
    }
  }, [copied])
  function begin(focusName = false) {
    rename(data.name)
    write(data.pledge)
    select(data.portrait)
    warn('')
    edit(true)
    if (focusName) requestAnimationFrame(() => nameField.current?.focus())
  }
  async function upload(file?: File) {
    if (!file) return
    setBusy(true)
    warn('')
    try {
      select(await preparePhoto(file))
    } catch (e) {
      warn(
        e instanceof Error && e.name === 'Error'
          ? e.message
          : '读图失败，请换一张图片。',
      )
    } finally {
      setBusy(false)
    }
  }
  const name = editing ? alias : data.name
  const chosen = editing ? photo : data.portrait
  return (
    <article className="pf">
      <section className="folio-left">
        <div className="pf-head">
          <Insignia />
          <div className="pf-logo">
            破晓<span>建宁 · 刑侦支队</span>
          </div>
          <div className="pf-title">
            <span>PERSONNEL FILE</span>
            <h1>个人档案</h1>
          </div>
          <button aria-label="关闭个人档案" onClick={close}>
            <X size={21} />
          </button>
        </div>
        <div className="pf-rule" />
        {status === '保存中' && (
          <div className="tracer" role="progressbar" aria-label="同步档案" />
        )}
        <div className="pf-bio">
          <button
            className="pf-photo"
            style={portraitStyle(chosen)}
            aria-label="更换证件照"
            onClick={() => {
              if (!editing) begin()
              requestAnimationFrame(() =>
                document
                  .querySelector<HTMLButtonElement>('.pf-choices button')
                  ?.focus(),
              )
            }}
          >
            <span>
              <Camera size={15} />
              更换证件照
            </span>
          </button>
          <div className="pf-fields">
            <div className="pf-cap" />
            <div className="pf-pair">
              <div>
                <div className="pf-key">
                  代号 <span>CODE NAME</span>
                </div>
                {editing ? (
                  <input
                    aria-label="代号"
                    ref={nameField}
                    maxLength={14}
                    value={alias}
                    onChange={(e) => rename(e.target.value)}
                    placeholder="填写代号"
                  />
                ) : (
                  <strong>{data.name}</strong>
                )}
              </div>
              <div>
                <div className="pf-key">
                  称号 <span>RANK</span>
                </div>
                <strong>{rankOf(data)}</strong>
              </div>
            </div>
            <div className="pf-pair">
              <div>
                <div className="pf-key">
                  虚拟身份号码 <span>ID</span>
                </div>
                <div className="pf-number">
                  <code>{id || '暂不可用'}</code>
                  {id.startsWith('DB-') && (
                    <button
                      aria-label={copied ? '已复制' : '复制身份号码'}
                      title={copied ? '已复制' : '复制身份号码'}
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(id)
                          mark(true)
                        } catch {
                          const r = document.createRange()
                          r.selectNodeContents(
                            document.querySelector('.pf-number code')!,
                          )
                          window.getSelection()?.removeAllRanges()
                          window.getSelection()?.addRange(r)
                        }
                      }}
                    >
                      {copied ? <Check size={16} /> : <Copy size={15} />}
                    </button>
                  )}
                </div>
              </div>
              <div className="pf-unit">
                <div className="pf-key">
                  所属单位 <span>UNIT</span>
                </div>
                <strong>建宁刑侦支队</strong>
              </div>
            </div>
            <div className="pf-brief">
              <span>{promoted ? '已通过案件考核' : '完成 502 案后转正'}</span>
              {!editing && (
                <button
                  className="pf-dark"
                  disabled={status === '载入中'}
                  onClick={() => begin(true)}
                >
                  <PenLine size={15} />
                  编辑档案
                </button>
              )}
            </div>
          </div>
        </div>
        {editing && (
          <div className="pf-options">
            <div className="pf-choices">
              {['0', '1', '2', '3'].map((v, i) => (
                <button
                  key={v}
                  aria-label={'头像 ' + (i + 1)}
                  aria-pressed={v === photo}
                  style={portraitStyle(v)}
                  disabled={busy}
                  onClick={() => {
                    select(v)
                    warn('')
                  }}
                />
              ))}
              <input
                type="file"
                ref={picker}
                hidden
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  upload(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
              <button
                className="pf-upload"
                disabled={busy}
                onClick={() => picker.current?.click()}
              >
                <Upload size={16} />
                {busy ? '处理中' : '本地上传'}
              </button>
            </div>
            <div>
              上传图片将居中裁切为 3∶4，保存后随档案同步。建议使用虚拟头像。
            </div>
            {error && <div role="alert">{error}</div>}
          </div>
        )}
        <Band label="入队宣言" en="PERSONAL PLEDGE" />
        <div className="pf-pledge">
          {editing ? (
            <>
              <textarea
                aria-label="入队宣言"
                maxLength={120}
                placeholder="写下你选择加入的理由…"
                value={pledge}
                onChange={(e) => write(e.target.value)}
              />
              <div className="pf-actions">
                <span>
                  {!alias.trim() ? '代号不能为空' : pledge.length + ' / 120'}
                </span>
                <button disabled={busy} onClick={() => edit(false)}>
                  取消
                </button>
                <button
                  className="pf-dark"
                  disabled={!alias.trim() || busy || status === '载入中'}
                  onClick={() => {
                    save({
                      name: alias.trim(),
                      pledge: pledge.trim(),
                      portrait: photo,
                    })
                    edit(false)
                  }}
                >
                  <Check size={16} />
                  保存档案
                </button>
              </div>
            </>
          ) : data.pledge ? (
            <div>{data.pledge}</div>
          ) : (
            <button
              className="pf-write"
              onClick={() => {
                begin()
                requestAnimationFrame(() =>
                  document
                    .querySelector<HTMLTextAreaElement>('.pf textarea')
                    ?.focus(),
                )
              }}
            >
              <PenLine size={16} />
              写下我的入队宣言
            </button>
          )}
        </div>
      </section>
      <section className="folio-right">
        <div className="pf-mementos">
          <button
            disabled={editing}
            onClick={() => visit(2)}
            aria-label="查看案件档案"
          >
            <img src="/ktv.webp" alt="五〇二案现场" />
            502　{data.case502.closed ? '已归档' : '不夜宫'}
          </button>
          <button
            disabled={editing || !unlocked619(data)}
            onClick={() => visit(2)}
            aria-label="前往案卷选择"
          >
            <img
              src={unlocked619(data) ? '/619/camp.webp' : '/desk.webp'}
              alt={unlocked619(data) ? '天纵山' : '案卷桌'}
            />
            619　
            {data.case619.closed
              ? '已归档'
              : unlocked619(data)
                ? '天纵山'
                : '未解锁'}
          </button>
          <div className="pf-seal" aria-hidden="true">
            建宁
            <br />
            刑侦支队
          </div>
        </div>
        <Band label="个人成绩" en="TRAINING RECORD">
          {!editing && <button onClick={() => visit(1)}>前往训练</button>}
        </Band>
        <Results data={data} />
        <div className="pf-tail">
          <div>
            <div className="pf-extra">
              {!editing ? (
                <button onClick={() => visit(2)}>
                  已归档{' '}
                  {Number(data.case502.closed) + Number(data.case619.closed)} /
                  2 案
                </button>
              ) : null}
              <span>笔记 {data.notes.length + data.notes619.length} 条</span>
              {data.best >= 0 && <span>旧案训练 {data.best} / 3</span>}
            </div>
            {(Math.max(data.case502.best, data.case619.best) === 5 ||
              data.best === 3) && (
              <div className="pf-awards">
                {Math.max(data.case502.best, data.case619.best) === 5 &&
                  '★ 识毒先锋　'}
                {data.best === 3 && '★ 防范先锋'}
              </div>
            )}
          </div>
          <div className="pf-sign">
            警员签名 <em>{name.trim() || '—'}</em>
          </div>
        </div>
        <div className="pf-bottom">
          <span role="status">{status}</span>
          　身份号码可用于添加同事。修改代号不会更改登录账号。
        </div>
      </section>
    </article>
  )
}
