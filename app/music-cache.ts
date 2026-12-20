// V13 public tracks only. Never cache account data or API responses.
const store = 'daybreak-radio-v13-1'
const sizes: Record<string, number> = {
  '/radio/abyss.mp3': 2383246,
  '/radio/clouds.mp3': 3755824,
  '/radio/dawn.mp3': 4376075,
  '/radio/humen.mp3': 3461998,
  '/radio/lyrical.mp3': 4320905,
  '/radio/soul.mp3': 4577114,
  '/radio/wind.mp3': 3702743,
}

export async function loadSong(
  path: string,
  signal: AbortSignal,
  update: (fraction: number) => void,
) {
  const expected = sizes[path]
  if (!expected) throw new Error('Unknown track')
  let cache: Cache | undefined
  try {
    cache = await caches.open(store)
    const hit = await cache.match(path)
    if (hit) {
      const song = await hit.blob()
      if (song.size === expected) return song
      await cache.delete(path)
    }
  } catch {
    /* Private browsing may disable Cache Storage. */
  }

  // Preserve a valid prefix across transient failures. Never play a partial file.
  const data = new Uint8Array(expected)
  let offset = 0
  for (let attempt = 0; attempt < 3 && offset < expected; attempt++) {
    if (signal.aborted) throw new DOMException('Cancelled', 'AbortError')
    const request = new AbortController()
    const abort = () => request.abort()
    signal.addEventListener('abort', abort)
    let timer = window.setTimeout(abort, 20000)
    try {
      const response = await fetch(path, {
        signal: request.signal,
        priority: 'high',
        headers: offset ? { Range: 'bytes=' + offset + '-' } : {},
        cache: attempt ? 'no-store' : 'default',
      })
      if (response.status === 200) offset = 0
      else if (
        response.status !== 206 ||
        response.headers.get('Content-Range') !==
          'bytes ' + offset + '-' + (expected - 1) + '/' + expected
      )
        throw new Error('Invalid range')
      if (
        !response.body ||
        !response.headers.get('Content-Type')?.startsWith('audio/')
      )
        throw new Error('Invalid song')
      const reader = response.body.getReader()
      while (offset < expected) {
        const { value, done } = await reader.read()
        if (done) break
        clearTimeout(timer)
        timer = window.setTimeout(abort, 20000)
        data.set(value, offset)
        offset += value.byteLength
        update(offset / expected)
      }
      if (offset !== expected) throw new Error('Incomplete song')
    } catch (error) {
      if (signal.aborted || attempt === 2) throw error
      await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)))
    } finally {
      clearTimeout(timer)
      signal.removeEventListener('abort', abort)
      request.abort()
    }
  }
  if (offset !== expected) throw new Error('Incomplete song')
  const song = new Blob([data], { type: 'audio/mpeg' })
  // Playback does not wait on disk IO or depend on remaining storage quota.
  if (cache) void cache.put(path, new Response(song)).catch(() => {})
  return song
}
