import type { Data } from './record'
export type Session = { token: string; id: string; rev: number; data: Data }
export async function call<T = unknown>(
  op: string,
  params: Record<string, unknown> = {},
  token = '',
): Promise<T> {
  const auth = op === 'login' || op === 'register'
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  }
  if (token) headers['X-Daybreak-Session'] = token
  const body = JSON.stringify({ op, ...params })
  // Only retry credential verification. Never replay a registration, message or save.
  for (let attempt = 0; ; attempt++) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), auth ? 26000 : 15000)
    let res: Response, raw: string
    try {
      res = await fetch('/api/save', {
        method: 'POST',
        headers,
        body,
        cache: 'no-store',
        credentials: 'same-origin',
        redirect: 'manual',
        signal: controller.signal,
      })
      raw = await res.text()
    } catch {
      if (typeof navigator !== 'undefined' && navigator.onLine === false)
        throw Error('设备处于离线状态。联网后再试，或先快速试玩。')
      if (op === 'login' && !attempt) continue
      throw Error(
        (controller.signal.aborted
          ? '服务器响应超时。'
          : '未收到服务器回执。') +
          (op === 'register'
            ? '若已提交注册，请先用刚才的账号登录。'
            : auth
              ? '请重试，或重新打开站点验证访问权限。'
              : '请稍后重试。'),
      )
    } finally {
      clearTimeout(timer)
    }
    if (
      res.type === 'opaqueredirect' ||
      (raw.trimStart().startsWith('<') && res.status < 500)
    )
      throw Error('无法连接档案服务，请确认打开的是完整网站地址。')
    let value
    try {
      value = JSON.parse(raw)
    } catch {}
    if (value?.error) throw Error(value.error)
    if (op === 'login' && !attempt && [502, 503, 504].includes(res.status))
      continue
    if (!res.ok || !value || (auth && (!value.token || !value.data)))
      throw Error('档案服务未正常响应（' + res.status + '），请稍后重试。')
    return value as T
  }
}
