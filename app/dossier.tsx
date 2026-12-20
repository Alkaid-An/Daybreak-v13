'use client'
import { useVolume } from './volume-context'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { type Volume, volumes } from './volumes'
import { Inspirations } from './attachments'
import { unlocked619, getCase, type Data } from './record'
import { type Record502 } from './case502'
import { byCode, Print } from './wall'
import { Corners, Turn } from './paper'

// Dates refer to the underlying events. A return visit can uncover an earlier event.
const timeline = [
  ['04.16', 'A03', '冯宇光付款买包，购货单写着楚慈。'],
  ['05.02　19:12', 'A05', '十一秒的电话。冯宇光联系丁当，约谈备考。'],
  ['05.02　19:15', 'E02', '后门交接纸包。冯宇光服下一片，将余片收进衣袋。'],
  ['05.02　19:16', 'B03', '门卡在实验区使用。19:32，值班员和楚慈一起搬资料。'],
  ['05.02　19:27', 'A02', '冯宇光独自走进后厨。未见第二人跟随。'],
  ['05.02　21:30', 'A01', '冷柜内发现冯宇光，门锁未从外部固定。'],
  ['05.03', 'A04', '鉴定发现衣袋余片与死者体内的异常成分相符。'],
  ['05.04', 'B01', '厂内物料长期短缺，起点早于两名实习生到岗。'],
  ['05.08　02:11', 'D03', '刁勇已在仓库门外，早于他声称的 02:30。'],
  ['05.08　02:12', 'D01', '楚慈向导师念出事先约好的书名求助。'],
  ['05.08　03:06', 'D04', '王乐开车出厂。后座的人被挟持，派车单指向佳兴。'],
  ['05.09　12:40', 'C01', '高速残车的车架编号对应厂区车辆。'],
  ['05.10', 'E01', '楚慈获救后指认丁当参与看管。'],
  ['05.10　22:10', 'E03', '同学证词与底单互证，背包原是弥补室友关系的礼物。'],
]
const bios = [
  [
    '丁当',
    'A05',
    '冯宇光最后一通电话的接听人。',
    'E02',
    '她承认在后门递出纸包，留意她对样品的知情程度。',
  ],
  [
    '楚慈',
    'A03',
    '双肩包登记在他名下，是冯宇光的室友。',
    'B03',
    '当晚在实验区，有值班员的证言和门禁记录。',
  ],
  [
    '刁勇',
    'B04',
    '厂区保安主管，在门岗登记单上签了字。',
    'D03',
    '他的说法与值班室校准后的时间相差十九分钟。',
  ],
  ['柳宛秋', 'C02', '登记车主，丁家亲属。名下车辆仍在自家楼下。', '', ''],
  [
    '王乐',
    'D02',
    '厂区电工，领过绝缘手套，车钥匙未按时交回。',
    'D04',
    '装卸口画面显示他开车离厂。',
  ],
  [
    '池瑞',
    'C04',
    '高速勘查检出了他的生物痕迹。',
    'D03',
    '在楚慈求救之前，他已经进入仓库。',
  ],
  ['丁家旺', 'E03', '声称两名实习生积怨很深，须与同学证言核对。', '', ''],
]
const links619 = [
  ['F02', 'G02', '毕业同行'],
  ['F02', 'G01', '同学'],
  ['G01', 'G02', '撮合两人'],
  ['G02', 'J01', '监护与被监护'],
  ['J01', 'J03', '雇佣关系'],
  ['J03', 'H04', '两起枪案待查'],
  ['H02', 'H04', '返程遇袭'],
  ['H02', 'J06', '童年旧事'],
  ['G02', 'J06', '试图获得认可'],
  ['G05', 'I04', '前两组失踪者'],
  ['I04', 'H02', '同在嘉园'],
  ['J01', 'I04', '名册中的滕', 'J02'],
  ['J01', 'G05', '名册中的李', 'J02'],
  ['G05', 'G02', '两案同一地点', 'I03'],
]
const reports = [
  'A01',
  'A03',
  'A04',
  'B03',
  'C01',
  'C02',
  'C03',
  'C04',
  'D03',
  'D04',
  'E04',
]
export function Timeline({
  record: r,
  read,
}: {
  record: Record502
  read: (code: string) => void
}) {
  const volume = useVolume()
  const list = (volume.id === 619 ? volume.timeline : timeline).filter(
    ([, k]) => r.found.includes(k),
  )
  return (
    <div className="chronology">
      <div className="type">{volume.caption}　·　按事件发生时间排列</div>
      <h2>案情时间线</h2>
      <p>只列出已核实的时间节点。点一行，翻回对应的物证。</p>
      {!list.length ? (
        <div className="inkline">先去现场找出第一条带日期的记录。</div>
      ) : (
        list.map(([t, k, detail]) => (
          <button key={k} onClick={() => read(k)}>
            <b>{t}</b>
            <span>{detail}</span>
            <small>{k}</small>
          </button>
        ))
      )}
    </div>
  )
}
export function Folders({
  data,
  select,
}: {
  data: Data
  select: (id: Volume) => void
}) {
  const [lift, take] = useState<Volume | null>(null)
  const takeTimer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(takeTimer.current), [])
  return (
    <div className={'archive-stack twin' + (lift ? ' extracting' : '')}>
      <div className="future-volumes" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <div key={i}>
            <span>封存　/　未解锁</span>
          </div>
        ))}
      </div>
      {([502, 619] as const).map((id) => {
        const r = getCase(data, id),
          locked = id === 619 && !unlocked619(data)
        return (
          <button
            key={id}
            className={
              'case-jacket active-case jacket' +
              id +
              (locked ? ' sealed' : '') +
              (lift === id ? ' lifted' : '')
            }
            aria-label={
              '选取 ' + id + ' 案' + (locked ? '，完成 502 案后解锁' : '')
            }
            disabled={locked || !!lift}
            onClick={() => {
              take(id)
              takeTimer.current = window.setTimeout(
                () => select(id),
                matchMedia('(prefers-reduced-motion: reduce)').matches
                  ? 0
                  : 650,
              )
            }}
          >
            <span className="label502">
              <small>建宁 · 刑事案卷</small>
              <strong>{id}</strong>
              {volumes[id].title}
            </span>
            <i>
              {locked
                ? '未解锁'
                : r.closed
                  ? '已归档'
                  : r.found.length
                    ? '调查中'
                    : '待查阅'}
            </i>
            {locked && <b>完成 502 案后解锁</b>}
            {r.closed && <b>查阅结案报告</b>}
          </button>
        )
      })}
    </div>
  )
}
export function IndexBook({
  record: r,
  first,
  pin,
  wall,
  timeline: order,
  solve,
  children,
}: {
  record: Record502
  first: number
  pin: (s: string) => void
  wall: () => void
  timeline: () => void
  solve: () => void
  children: ReactNode
}) {
  const [[tab, dir], change] = useState([first, 0]),
    [current, pick] = useState(''),
    [group, filter] = useState(-1)
  const volume = useVolume(),
    { clues, visits, caption } = volume
  const labels = [
    r.closed ? '归档批注' : '线索批注',
    '照片物证',
    '嫌疑人关系',
    '痕检报告',
    '同事启发',
  ]
  function to(i: number, manual = false) {
    if (i === tab) return
    change([i, manual ? 2 : i > tab ? 1 : -1])
    pick('')
    filter(-1)
  }
  const photos = r.found
      .map(byCode)
      .filter((c) => group < 0 || c.step === group),
    people = (volume.id === 619 ? volume.bios : bios).filter(([, id]) =>
      r.found.includes(id),
    )
  const ids =
    tab === 1
      ? photos.map((c) => c.code)
      : tab === 2
        ? people.map((b) => b[1])
        : (volume.id === 619 ? volume.reports : reports).filter((c) =>
            r.found.includes(c),
          )
  const code = ids.includes(current) ? current : ids[0],
    item = code ? byCode(code) : null,
    person = people.find((b) => b[1] === code)
  const selected = r.wall.cards.find((c) => c.code === code)
  return (
    <div className="indexed">
      <div style={{ display: tab === 0 ? 'block' : 'none' }}>{children}</div>
      {tab === 4 && <Inspirations />}
      {tab !== 0 && tab !== 4 && (
        <div className="notes-layout divided">
          <div className="book-list">
            <div className="type">刑侦支队　/　{caption}</div>
            <h2>
              {labels[tab]}{' '}
              <small>
                共 {ids.length} {tab === 2 ? '人' : '份'}
              </small>
            </h2>
            {tab === 1 && (
              <select
                aria-label="按现场筛选"
                value={group}
                onChange={(e) => filter(Number(e.target.value))}
              >
                <option value={-1}>所有现场</option>
                {visits.map((v, i) => (
                  <option key={i} value={i}>
                    {v.place}
                  </option>
                ))}
              </select>
            )}
            {tab === 2 && <small>关联人员也列在这里。入册不代表涉案。</small>}
            <div className={tab === 1 ? 'contact-sheet' : 'list-sheet'}>
              {ids.map((id) => (
                <button
                  key={id}
                  aria-pressed={code === id}
                  onClick={() => pick(id)}
                  aria-label={
                    '查阅 ' +
                    id +
                    ' ' +
                    (tab === 2
                      ? people.find((p) => p[1] === id)?.[0]
                      : byCode(id).title)
                  }
                >
                  {tab === 1 ? (
                    <Print code={id} />
                  ) : tab === 2 ? (
                    people.find((b) => b[1] === id)?.[0]
                  ) : (
                    id + '　' + byCode(id).title
                  )}
                </button>
              ))}
            </div>
            {!ids.length && (
              <p className="inkline">
                此页尚无记录。找到相关物证后会自动夹进来。
              </p>
            )}
          </div>
          <div className="open-print">
            {item ? (
              <>
                <div className="type">
                  {item.code}　/　{item.kind}
                </div>
                {tab === 2 && volume.id === 619 && person ? (
                  <div className="linktree">
                    <b>{person[0]}</b>
                    {links619.map(([a, b, relation, requires]) => {
                      if (
                        (a !== code && b !== code) ||
                        (requires && !r.found.includes(requires))
                      )
                        return null
                      const peer = people.find(
                        (p) => p[1] === (code === a ? b : a),
                      )
                      return peer ? (
                        <button key={a + b} onClick={() => pick(peer[1])}>
                          <span>{relation}</span>
                          {peer[0]}
                        </button>
                      ) : null
                    })}
                  </div>
                ) : (
                  <div className="print">
                    <Print code={item.code} />
                  </div>
                )}
                {tab === 2 && person ? (
                  <>
                    {volume.id !== 619 && <h3>{person[0]}</h3>}
                    <p>
                      {person[2]}
                      {r.found.includes(person[3]) && person[4]}
                    </p>
                  </>
                ) : (
                  <p>{item.body}</p>
                )}
                {!r.closed && (
                  <button className="red-btn" onClick={() => pin(item.code)}>
                    {selected ? '重新摆放照片' : '拿去张贴'}
                  </button>
                )}
              </>
            ) : (
              <div className="inkline">
                “把你看到的和你猜到的分两栏写。”
                <br />
                　　严峫
              </div>
            )}
          </div>
        </div>
      )}
      <div className="tabs502">
        {labels.map((s, i) => (
          <button key={s} aria-pressed={i === tab} onClick={() => to(i)}>
            {s}
          </button>
        ))}
      </div>
      <div className="bookmarks">
        <button onClick={wall}>线索板</button>
        <button onClick={order}>时间线</button>
        {r.found.length === clues.length && (
          <button onClick={solve}>
            {r.closed ? '结案报告' : '指认嫌疑人'}
          </button>
        )}
      </div>
      {dir !== 2 && (
        <Turn
          key={tab}
          kind={dir ? 'file' : 'book'}
          single={!!dir}
          reverse={dir < 0}
        />
      )}
      <Corners
        kind="book"
        heading={labels[tab]}
        left={tab ? () => to(tab - 1, true) : undefined}
        right={tab < labels.length - 1 ? () => to(tab + 1, true) : undefined}
      />
    </div>
  )
}
