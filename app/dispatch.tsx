'use client'
import { Colleagues, Forum, Resources } from './exchange'
import type { Session } from './network'
import { useState } from 'react'
import { SectionLoad } from './section-load'
const channels = ['值班简报', '同事消息', '内部论坛', '新闻资料']
import { Radio, MapPinned, FileText } from 'lucide-react'
import { volumes, type Volume } from './volumes'
import { unlocked619, getCase } from './record'
import type { Data } from './record'

export function Dispatch({
  session,
  data,
  archive,
  board,
}: {
  session: Session | null
  data: Data
  archive: () => void
  board: (id: Volume) => void
}) {
  const [id, tune] = useState<Volume>(data.active)
  const { visits, clues, available, minutes, short, title } = volumes[id]
  const r = getCase(data, id),
    stage = available(r),
    full = r.found.length === clues.length
  const [focused, locate] = useState(
      full ? 4 : visits.findIndex((v, i) => minutes(r, i) !== v.items.length),
    ),
    [tab, choose] = useState(0)
  const v = visits[focused],
    hits = clues.filter((c) => c.step === focused && r.found.includes(c.code))
  return (
    <div className="intel6">
      {tab !== 0 && (session || tab === 3) && (
        <SectionLoad key={tab} label={channels[tab]} selector=".intel6" />
      )}
      <div className="intel-tabs">
        {channels.map((t, i) => (
          <button key={t} aria-pressed={tab === i} onClick={() => choose(i)}>
            {i === 0 && <Radio size={17} />}
            {t}
          </button>
        ))}
        <small>建宁 · 模拟专线</small>
      </div>
      {!session && (tab === 1 || tab === 2) ? (
        <div className="hq-empty">
          <Radio size={32} />
          <strong>临时办公室 · 未接入联机频道</strong>
          退出试玩并登录后，可使用同事消息与内部论坛。
        </div>
      ) : tab === 1 && session ? (
        <Colleagues session={session} />
      ) : tab === 2 && session ? (
        <Forum session={session} />
      ) : tab === 3 ? (
        <Resources />
      ) : (
        <>
          <div className="casefreq">
            {([502, 619] as const).map((n) => (
              <button
                key={n}
                disabled={n === 619 && !unlocked619(data)}
                aria-pressed={id === n}
                onClick={() => {
                  const record = getCase(data, n),
                    v = volumes[n],
                    i = v.visits.findIndex(
                      (site, k) => v.minutes(record, k) < site.items.length,
                    )
                  tune(n)
                  locate(i < 0 ? 4 : i)
                }}
              >
                卷宗 / {n}
                {n === 619 && !unlocked619(data) && ' · 未解锁'}
              </button>
            ))}
            <span className="raster" aria-hidden="true">
              {[
                4, 9, 6, 17, 8, 28, 12, 7, 4, 11, 20, 9, 6, 12, 4, 9, 5, 17, 7,
                4, 12, 8,
              ].map((h, i) => (
                <i
                  key={i}
                  style={{ height: h, animationDelay: -i * 0.18 + 's' }}
                />
              ))}
            </span>
          </div>
          <div className="intel-heading">
            <h2>
              {id}　{title}
            </h2>
            <span>
              {r.closed ? '已归档' : full ? '待复核' : '调查中'}　
              {r.found.length} / {clues.length}
            </span>
          </div>
          <div className="intel-brief">
            <div className="intel-pic">
              <img src={'/' + v.image + '.webp'} alt={v.place} />
              <small>CAM　0{focused + 1}　 /　 现场资料</small>
            </div>
            <div>
              <small>严峫　/　{v.date}</small>
              <h3>{v.place}</h3>
              <p>
                {r.closed && focused === 4
                  ? '本案已经归档。上游线索仍需独立核实，保留原始记录。'
                  : hits.length === v.items.length
                    ? v.handover
                    : v.brief}
              </p>
              <small>已收材料</small>
              <p>
                {hits.map((c) => c.title).join('、') || '暂无，等待现场回传。'}
              </p>
            </div>
          </div>
          <div className="signals">
            {visits.map((s, i) => (
              <button
                key={i}
                aria-pressed={i === focused}
                disabled={i > stage}
                onClick={() => locate(i)}
              >
                <b>0{i + 1}</b>
                {i > stage ? '待核查' : short[i]}
                <small>
                  {i > stage ? '—' : minutes(r, i) + ' / ' + s.items.length}
                </small>
              </button>
            ))}
          </div>
          <div className="intel-actions">
            <small>勘查进度</small>
            <div className="sweep" aria-hidden="true">
              {clues.map((c) => (
                <i
                  key={c.code}
                  className={r.found.includes(c.code) ? 'hit' : ''}
                />
              ))}
            </div>
            <button onClick={() => board(id)}>
              <MapPinned size={17} />
              线索板
            </button>
            <button onClick={archive}>
              <FileText size={17} />
              调阅档案
            </button>
          </div>
        </>
      )}
    </div>
  )
}
