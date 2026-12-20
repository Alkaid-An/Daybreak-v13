import { createServer } from 'node:http'
import { createReadStream, readdirSync, statSync } from 'node:fs'
import { join, extname, resolve, relative, isAbsolute } from 'node:path'
import { fileURLToPath } from 'node:url'
import { handleHQ } from './build/hq.mjs'
import { openStorage } from './storage.mjs'

const root = fileURLToPath(new URL('.', import.meta.url))
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
}

// Enumerate public files once. Never serve the project folder or user uploads.
function staticFiles() {
  const files = new Map([
    ['/', join(root, 'index.html')],
    ['/index.html', join(root, 'index.html')],
  ])
  for (const file of ['client.js', 'client.css', 'client.js.LEGAL.txt'])
    files.set('/' + file, join(root, 'build', file))
  function list(dir, prefix) {
    for (const item of readdirSync(dir, { withFileTypes: true })) {
      if (item.name.startsWith('.')) continue
      const file = join(dir, item.name),
        path = prefix + '/' + item.name
      if (item.isDirectory()) list(file, path)
      else if (item.isFile() && types[extname(file)]) files.set(path, file)
    }
  }
  list(join(root, 'public'), '')
  return files
}

function serve(req, res, path) {
  const textBundle = /client\.(js|css)$/.test(path)
  const compressed =
    textBundle &&
    !req.headers.range &&
    /(?:^|,)\s*gzip\s*(?:,|$)/i.test(req.headers['accept-encoding'] || '') &&
    statSync(path + '.gz', { throwIfNoEntry: false })?.isFile()
  const source = compressed ? path + '.gz' : path
  const { size, mtimeMs } = statSync(source)
  const tag = '"' + size.toString(16) + '-' + mtimeMs.toString(16) + '"'
  const modified = new Date(mtimeMs).toUTCString()
  const headers = {
    'Content-Type': types[extname(path)],
    'Accept-Ranges': 'bytes',
    ETag: tag,
    'Last-Modified': modified,
    'Cache-Control': /\.(webp|png|woff2|mp3|mp4|svg|jpe?g)$/i.test(path)
      ? 'public, max-age=86400'
      : 'no-cache',
    ...(textBundle ? { Vary: 'Accept-Encoding' } : {}),
    ...(compressed ? { 'Content-Encoding': 'gzip' } : {}),
  }
  if (req.headers['if-none-match'] === tag) {
    res.writeHead(304, headers)
    return res.end()
  }
  let start = 0,
    end = size - 1
  const match = req.headers['if-range']
  const range =
    !match || match === tag || match === modified
      ? req.headers.range
      : undefined
  if (range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range)
    if (m?.[1]) {
      start = Number(m[1])
      if (m[2]) end = Math.min(end, Number(m[2]))
    } else if (m?.[2]) start = Math.max(0, size - Number(m[2]))
    else start = size
    if (start > end) {
      res.writeHead(416, { 'Content-Range': 'bytes */' + size })
      return res.end()
    }
    headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + size
  }
  res.writeHead(range ? 206 : 200, {
    ...headers,
    'Content-Length': end - start + 1,
  })
  if (req.method === 'HEAD' || !size) return res.end()
  const stream = createReadStream(source, { start, end })
  res.on('close', () => stream.destroy())
  stream.on('error', () => res.destroy())
  stream.pipe(res)
}

function error(res, status, message) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  res.end(JSON.stringify({ error: message }))
}

export function createDaybreak(
  dataDir = process.env.DATA_DIR || join(root, 'data'),
) {
  const rel = relative(join(root, 'public'), resolve(dataDir))
  if (!rel || (!rel.startsWith('..') && !isAbsolute(rel)))
    throw new Error('DATA_DIR must be outside public/')
  const files = staticFiles()
  const storage = openStorage(dataDir)
  const server = createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('X-Frame-Options', 'SAMEORIGIN')
    let path
    try {
      path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
    } catch {
      return error(res, 400, '请求路径无效')
    }
    try {
      if (path === '/healthz') {
        res.end('ok')
        return
      }
      if (path !== '/api/save') {
        if (!['GET', 'HEAD'].includes(req.method))
          return error(res, 405, '仅允许读取资源')
        if (!files.has(path)) return error(res, 404, '资源不存在')
        return serve(req, res, files.get(path))
      }
      if (req.method !== 'POST') return error(res, 405, '请使用 POST')
      const chunks = []
      let size = 0
      for await (const chunk of req) {
        size += chunk.length
        if (size > 1500000) return error(res, 413, '请求过大，单个附件限 1 MB')
        chunks.push(chunk)
      }
      // Forward only the application session. Do not accept identity headers from clients.
      const headers = {
        'content-type': req.headers['content-type'] || '',
        'x-daybreak-session': req.headers['x-daybreak-session'] || '',
        'cf-connecting-ip': req.socket.remoteAddress || '',
      }
      const request = new Request('http://localhost/api/save', {
        method: 'POST',
        headers,
        body: Buffer.concat(chunks),
      })
      const response = await handleHQ(request, storage.db, storage.bucket)
      res.writeHead(response.status, Object.fromEntries(response.headers))
      res.end(Buffer.from(await response.arrayBuffer()))
    } catch (e) {
      console.error('Request failed', e.code || e.name)
      if (res.headersSent) return res.destroy()
      error(res, 503, '服务暂时不可用，请稍后再试')
    }
  })
  server.on('close', () => storage.close())
  return server
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const port = Number(process.env.PORT || 3000)
  const host = process.env.HOST || '127.0.0.1'
  const server = createDaybreak()
  server.listen(port, host, () =>
    console.log('DAYBREAK  http://' + host + ':' + port + '/'),
  )
  for (const sig of ['SIGTERM', 'SIGINT'])
    process.once(sig, () => server.close())
}
