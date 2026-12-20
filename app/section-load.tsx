import { useEffect, useRef, useState } from 'react'
import { Prologue } from './prologue'

// Each entry observes its own freshly mounted view. A poll or a save in a
// different panel must never restart the transition.
export function SectionLoad({
  label,
  selector,
}: {
  label: string
  selector: string
}) {
  const modal = useRef<HTMLDialogElement>(null)
  const [complete, finish] = useState(false)
  const [meter] = useState(() => ({ value: 0, end: () => finish(true) }))
  useEffect(() => {
    if (complete) return
    const dialog = modal.current!
    const area = document.querySelector<HTMLElement>(selector)
    if (!area || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish(true)
      return
    }
    dialog.showModal()
    let active = true
    // Keep a hard limit even if a decode, a font or the animation clock stalls.
    const limit = window.setTimeout(meter.end, 6000)
    const jobs: Promise<unknown>[] = []
    const backgrounds = new Set<string>()
    const nodes = [area, ...area.querySelectorAll<HTMLElement>('*')]
    for (const el of nodes) {
      if (!el.getClientRects().length) continue
      if (el instanceof HTMLImageElement && el.loading !== 'lazy')
        jobs.push(el.decode())
      const style = getComputedStyle(el)
      for (const part of style.backgroundImage.matchAll(/url\("([^"]+)"\)/g)) {
        if (part[1].startsWith(location.origin + '/')) backgrounds.add(part[1])
      }
    }
    for (const src of backgrounds) {
      const image = new Image()
      image.src = src
      jobs.push(image.decode())
    }
    jobs.push(document.fonts.ready)
    const busy = '.hq-signal [role="progressbar"]'
    let observer: MutationObserver | undefined
    if (area.querySelector(busy)) {
      jobs.push(
        new Promise<void>((resolve) => {
          observer = new MutationObserver(() => {
            if (!area.querySelector(busy)) {
              observer?.disconnect()
              resolve()
            }
          })
          observer.observe(area, { childList: true, subtree: true })
        }),
      )
    }
    let settled = 0
    const count = () => {
      if (active) meter.value = ++settled / jobs.length
    }
    jobs.forEach((job) => job.then(count, count))
    return () => {
      active = false
      clearTimeout(limit)
      observer?.disconnect()
      dialog.close()
    }
  }, [complete, meter, selector])
  if (complete) return null
  return (
    <dialog
      ref={modal}
      className="section-load"
      aria-label={'正在载入' + label}
      onCancel={(event) => event.preventDefault()}
    >
      <Prologue office section={label} meter={meter} end={meter.end} />
    </dialog>
  )
}
