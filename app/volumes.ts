import * as first from './case502'
import * as second from './case619'
export type Volume = 502 | 619
export const volumes = {
  502: {
    ...first,
    id: 502 as const,
    title: '剧毒冻尸案',
    caption: '五〇二案',
    links: ['A05', 'A02', 'E04', 'A03'],
    slides: ['ktv', 'ktv', 'interview', 'factory'],
    short: ['后厨', '初勘', '高速', '复勘', '审讯'],
  },
  619: {
    ...second,
    id: 619 as const,
    title: '血衣绑架案',
    caption: '六一九案',
    links: ['F01', 'G02', 'I03', 'J05'],
    slides: ['619/shirt', '619/inn', '619/grove', '619/study'],
    short: ['营地', '农家乐', '江阳', '凤凰林', '步家'],
  },
}
export const evidence = [...first.clues, ...second.clues]
export function photo(code: string) {
  const c = evidence.find((c) => c.code === code)!
  const detail: Record<string, [string, number, number]> = {
    F01: ['shirt', 43, 66],
    F02: ['shirt', 75, 72],
    G02: ['bag', 53, 48],
    H03: ['bag', 27, 46],
    I02: ['bag', 79, 46],
    J01: ['album', 41, 79],
    J04: ['album', 23, 45],
  }
  const d = detail[code]
  return d ? { ...c, image: '619/' + d[0], x: d[1], y: d[2] } : c
}
