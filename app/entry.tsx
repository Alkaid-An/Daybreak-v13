'use client'
import { call, type Session } from './network'
import { useEffect, useState } from 'react'
import {
  UserRound,
  LockKeyhole,
  Eye,
  EyeOff,
  IdCard,
  Pause,
  Play,
  ShieldCheck,
  ChevronsRight,
  ChevronRight,
} from 'lucide-react'
import { useMusicPlayer } from './radio'
import {
  bufferedSeconds,
  waitForBuffer,
  officeArt,
  filmArt,
  warmImage,
} from './warmup'
import { Atmosphere } from './atmosphere'

export function Insignia() {
  return (
    <svg
      className="insignia"
      viewBox="0 0 64 64"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
    >
      <path d="M32 6 Q39 12 49 13 L48 30 Q48 42 32 51 Q16 42 16 30 L15 13 Q25 12 32 6Z" />
      <path
        d="M32 10 Q39 15 46 16 L45 30 Q45 40 32 47 Q19 40 19 30 L18 16 Q25 15 32 10Z"
        strokeWidth=".9"
      />
      <path
        fill="currentColor"
        stroke="none"
        d="M32 16L34 22 41 22 35.5 26 37.7 32.5 32 28.5 26.3 32.5 28.5 26 23 22 30 22Z"
      />
      <path
        d="M23 35h18m-16 3h14m-11 3h8M6 19Q0 50 39 58M58 19Q64 50 25 58"
        strokeWidth="1.3"
      />
      {[0, 1].map((i) => (
        <g
          key={i}
          transform={i ? 'translate(64 0) scale(-1 1)' : ''}
          fill="currentColor"
          stroke="none"
        >
          <path d="M6 23Q3 17 10 10Q11 17 6 23M6 31Q0 28 1 20Q6 24 6 31M9 38Q2 36 0 29Q6 31 9 38M14 45Q6 44 3 38Q10 38 14 45M22 51Q12 53 8 46Q16 46 22 51M32 56Q22 61 16 54Q23 52 32 56M7 30Q7 23 12 19Q13 25 7 30M10 37Q8 30 13 26Q15 33 10 37M15 44Q11 39 15 34Q19 39 15 44M23 50Q17 47 18 41Q24 44 23 50" />
        </g>
      ))}
    </svg>
  )
}

export function Login({
  opening,
  movie,
  enter,
  preview,
}: {
  opening: boolean
  movie: React.RefObject<HTMLVideoElement | null>
  preview: () => void
  enter: (session: Session) => void
}) {
  const [signup, mode] = useState(false),
    [login, account] = useState(''),
    [alias, name] = useState('')
  const [pass, password] = useState(''),
    [repeat, confirm] = useState(''),
    [agreed, consent] = useState(false)
  const [error, warn] = useState(''),
    [busy, wait] = useState(false),
    [visible, reveal] = useState(false)
  const [legacy, old] = useState(''),
    [migrate, carry] = useState(false)
  const [playing, play] = useState(true),
    [loading, buffer] = useState(true)
  const player = useMusicPlayer()
  useEffect(() => {
    try {
      if (
        localStorage.daybreakID &&
        localStorage.dbBackup &&
        !localStorage.dbTransferred
      )
        old(localStorage.daybreakID)
    } catch {}
    const v = movie.current!
    v.muted = true
    const prepare = () => {
      if (!v.hasAttribute('src')) v.src = '/pv.mp4'
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const cancel = player.current
      ? waitForBuffer(player.current, 12, 1800, prepare)
      : prepare()
    return () => {
      cancel?.()
      // Release the 58-second video stream when leaving the login screen.
      v.pause()
      v.removeAttribute('src')
      v.load()
    }
  }, [movie, player])
  useEffect(() => {
    if (opening) return
    const v = movie.current!
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      v.pause()
      play(false)
      buffer(false)
    } else {
      if (!v.hasAttribute('src')) v.src = '/pv.mp4'
      v.play().catch(() => {
        play(false)
        buffer(false)
      })
    }
    // Preload the story stills after login appears, not alongside initial audio.
    const timer = setTimeout(() => filmArt.forEach(warmImage), 1200)
    // Only move the office request forward if both streams have headroom.
    const prefetch = () => {
      if (
        bufferedSeconds(v) < 9 ||
        !player.current ||
        bufferedSeconds(player.current) < 20
      )
        return
      v.removeEventListener('progress', prefetch)
      officeArt.forEach(warmImage)
    }
    v.addEventListener('progress', prefetch)
    prefetch()
    return () => {
      clearTimeout(timer)
      v.removeEventListener('progress', prefetch)
    }
  }, [opening, movie, player])
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    if (signup && pass !== repeat) {
      warn('两次输入的密码不一致')
      return
    }
    if (signup && !agreed) {
      warn('请确认模拟系统使用约定')
      return
    }
    filmArt.forEach(warmImage)
    wait(true)
    warn('')
    try {
      const importing = signup && migrate && legacy
      const backup =
        importing && localStorage.dbBackup
          ? JSON.parse(localStorage.dbBackup)
          : undefined
      const session = await call<Session>(signup ? 'register' : 'login', {
        login,
        password: pass,
        name: alias,
        agreed,
        legacy: importing || undefined,
        backup,
      })
      if (importing)
        try {
          localStorage.dbTransferred = session.id
          localStorage.removeItem('dbBackup')
          localStorage.removeItem('dbDirty')
          localStorage.removeItem('daybreakID')
        } catch {}
      enter(session)
    } catch (err) {
      warn((err as Error).message)
      wait(false)
    }
  }
  return (
    <div className="gate" inert={opening}>
      <div className="city pv-backdrop">
        <video
          ref={movie}
          muted
          loop
          playsInline
          preload="auto"
          poster="/login.webp"
          onPlaying={() => {
            play(true)
            buffer(false)
          }}
          onWaiting={() => buffer(true)}
          onError={() => {
            buffer(false)
            play(false)
          }}
        />
      </div>
      {!opening && (
        <>
          <div className="gate-body">
            <form
              className={'access' + (signup ? ' enrolling' : '')}
              onSubmit={submit}
            >
              <h1 className="calligraphy">
                <img src="/title.webp" alt="破晓" />
                <span>DAYBREAK</span>
              </h1>
              <div className="form-head">
                <span>{signup ? '新警员登记' : '身份认证'}</span>
                <i />
                {signup ? 'ENROLLMENT' : 'ACCESS CONTROL'}
              </div>
              <label className="field">
                <UserRound />
                <input
                  required
                  aria-label="账号"
                  autoComplete="username"
                  maxLength={24}
                  spellCheck={false}
                  placeholder={
                    signup
                      ? '账号 · 3–24 位字母、数字或下划线'
                      : '请输入注册账号（非警员代号）'
                  }
                  value={login}
                  onChange={(e) => account(e.target.value)}
                />
              </label>
              {signup && (
                <label className="field">
                  <IdCard />
                  <input
                    required
                    aria-label="代号"
                    maxLength={14}
                    placeholder="警员代号 · 可在个人档案中修改"
                    value={alias}
                    onChange={(e) => name(e.target.value)}
                  />
                </label>
              )}
              <div className="field">
                <LockKeyhole />
                <input
                  required
                  type={visible ? 'text' : 'password'}
                  autoComplete={signup ? 'new-password' : 'current-password'}
                  aria-label="密码"
                  maxLength={128}
                  minLength={8}
                  placeholder={signup ? '设置密码 · 至少 8 位' : '请输入密码'}
                  value={pass}
                  onChange={(e) => password(e.target.value)}
                />
                <button
                  type="button"
                  aria-label={visible ? '隐藏密码' : '显示密码'}
                  onClick={() => reveal(!visible)}
                >
                  {visible ? <EyeOff /> : <Eye />}
                </button>
              </div>
              {signup && (
                <>
                  <label className="field">
                    <LockKeyhole />
                    <input
                      required
                      type={visible ? 'text' : 'password'}
                      autoComplete="new-password"
                      aria-label="确认密码"
                      placeholder="再次输入密码"
                      value={repeat}
                      maxLength={128}
                      onChange={(e) => confirm(e.target.value)}
                    />
                  </label>
                  {legacy && (
                    <label className="agreement">
                      <input
                        type="checkbox"
                        checked={migrate}
                        onChange={(e) => carry(e.target.checked)}
                      />
                      将本机旧档案和身份号码绑定至此账号
                    </label>
                  )}
                  <label className="agreement">
                    <input
                      type="checkbox"
                      checked={agreed}
                      onChange={(e) => consent(e.target.checked)}
                    />
                    我确认仅用于禁毒教育模拟，不发布真实个人信息
                  </label>
                </>
              )}
              {error && (
                <div role="alert">
                  {error}
                  {/重新打开站点/.test(error) && (
                    <a href="/" target="_top">
                      　重新验证
                    </a>
                  )}
                </div>
              )}
              <button className="sign" disabled={busy} type="submit">
                {busy ? '权限认证中' : signup ? '注册并登录' : '登录系统'}
              </button>
              {busy && (
                <div
                  className="tracer"
                  role="progressbar"
                  aria-label="正在认证并读取档案"
                />
              )}
              <div className="enroll-switch">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    mode(!signup)
                    warn('')
                    password('')
                    confirm('')
                    consent(false)
                    reveal(false)
                  }}
                >
                  {signup ? '已有账号，返回登录' : '新用户注册'}
                </button>
                <button type="button" disabled={busy} onClick={preview}>
                  快速试玩 · 不存档
                </button>
              </div>
            </form>
          </div>
          <div className="gate-foot">
            <button
              className="video-switch"
              onClick={() => {
                const v = movie.current!
                if (v.paused || v.error) {
                  if (!v.hasAttribute('src') || v.error) v.src = '/pv.mp4'
                  v.play().catch(() => warn('视频暂不可用，已显示静态背景'))
                } else {
                  v.pause()
                  play(false)
                  buffer(false)
                }
              }}
            >
              {playing ? <Pause size={15} /> : <Play size={15} />}
              {loading ? '载入影像' : playing ? '暂停背景' : '播放背景'}
              {loading && <i className="tracer" />}
            </button>
            <div>
              <ShieldCheck size={15} />
              本系统仅供禁毒教育模拟使用
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export function Film({ finish }: { finish: () => void }) {
  useEffect(() => {
    officeArt.forEach(warmImage)
    document.fonts.load('18px ShouIntro', '案件档案').catch(() => {})
    const timer = setTimeout(finish, 18000)
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finish()
    }
    window.addEventListener('keydown', escape)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('keydown', escape)
    }
  }, [])
  return (
    <div className="reel" aria-label="破晓序章">
      <div className="shot blaze" />
      <div className="shot poppy" />
      <div className="shot horizon" />
      <div className="shot monument" />
      <div className="flash" />
      <div className="sunlight" />
      <Atmosphere stage="film" />
      <div className="verse v1">长夜里，有人走向火光。</div>
      <div className="verse v2">他们的名字，留在了破晓之前。</div>
      <div className="verse v3">谨以此片，致敬缉毒英烈</div>
      <div className="blackout" />
      <button className="skip" onClick={finish}>
        跳过序章 <ChevronsRight size={18} />
      </button>
      <div className="film-progress" />
    </div>
  )
}
