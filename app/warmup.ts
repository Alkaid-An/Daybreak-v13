// Keep the real browser media buffers across the transition. A second fetch
// would compete with playback and may download the same range twice on iOS.
export function bufferedSeconds(el: HTMLMediaElement) {
  const spans = el.buffered,
    at = el.currentTime
  for (let i = 0; i < spans.length; i++) {
    if (spans.start(i) <= at + 0.08 && spans.end(i) > at)
      return spans.end(i) - at
  }
  return 0
}

export function bufferFraction(el: HTMLMediaElement | null, target: number) {
  if (!el) return 0
  const left = Number.isFinite(el.duration)
    ? el.duration - el.currentTime
    : target
  return Math.min(
    1,
    bufferedSeconds(el) / Math.max(0.05, Math.min(left, target)),
  )
}

// Safari may defer loading until play() is invoked in a gesture. Always
// release a timed wait, and let the media element continue to stream.
export function waitForBuffer(
  el: HTMLMediaElement,
  seconds: number,
  limit: number,
  done: () => void,
) {
  const events = ['loadeddata', 'progress', 'canplaythrough', 'error']
  const timer = window.setTimeout(finish, limit)
  function cancel() {
    clearTimeout(timer)
    events.forEach((type) => el.removeEventListener(type, check))
  }
  function finish() {
    cancel()
    done()
  }
  function check() {
    if (el.error || bufferFraction(el, seconds) >= 0.999) finish()
  }
  events.forEach((type) => el.addEventListener(type, check))
  check()
  return cancel
}

export const officeArt = ['study', 'office', 'shelf', 'file']
export const loginArt = ['login', 'title']
export const filmArt = ['fire', 'dawn', 'memorial']
const images = new Map<string, Promise<HTMLImageElement>>()
export function warmImage(name: string) {
  const pending = images.get(name)
  if (pending) return pending
  const image = new Image()
  image.decoding = 'async'
  if (officeArt.includes(name)) image.fetchPriority = 'high'
  image.src = '/' + name + '.webp'
  const ready = image.decode().then(() => image)
  images.set(name, ready)
  ready.catch(() => images.delete(name))
  return ready
}
