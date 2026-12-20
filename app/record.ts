import type { Review } from './question-bank'
import { volumes, type Volume } from './volumes'
import { emptyWall, validWall } from './wall-data'
import { fresh, type Record502, clues, available, questions } from './case502'
export const init = {
  reviews: [] as Review[],
  pledge: '',
  portrait: '0',
  promoted: false,
  practiceBest: -1,
  testBest: -1,
  name: '见习调查员',
  paths: [[], []] as number[][],
  best: -1,
  notes: [] as string[],
  flower: false,
  case502: fresh,
  case619: { ...fresh },
  active: 502 as Volume,
  notes619: [] as string[],
}
export type Data = typeof init
export const getCase = (d: Data, id: Volume = d.active) =>
  id === 619 ? d.case619 : d.case502
export const getNotes = (d: Data, id: Volume = d.active) =>
  id === 619 ? d.notes619 : d.notes
export const patchCase = (id: Volume, r: Record502): Partial<Data> =>
  id === 619 ? { case619: r } : { case502: r }
function restore(r?: Record502): Record502 {
  return {
    ...fresh,
    ...r,
    wall: r?.closed ? emptyWall : (r?.wall ?? emptyWall),
  }
}
export function started619(d: Data) {
  const r = d.case619
  return !!(
    r.closed ||
    r.found.length ||
    r.best >= 0 ||
    r.answers.length ||
    r.wall.cards.length ||
    d.notes619.length
  )
}
export const unlocked619 = (d: Data) =>
  d.case502.closed || d.promoted || started619(d)
export function normalize(data: Data): Data {
  const d = {
    ...init,
    ...data,
    promoted: !!(data.promoted || data.case502?.closed || data.case619?.closed),
    case502: restore(data.case502),
    case619: restore(data.case619),
  }
  if (d.active === 619 && !unlocked619(d)) d.active = 502
  return d
}
export const rankOf = (data: Data) =>
  data.promoted || data.case502.closed || data.case619.closed
    ? '正式警员'
    : '实习警员'

export function validPortrait(value: string) {
  return (
    typeof value === 'string' &&
    (/^[0-3]$/.test(value) ||
      (value.length <= 160000 &&
        /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(value)))
  )
}
export function validate(data: Data): boolean {
  if (!data) return false
  const reviews = data.reviews
  if (
    reviews !== undefined &&
    (!Array.isArray(reviews) ||
      reviews.length > 70 ||
      !reviews.every(
        (v) =>
          v &&
          Number.isInteger(v.id) &&
          v.id >= 0 &&
          v.id < 70 &&
          typeof v.note === 'string' &&
          v.note.length <= 240 &&
          Number.isSafeInteger(v.misses) &&
          v.misses >= 0 &&
          [-2, -1, 0, 1, 2].includes(v.last),
      ) ||
      new Set(reviews.map((v) => v.id)).size !== reviews.length)
  )
    return false
  if (
    data.pledge !== undefined &&
    (typeof data.pledge !== 'string' || data.pledge.length > 120)
  )
    return false
  if (data.portrait !== undefined && !validPortrait(data.portrait)) return false
  if (data.promoted !== undefined && typeof data.promoted !== 'boolean')
    return false
  for (const [value, max] of [
    [data.testBest, 20],
    [data.practiceBest, 15],
  ]) {
    if (
      value !== undefined &&
      (!Number.isInteger(value) || value < -1 || value > max)
    )
      return false
  }
  if (data.active !== undefined && ![502, 619].includes(data.active))
    return false
  if (data.case619 !== undefined && !validCase(data.case619, 619)) return false
  if (
    data.notes619 !== undefined &&
    (!Array.isArray(data.notes619) ||
      data.notes619.length > 100 ||
      !data.notes619.every((n) => typeof n === 'string' && n.length <= 300))
  )
    return false
  const { name, notes, paths, best, flower, case502: r } = data
  return (
    typeof name === 'string' &&
    !!name.trim() &&
    name.length <= 14 &&
    Array.isArray(notes) &&
    notes.length <= 100 &&
    notes.every((n) => typeof n === 'string' && n.length <= 300) &&
    Array.isArray(paths) &&
    paths.length === 2 &&
    paths.every(
      (p) =>
        Array.isArray(p) && p.length <= 3 && p.every((i) => i === 0 || i === 1),
    ) &&
    [-1, 0, 1, 2, 3].includes(best) &&
    typeof flower === 'boolean' &&
    (r === undefined || validCase(r))
  )
}
function validCase(r: Record502, id: Volume = 502) {
  const { clues, available, questions } = volumes[id]
  if (
    !r ||
    !Array.isArray(r.found) ||
    r.found.length > clues.length ||
    new Set(r.found).size !== r.found.length ||
    !r.found.every((s) => clues.some((c) => c.code === s))
  )
    return false
  const max = available(r)
  return (
    (r.wall === undefined || validWall(r.wall, r.found)) &&
    r.found.every((s) => clues.some((c) => c.code === s && c.step <= max)) &&
    Number.isInteger(r.step) &&
    r.step >= 0 &&
    r.step <= max &&
    typeof r.closed === 'boolean' &&
    (!r.closed || r.found.length === clues.length) &&
    Number.isInteger(r.best) &&
    r.best >= -1 &&
    r.best <= questions.length &&
    Array.isArray(r.answers) &&
    r.answers.length <= questions.length &&
    r.answers.every((v) => [0, 1, 2].includes(v))
  )
}
