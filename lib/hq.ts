import {
  randomBytes,
  scryptSync,
  timingSafeEqual,
  createHash,
} from 'node:crypto'
import {
  unlocked619,
  started619,
  getCase,
  getNotes,
  init,
  normalize,
  validate,
  type Data,
} from '../app/record'
const hash = (v: string) => createHash('sha256').update(v).digest('hex')
const random = (n: number) => randomBytes(n).toString('hex')
const derive = (password: string, salt: string) =>
  scryptSync(password, salt, 32, { N: 16384, r: 8, p: 5 })
const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
const json = (value: unknown, status = 200) =>
  Response.json(value, { status, headers: { 'Cache-Control': 'no-store' } })
const fail = (error: string, status = 400) => json({ error }, status)
type Account = {
  id: string
  name: string
  verifier: string
  salt: string
  access: string
  payload: string
  rev: number
}
const validID = (id: string) => /^DB-[A-F0-9]{12}$/.test(id)
export async function handleHQ(
  req: Request,
  db: D1Database,
  bucket?: R2Bucket,
) {
  if (!req.headers.get('content-type')?.includes('application/json'))
    return fail('无效的请求')
  const raw = await req.text()
  if (raw.length > 1420000) return fail('内容过长')
  let b
  try {
    b = JSON.parse(raw)
  } catch {
    return fail('无法读取请求')
  }
  if (!b || typeof b.op !== 'string')
    return fail('请刷新页面，使用新版登录', 401)
  const op = b.op,
    now = Date.now()
  const sql = (q: string, ...args: (string | number)[]) =>
    db.prepare(q).bind(...args)
  const rows = async (q: string, ...args: (string | number)[]) =>
    (await sql(q, ...args).all()).results
  const audience = hash(req.headers.get('oai-authenticated-user-id') || 'local')
  async function allowed(key: string, limit: number, ms: number) {
    const count = await sql(
      'INSERT INTO gates (key,since,hits) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN since<? THEN 1 ELSE hits+1 END,since=CASE WHEN since<? THEN ? ELSE since END RETURNING hits',
      key,
      now,
      now - ms,
      now - ms,
      now,
    ).first<number>('hits')
    return count !== null && count <= limit
  }
  if (op === 'register' || op === 'login') {
    const login = text(b.login).toLowerCase(),
      pass = b.password,
      name = text(b.name)
    if (!/^[a-z0-9_]{3,24}$/.test(login))
      return fail('账号需为 3 至 24 位字母、数字或下划线')
    if (
      typeof pass !== 'string' ||
      pass.length < 8 ||
      pass.length > 128 ||
      !pass.trim()
    )
      return fail('请使用 8 至 128 位密码')
    if (
      !(await allowed(
        'gate:' +
          audience +
          ':' +
          hash(req.headers.get('cf-connecting-ip') || ''),
        30,
        60000,
      )) ||
      !(await allowed('account:' + hash(login), 10, 60000))
    )
      return fail('尝试过于频繁，请稍后再试', 429)
    let user = await sql(
      'SELECT * FROM officers WHERE login=?',
      login,
    ).first<Account>()
    if (op === 'register') {
      if (!name || name.length > 14 || b.agreed !== true)
        return fail('请填写代号并确认模拟系统使用约定')
      if (user) return fail('该账号已注册，请更换或直接登录', 409)
      let data: Data = { ...init, name },
        id = 'DB-' + random(6).toUpperCase()
      if (b.legacy) {
        if (!/^[0-9a-f]{48}$/.test(text(b.legacy)))
          return fail('旧档案标识无效')
        const old = await sql(
          'SELECT payload FROM saves WHERE key=?',
          b.legacy,
        ).first<string>('payload')
        const prior = b.backup || (old && JSON.parse(old))
        if (!prior || !validate(prior))
          return fail('旧档案无法读取，请检查后重试或取消导入')
        data = normalize({ ...prior, name })
        id =
          'DB-' +
          hash('daybreak:personnel:v1:' + b.legacy)
            .slice(0, 12)
            .toUpperCase()
      }
      const salt = random(16),
        verifier = derive(pass, salt).toString('hex')
      const created = await sql(
        'INSERT OR IGNORE INTO officers(id,login,name,salt,verifier,access,payload) VALUES(?,?,?,?,?,?,?)',
        id,
        login,
        name,
        salt,
        verifier,
        'student',
        JSON.stringify(data),
      ).run()
      if (!created.meta.changes)
        return fail('账号已存在或旧档案已经绑定，请直接登录', 409)
      user = {
        id,
        name,
        salt,
        verifier,
        access: 'student',
        payload: JSON.stringify(data),
        rev: 0,
      }
    } else {
      const test = derive(pass, user?.salt ?? random(16))
      if (!user || !timingSafeEqual(test, Buffer.from(user.verifier, 'hex')))
        return fail('账号或密码不正确，请使用注册账号而非警员代号', 400)
    }
    if (user.access !== 'student') return fail('该账号暂无访问权限', 403)
    const token = random(32)
    await db.batch([
      sql('DELETE FROM shifts WHERE expires<=?', now),
      sql('DELETE FROM gates WHERE since<?', now - 86400000),
      sql(
        'INSERT INTO shifts(digest,officer,audience,expires) VALUES(?,?,?,?)',
        hash(token),
        user.id,
        audience,
        now + 12 * 3600000,
      ),
    ])
    return json({
      token,
      id: user.id,
      data: normalize(JSON.parse(user.payload)),
      rev: user.rev,
    })
  }
  const token = req.headers.get('x-daybreak-session') || ''
  if (!/^[0-9a-f]{64}$/.test(token)) return fail('请先登录', 401)
  const digest = hash(token)
  const me = await sql(
    "SELECT o.id FROM shifts s JOIN officers o ON s.officer=o.id WHERE s.digest=? AND s.audience=? AND s.expires>? AND o.access='student'",
    digest,
    audience,
    now,
  ).first<string>('id')
  if (!me) return fail('登录已过期，请重新登录', 400)
  if (op === 'logout') {
    await sql('DELETE FROM shifts WHERE digest=?', digest).run()
    return json({ ok: true })
  }
  if (op === 'save') {
    if (!Number.isSafeInteger(b.rev) || !validate(b.data))
      return fail('档案数据不完整')
    const data = normalize(b.data)
    const prior = await sql(
      'SELECT payload FROM officers WHERE id=?',
      me,
    ).first<string>('payload')
    if (!prior) return fail('请重新登录', 401)
    const old = normalize(JSON.parse(prior))
    if (
      !unlocked619(old) &&
      !data.case502.closed &&
      (data.promoted || b.data.active === 619 || started619(data))
    )
      return fail('请先完成 502 案并结案', 403)
    data.promoted = old.promoted || data.case502.closed || data.case619.closed
    if (b.data.reviews === undefined) data.reviews = old.reviews
    // Older tabs can only write the fields they know.
    if (b.data.case619 === undefined) {
      if (JSON.parse(prior).case619)
        return fail('已有新版双卷档案，请刷新后登录', 409)
    }
    const r = await sql(
      'UPDATE officers SET name=?,payload=?,rev=rev+1 WHERE id=? AND rev=?',
      data.name,
      JSON.stringify(data),
      me,
      b.rev,
    ).run()
    return r.meta.changes
      ? json({ rev: b.rev + 1 })
      : fail('另一窗口已更新档案，请重新登录读取最新进度', 409)
  }
  const peer = text(b.peer).toUpperCase(),
    pair = [me, peer].sort().join(':')
  const title = text(b.title)
  const thread = Number.isSafeInteger(b.thread) && b.thread > 0 ? b.thread : 0
  const before =
    Number.isSafeInteger(b.before) && b.before > 0
      ? b.before
      : Number.MAX_SAFE_INTEGER
  if (
    ![
      'contacts',
      'chat',
      'forum',
      'topic',
      'readShared',
      'clips',
      'download',
      'tributes',
    ].includes(op) &&
    !(await allowed('write:' + me, 50, 60000))
  )
    return fail('操作太快，请稍等', 429)
  if (op === 'tributes') {
    const mine = b.mine === true
    const list = await rows(
      'SELECT t.id,t.body,t.sent,t.edited,o.name,t.author=? AS mine FROM tributes t JOIN officers o ON o.id=t.author WHERE t.id<? ' +
        (mine ? 'AND t.author=? ' : '') +
        'ORDER BY t.id DESC LIMIT 13',
      me,
      before,
      ...(mine ? [me] : []),
    )
    return json({ list: list.slice(0, 12), more: list.length > 12 })
  }
  if (op === 'leaveTribute' || op === 'editTribute' || op === 'removeTribute') {
    const words = text(b.body)
    if (
      op !== 'removeTribute' &&
      (!words ||
        words.length > 48 ||
        /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(words))
    )
      return fail('请写下 1 至 48 字的单行寄语')
    if (op === 'leaveTribute') {
      if (!(await allowed('tribute:' + me, 6, 60000)))
        return fail('寄语已送达多次，请稍候再写。', 429)
      const created = await sql(
        'INSERT INTO tributes(author,body,sent) VALUES(?,?,?)',
        me,
        words,
        now,
      ).run()
      return json({ id: created.meta.last_row_id })
    }
    const changed = await (
      op === 'editTribute'
        ? sql(
            'UPDATE tributes SET body=?,edited=? WHERE id=? AND author=?',
            words,
            now,
            thread,
            me,
          )
        : sql('DELETE FROM tributes WHERE id=? AND author=?', thread, me)
    ).run()
    return changed.meta.changes
      ? json({ ok: true })
      : fail('寄语已移除，或不属于你', 403)
  }
  if (op === 'download') {
    const key = text(b.asset)
    if (!/^[a-f0-9]{32}$/.test(key)) return fail('无效附件')
    const file = await sql(
      'SELECT mime,content FROM attachments WHERE id=? AND (EXISTS(SELECT 1 FROM board WHERE asset=?) OR EXISTS(SELECT 1 FROM letters m JOIN links l ON m.pair=l.pair WHERE m.asset=? AND l.accepted=1 AND (l.sender=? OR l.receiver=?)))',
      key,
      key,
      key,
      me,
      me,
    ).first<{ mime: string; content: string }>()
    if (!file) return fail('附件不存在或无权读取', 403)
    const object = await bucket?.get(file.content)
    if (!object) return fail('附件暂不可用', 503)
    return json({
      mime: file.mime,
      content: Buffer.from(await object.arrayBuffer()).toString('base64'),
    })
  }
  if (op === 'clips')
    return json({
      list: await rows(
        'SELECT c.*,b.asset,b.filename FROM clips c LEFT JOIN board b ON b.id=c.post WHERE c.owner=? ORDER BY saved DESC',
        me,
      ),
    })
  if (op === 'clip') {
    const key = me + ':' + thread
    if (b.remove === true) {
      await sql('DELETE FROM clips WHERE key=?', key).run()
      return json({ ok: true })
    }
    const post = await sql(
      'SELECT o.name,b.title,b.body,b.author FROM board b JOIN officers o ON o.id=b.author WHERE b.id=?',
      thread,
    ).first<{ name: string; title: string; body: string; author: string }>()
    if (!post || post.author === me)
      return fail('只能收藏其他学员发布的内容', 403)
    if (
      Number(
        await sql('SELECT count(*) FROM clips WHERE owner=?', me).first(
          'count(*)',
        ),
      ) >= 150
    )
      return fail('已收录 150 条启发，请先整理收藏')
    await sql(
      'INSERT OR IGNORE INTO clips(key,owner,post,name,title,body,saved) VALUES(?,?,?,?,?,?,?)',
      key,
      me,
      thread,
      post.name,
      post.title || '讨论回复',
      post.body,
      now,
    ).run()
    return json({ ok: true })
  }
  let filename = '',
    asset = ''
  // Store only the private object key in D1. The browser never receives a bucket URL.
  let blob: Buffer | undefined
  const inserts: D1PreparedStatement[] = []
  async function writeWithAttachment(statement: D1PreparedStatement) {
    const key = 'exchange/' + asset
    if (blob && bucket) await bucket.put(key, blob)
    try {
      return await db.batch([...inserts, statement])
    } catch (error) {
      if (blob && bucket) await bucket.delete(key)
      throw error
    }
  }
  if (b.file && ['send', 'publish', 'reply'].includes(op)) {
    filename = text(b.file.name)
    const content = text(b.file.content)
    if (
      !content ||
      content.length > 1398104 ||
      filename.length > 100 ||
      /[\x00-\x1f\\/\u202a-\u202e\u2066-\u2069]/.test(filename)
    )
      return fail('请检查文件名及大小，单个附件限 1 MB')
    const bytes = Buffer.from(content, 'base64')
    if (
      !bytes.length ||
      bytes.length > 1048576 ||
      bytes.toString('base64') !== content
    )
      return fail('附件不可用或超出 1 MB')
    const ext = filename.split('.').pop()?.toLowerCase()
    let mime = ''
    const magic = bytes.subarray(0, 12).toString('hex')
    if ((ext === 'jpeg' || ext === 'jpg') && magic.startsWith('ffd8ff'))
      mime = 'image/jpeg'
    if (ext === 'png' && magic.startsWith('89504e470d0a1a0a'))
      mime = 'image/png'
    if (
      ext === 'webp' &&
      magic.startsWith('52494646') &&
      magic.endsWith('57454250')
    )
      mime = 'image/webp'
    if (ext === 'pdf' && magic.startsWith('255044462d'))
      mime = 'application/pdf'
    if (
      ext === 'txt' &&
      !bytes.includes(0) &&
      Buffer.from(bytes.toString('utf8')).equals(bytes)
    )
      mime = 'text/plain'
    if (!mime)
      return fail('仅支持 JPG、PNG、WebP、PDF 和 UTF-8 TXT，请检查实际文件格式')
    if (!(await allowed('files:' + me, 15, 60000)))
      return fail('上传频繁，请稍后再试', 429)
    if (!bucket) return fail('附件库暂不可用，请稍后重试', 503)
    asset = random(16)
    blob = bytes
    inserts.push(
      sql(
        'INSERT INTO attachments(id,mime,content) VALUES(?,?,?)',
        asset,
        mime,
        'exchange/' + asset,
      ),
    )
  }
  const body = text(b.body) || (asset ? '附件 · ' + filename : '')
  if (op === 'contacts') {
    const people = await rows(
      'SELECT o.id,o.name,l.sender,l.accepted,CASE WHEN l.sender=o.id THEN l.incoming ELSE l.outgoing END AS mine,CASE WHEN l.sender=o.id THEN l.outgoing ELSE l.incoming END AS theirs,(SELECT count(*) FROM letters m WHERE m.pair=l.pair AND m.author=o.id AND m.seen=0) AS unread FROM links l JOIN officers o ON o.id=CASE WHEN l.sender=? THEN l.receiver ELSE l.sender END WHERE l.sender=? OR l.receiver=? ORDER BY unread DESC,o.name',
      me,
      me,
      me,
    )
    return json({ people })
  }
  if (
    [
      'invite',
      'accept',
      'remove',
      'chat',
      'send',
      'share',
      'readShared',
    ].includes(op)
  ) {
    if (!validID(peer) || peer === me)
      return fail(peer === me ? '不能添加自己' : '请填写完整的同事身份号码')
    if (op === 'invite') {
      if (!(await sql('SELECT id FROM officers WHERE id=?', peer).first()))
        return fail('未找到这位同事，请检查身份号码')
      const r = await sql(
        'INSERT OR IGNORE INTO links(pair,sender,receiver) VALUES(?,?,?)',
        pair,
        me,
        peer,
      ).run()
      return r.meta.changes
        ? json({ ok: true })
        : fail('已是同事或已有待处理的申请')
    }
    if (op === 'accept') {
      const r = await sql(
        'UPDATE links SET accepted=1 WHERE pair=? AND receiver=? AND accepted=0',
        pair,
        me,
      ).run()
      return r.meta.changes ? json({ ok: true }) : fail('申请已失效')
    }
    if (op === 'remove') {
      await sql(
        'DELETE FROM links WHERE pair=? AND (sender=? OR receiver=?)',
        pair,
        me,
        me,
      ).run()
      return json({ ok: true })
    }
    if (
      !(await sql(
        'SELECT pair FROM links WHERE pair=? AND accepted=1',
        pair,
      ).first())
    )
      return fail('双方成为同事后才能收发消息', 403)
    if (op === 'share') {
      if (!Number.isInteger(b.mask) || b.mask < 0 || b.mask > 15)
        return fail('无效的分享设置')
      const result = await sql(
        'UPDATE links SET outgoing=CASE WHEN sender=? THEN ? ELSE outgoing END,incoming=CASE WHEN receiver=? THEN ? ELSE incoming END WHERE pair=? AND accepted=1',
        me,
        b.mask,
        me,
        b.mask,
        pair,
      ).run()
      return result.meta.changes
        ? json({ ok: true })
        : fail('同事关系已失效', 403)
    }
    if (op === 'readShared') {
      const bit = b.kind === 'notes' ? 1 : b.kind === 'wall' ? 2 : 0
      const payload = await sql(
        'SELECT o.payload FROM links l JOIN officers o ON o.id=? WHERE l.pair=? AND l.accepted=1 AND ((CASE WHEN l.sender=o.id THEN l.outgoing ELSE l.incoming END) & ?) != 0',
        peer,
        pair,
        b.volume === 619 ? bit * 4 : bit,
      ).first<string>('payload')
      if (!payload) return fail('对方尚未开放或已关闭共享', 403)
      const shared = normalize(JSON.parse(payload))
      const id = b.volume === 619 ? 619 : 502
      return bit === 1
        ? json({ volume: id, notes: getNotes(shared, id) })
        : json({ volume: id, wall: getCase(shared, id).wall })
    }
    if (op === 'send') {
      if (!body || body.length > 800) return fail('消息须为 1 至 800 字')
      await writeWithAttachment(
        sql(
          'INSERT INTO letters(pair,author,body,sent,asset,filename) VALUES(?,?,?,?,?,?)',
          pair,
          me,
          body,
          now,
          asset,
          filename,
        ),
      )
      return json({ ok: true })
    }
    const list = await rows(
      'SELECT id,author,body,sent,asset,filename FROM letters WHERE pair=? AND id<? ORDER BY id DESC LIMIT 60',
      pair,
      before,
    )
    if (list.some((x) => x.author === peer))
      await sql(
        'UPDATE letters SET seen=1 WHERE pair=? AND author=? AND id<=? AND seen=0',
        pair,
        peer,
        Number(list[0].id),
      ).run()
    return json({ list: list.reverse() })
  }
  const select =
    'SELECT b.*,o.name,EXISTS(SELECT 1 FROM clips WHERE key=? || b.id) AS clipped FROM board b JOIN officers o ON o.id=b.author '
  if (op === 'forum')
    return json({
      list: await rows(
        'SELECT b.*,o.name,(SELECT count(*) FROM board r WHERE r.thread=b.id) AS replies FROM board b JOIN officers o ON o.id=b.author WHERE b.thread=0 AND b.id<? ORDER BY b.id DESC LIMIT 30',
        before,
      ),
    })
  if (op === 'publish' || op === 'reply') {
    if (!body || body.length > 2000) return fail('正文须为 1 至 2000 字')
    if (op === 'publish' && (!title || title.length > 60))
      return fail('标题须为 1 至 60 字')
    if (
      op === 'reply' &&
      !(await sql(
        'SELECT id FROM board WHERE id=? AND thread=0',
        thread,
      ).first())
    )
      return fail('原帖不存在')
    const results = await writeWithAttachment(
      sql(
        'INSERT INTO board(thread,author,title,body,sent,asset,filename) VALUES(?,?,?,?,?,?,?)',
        op === 'reply' ? thread : 0,
        me,
        op === 'reply' ? '' : title,
        body,
        now,
        asset,
        filename,
      ),
    )
    return json({ id: results[inserts.length].meta.last_row_id })
  }
  if (op === 'topic') {
    const root = await sql(
      select + 'WHERE b.id=? AND b.thread=0',
      me + ':',
      thread,
    ).first()
    if (!root) return fail('该帖子已删除')
    return json({
      root,
      list: (
        await rows(
          select + 'WHERE b.thread=? AND b.id<? ORDER BY b.id DESC LIMIT 50',
          me + ':',
          thread,
          before,
        )
      ).reverse(),
    })
  }
  if (op === 'edit') {
    if (!body || body.length > 2000 || title.length > 60)
      return fail('请检查标题和正文长度')
    const r = await sql(
      "UPDATE board SET title=CASE WHEN thread=0 THEN ? ELSE '' END,body=? WHERE id=? AND author=? AND (thread<>0 OR length(?)>0)",
      title,
      body,
      thread,
      me,
      title,
    ).run()
    return r.meta.changes
      ? json({ ok: true })
      : fail('只能修改自己发布的内容', 403)
  }
  if (op === 'delete') {
    if (
      !(await sql(
        'SELECT id FROM board WHERE id=? AND author=?',
        thread,
        me,
      ).first())
    )
      return fail('只能删除自己的内容', 403)
    const keys = (
      await rows(
        'SELECT content FROM attachments WHERE id IN (SELECT asset FROM board WHERE id=? OR thread=?)',
        thread,
        thread,
      )
    ).map((r) => String(r.content))
    await db.batch([
      sql(
        'DELETE FROM attachments WHERE id IN (SELECT asset FROM board WHERE id=? OR thread=?)',
        thread,
        thread,
      ),
      sql(
        'DELETE FROM board WHERE thread=? AND EXISTS(SELECT id FROM board WHERE id=? AND author=? AND thread=0)',
        thread,
        thread,
        me,
      ),
      sql('DELETE FROM board WHERE id=? AND author=?', thread, me),
    ])
    for (let i = 0; i < keys.length; i += 500)
      await bucket?.delete(keys.slice(i, i + 500))
    return json({ ok: true })
  }
  return fail('未知操作')
}
