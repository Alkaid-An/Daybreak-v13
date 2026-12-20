import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { createDaybreak } from '../server.mjs'

test('破晓 · 两个学员、献花与寄语、同事私信、论坛附件、重启和视频', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'daybreak-test-'))
  let server, url
  async function start() {
    server = createDaybreak(dir)
    await new Promise((done) => server.listen(0, '127.0.0.1', done))
    url = 'http://127.0.0.1:' + server.address().port
  }
  async function stop() {
    if (server?.listening) await new Promise((done) => server.close(done))
  }
  t.after(async () => {
    await stop()
    await rm(dir, { recursive: true, force: true })
  })
  await start()
  async function api(user, op, params = {}, status = 200) {
    const res = await fetch(url + '/api/save', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-daybreak-session': user?.token || '',
      },
      body: JSON.stringify({ op, ...params }),
    })
    const obj = await res.json()
    assert.equal(res.status, status, op + ' ' + (obj.error || ''))
    return obj
  }
  const pwd = randomUUID()
  const a = await api(null, 'register', {
    login: 'night',
    password: pwd,
    agreed: true,
    name: '晚星',
  })
  const b = await api(null, 'register', {
    login: 'sunrise',
    password: randomUUID(),
    agreed: true,
    name: '朝阳',
  })
  const reviews = [{ id: 69, note: '记住统计口径', last: 1, misses: 1 }]
  await api(a, 'save', {
    data: { ...a.data, flower: true, reviews },
    rev: a.rev,
  })
  await api(
    a,
    'save',
    { data: { ...a.data, reviews: [...reviews, ...reviews] }, rev: 1 },
    400,
  )
  const { reviews: ignored, ...oldClient } = a.data
  await api(a, 'save', { data: { ...oldClient, flower: true }, rev: 1 })
  assert.deepEqual(b.data.reviews, [])
  await api(null, 'tributes', {}, 401)
  await api(a, 'leaveTribute', { body: '白'.repeat(49) }, 400)
  const { id } = await api(a, 'leaveTribute', { body: '致敬无名英雄。' })
  assert.equal((await api(b, 'tributes')).list[0].id, id)
  assert.equal((await api(b, 'tributes', { mine: true })).list.length, 0)
  await api(b, 'editTribute', { thread: id, body: '测试' }, 403)
  await api(b, 'removeTribute', { thread: id }, 403)
  await api(a, 'editTribute', { thread: id, body: '此心光明，此地埋名。' })
  await api(b, 'send', { peer: a.id, body: '你好' }, 403)
  await api(a, 'invite', { peer: b.id })
  await api(b, 'accept', { peer: a.id })
  await api(b, 'send', { peer: a.id, body: '已收到' })
  assert.equal((await api(a, 'chat', { peer: b.id })).list[0].body, '已收到')
  const file = {
    name: '说明.txt',
    content: Buffer.from('测试资料').toString('base64'),
  }
  const post = await api(a, 'publish', { title: '档案', body: '请查收', file })
  await api(b, 'clip', { thread: post.id })
  await stop()
  await start()
  const again = await api(null, 'login', { login: 'night', password: pwd })
  assert.equal(again.data.flower, true)
  assert.deepEqual(again.data.reviews, reviews)
  assert.equal((await api(b, 'tributes')).list[0].body, '此心光明，此地埋名。')
  await api(again, 'removeTribute', { thread: id })
  assert.equal((await api(b, 'tributes')).list.length, 0)
  const asset = (await api(b, 'forum')).list[0].asset
  assert.equal((await api(b, 'download', { asset })).content, file.content)
  assert.equal((await api(b, 'clips')).list[0].title, '档案')
  for (const path of [
    '/server.mjs',
    '/data/daybreak.sqlite',
    '/build/hq.mjs',
    '/lib/hq.ts',
    '/attachments/' + asset,
  ]) {
    assert.equal((await fetch(url + path)).status, 404)
  }
  for (const path of ['/', '/client.css', '/client.js', '/garden.webp']) {
    const r = await fetch(url + path)
    assert.equal(r.status, 200)
    const bytes = await r.arrayBuffer()
    if (path !== '/') assert.ok(bytes.byteLength > 10000)
  }
  const films = JSON.parse(
    await readFile(new URL('../app/clips.json', import.meta.url), 'utf8'),
  )
  assert.equal(films.length, 8)
  for (const film of films) {
    const r = await fetch(url + '/films/' + film.file, {
      headers: { Range: 'bytes=4-7' },
    })
    assert.equal(r.status, 206)
    assert.equal(await r.text(), 'ftyp')
  }
})

import {
  bank,
  draw,
  validAttempt,
  mark,
  grade,
} from '../build/test-lib/question-bank.mjs'
import { sections, entries, sources } from '../build/test-lib/training.mjs'
import { enrichment } from '../build/test-lib/lesson-assets.mjs'

test('9 章、35 节、70 个题干与解析、500 次随机抽题及续答', () => {
  assert.equal(sections.length, 9)
  assert.equal(entries.length, 35)
  assert.equal(entries.length, enrichment.length)
  entries.forEach(([chapter, title, , , ref], i) => {
    assert.ok(
      sections[chapter] && title && sources[ref] && enrichment[i].answer,
    )
  })
  assert.equal(bank.length, 70)
  assert.equal(new Set(bank.map((q) => q[0])).size, 70)
  bank.forEach(([q, options, key, why]) => {
    assert.ok(q && options[key] && why)
    assert.equal(options.length, 3)
    assert.equal(new Set(options).size, 3)
  })
  const all = new Set()
  let prev = []
  for (let run = 0; run < 500; run++) {
    const ids = draw(prev)
    const p = { ids, end: Date.now() + 300000, answers: Array(20).fill(-1) }
    assert.ok(validAttempt(JSON.parse(JSON.stringify(p))))
    assert.ok(!validAttempt({ ...p, ids: Array(20).fill(1) }))
    assert.ok(ids.some((i) => !prev.includes(i)))
    ids.forEach((id) => all.add(id))
    prev = ids
  }
  assert.equal(all.size, 70)
})
test('错题归入、保留批注、手动收录去重及答对移除', () => {
  const entries = mark(mark([], 55), 55)
  assert.equal(entries.length, 1)
  const items = grade(
    entries,
    [2, 3, 4],
    [(bank[2][2] + 1) % 3, -1, bank[4][2]],
  )
  assert.deepEqual(
    items.map((i) => i.id),
    [2, 3, 55],
  )
  items[0].note = '注意题干'
  const again = grade(items, [2, 3], [items[0].last, bank[3][2]])
  assert.equal(again[0].misses, 2)
  assert.equal(again[0].note, '注意题干')
  assert.deepEqual(grade(again, [2], [bank[2][2]]), entries)
})
