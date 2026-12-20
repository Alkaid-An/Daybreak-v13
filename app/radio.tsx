'use client'
import { waitForBuffer, bufferedSeconds } from './warmup'
import {
  useCallback,
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type CSSProperties,
} from 'react'
import {
  Pause,
  Play,
  Repeat,
  Repeat1,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'

const tracks = [
  ['soul', '魂', '西凉Cassie / 白翎 / 青龙捕快', 286],
  ['wind', '逆风', '马里奥', 231],
  ['dawn', '晓', '白翎', 273],
  ['lyrical', '晓（抒情版）', '白翎', 270],
  ['abyss', '深渊（TV Version）', '张新成', 148],
  ['clouds', '停云行客归（纯歌版）', '柚怎么了', 234],
  ['humen', '虎门销烟（Lin Zexu）', 'ONER', 216],
] as const
const url = (i: number) => '/radio/' + tracks[i][0] + '.mp3'
const clock = (value: number) =>
  Math.floor(value / 60) + ':' + String(Math.floor(value % 60)).padStart(2, '0')
type Mode = 'loading' | 'playing' | 'paused' | 'blocked' | 'error'
type Controls = {
  player: React.RefObject<HTMLAudioElement | null>
  mode: Mode
  index: number
  audible: boolean
  open: () => void
  toggle: () => void
  film: (active: boolean) => void
}
const Radio = createContext<Controls | null>(null)

export function useMusicPlayer() {
  return useContext(Radio)!.player
}

export function Receiver() {
  const { open, audible, index } = useContext(Radio)!
  return (
    <button
      className="fm-key"
      aria-label="收音机 · 切换背景音乐"
      aria-haspopup="dialog"
      onClick={open}
      title={'收音机 · ' + tracks[index][1]}
    >
      <span className="fm-mini" data-live={audible} aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    </button>
  )
}

export function MusicSwitch({ intro = false }: { intro?: boolean }) {
  const { toggle, audible, index, mode } = useContext(Radio)!
  const label =
    (audible ? '暂停' : '播放') + '背景音乐《' + tracks[index][1] + '》'
  return (
    <button
      data-music-switch=""
      className={intro ? 'intro-audio' : 'fm-switch'}
      title={label}
      aria-label={label}
      onClick={toggle}
    >
      {audible ? <Volume2 size={19} /> : <VolumeX size={19} />}
      {intro && (
        <span>
          {mode === 'blocked' ? '点击播放' : mode === 'error' ? '重试播放' : ''}
          《{tracks[index][1]}》
        </span>
      )}
    </button>
  )
}

// A single element survives the opening film, account changes, trial and case navigation.
export function Soundtrack({ children }: { children: ReactNode }) {
  const player = useRef<HTMLAudioElement>(null),
    panel = useRef<HTMLDialogElement>(null)
  const suspended = useRef(false)
  const first = useRef(true),
    current = useRef(0),
    run = useRef(0),
    lastVolume = useRef(38)
  const [index, choose] = useState(0),
    [mode, status] = useState<Mode>('loading'),
    [level, volume] = useState(38)
  const [single, repeat] = useState(true),
    [shown, show] = useState(false),
    [at, position] = useState(0)
  const [, title, artist, duration] = tracks[index]
  const playing = mode === 'playing' || mode === 'loading'
  const audible = playing && level > 0
  const stopBuffer = useRef<() => void>(() => {})
  const rebuffering = useRef(false)
  function cancelWait() {
    stopBuffer.current()
    rebuffering.current = false
  }
  function play() {
    cancelWait()
    const audio = player.current!
    const seq = ++run.current
    status('loading')
    audio
      .play()
      .then(() => {
        if (seq === run.current) {
          first.current = false
          status('playing')
        }
      })
      .catch((e) => {
        if (seq !== run.current || e.name === 'AbortError') return
        if (e.name === 'NotAllowedError') {
          first.current = true
          status('blocked')
        } else {
          first.current = false
          status('error')
        }
      })
  }
  function pause() {
    cancelWait()
    first.current = false
    run.current++
    player.current!.pause()
    status('paused')
  }
  const film = useCallback((active: boolean) => {
    const audio = player.current
    if (!audio) return
    if (active) {
      if (!audio.paused || rebuffering.current) {
        suspended.current = true
        pause()
      }
    } else if (suspended.current) {
      suspended.current = false
      play()
    }
  }, [])
  function setLevel(n: number) {
    if (n > 0) lastVolume.current = n
    const el = player.current!
    el.muted = n === 0
    el.volume = n / 100
    volume(n)
  }
  function toggle() {
    if (level === 0) {
      setLevel(lastVolume.current)
      if (playing) return
    }
    if (mode === 'loading' && first.current && player.current?.paused) {
      play()
      return
    }
    if (playing) {
      pause()
      return
    }
    if (mode === 'error') player.current!.load()
    play()
  }
  function tune(i: number) {
    const next = (i + tracks.length) % tracks.length
    if (next === current.current) {
      toggle()
      return
    }
    const audio = player.current!
    current.current = next
    choose(next)
    position(0)
    audio.src = url(next)
    play()
  }
  useEffect(() => {
    const audio = player.current!
    audio.volume = 0.38
    audio.src = url(0)
    // A user gesture takes precedence so play() retains iOS activation.
    stopBuffer.current = waitForBuffer(audio, 12, 2200, play)
    function unlock(e: Event) {
      if (
        !first.current ||
        !audio.paused ||
        (e.target instanceof Element && e.target.closest('[data-music-switch]'))
      )
        return
      if (
        e instanceof KeyboardEvent &&
        (e.repeat || e.ctrlKey || e.altKey || e.metaKey)
      )
        return
      play()
    }
    const actions = ['pointerdown', 'touchend', 'keydown', 'click']
    actions.forEach((type) => window.addEventListener(type, unlock, true))
    return () => {
      actions.forEach((type) => window.removeEventListener(type, unlock, true))
      cancelWait()
      run.current++
      audio.pause()
    }
  }, [])
  function open() {
    position(player.current!.currentTime || 0)
    show(true)
    panel.current?.showModal()
  }
  const label = {
    playing: '播放中',
    loading: '载入中',
    paused: '已暂停',
    blocked: '点击播放',
    error: '加载失败 · 点击重试',
  }[mode]
  const fill = (n: number) => ({ '--pct': n + '%' }) as CSSProperties
  return (
    <Radio.Provider
      value={{ player, mode, index, audible, open, toggle, film }}
    >
      <audio
        ref={player}
        loop={single}
        preload="auto"
        onTimeUpdate={(e) => {
          if (shown) position(e.currentTarget.currentTime)
        }}
        onEnded={() => {
          if (!single) tune(current.current + 1)
        }}
        onPlaying={() => {
          first.current = false
          status('playing')
        }}
        onWaiting={(e) => {
          const el = e.currentTarget
          if (el.paused || el.error || el.seeking) return
          status('loading')
          // After a real underrun, avoid repeatedly playing tiny fragments.
          if (
            !first.current &&
            el.currentTime > 0.2 &&
            el.duration - el.currentTime > 2 &&
            bufferedSeconds(el) < 0.4 &&
            !rebuffering.current
          ) {
            rebuffering.current = true
            el.pause()
            stopBuffer.current = waitForBuffer(el, 12, 5000, () => {
              rebuffering.current = false
              if (!el.error) play()
            })
          }
        }}
        onPause={(e) => {
          if (
            e.currentTarget.paused &&
            !e.currentTarget.ended &&
            !first.current &&
            !rebuffering.current
          )
            status('paused')
        }}
        onError={() => {
          cancelWait()
          first.current = false
          status('error')
        }}
      />
      {children}
      <dialog
        className="fm-panel"
        ref={panel}
        aria-label="夜班收音机"
        onClose={() => show(false)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') e.stopPropagation()
        }}
        onClick={(e) => {
          if (e.target === panel.current) panel.current.close()
        }}
      >
        {shown && (
          <div className="fm-unit">
            <div className="fm-name">
              <span>DAYBREAK</span>
              <strong>夜班收音机</strong>
              <button
                className="fm-close"
                aria-label="关闭收音机"
                onClick={() => panel.current?.close()}
              >
                <X size={20} />
              </button>
            </div>
            <div className="fm-box">
              <div className="fm-speaker" aria-hidden="true" />
              <div className="fm-glass">
                <div className="fm-scale" aria-hidden="true">
                  {[88, 92, 96, 100, 104, 108].map((n) => (
                    <span key={n}>{n}</span>
                  ))}
                  <i style={{ left: 5 + index * 15 + '%' }} />
                </div>
                <div className="fm-now" aria-live="polite">
                  <div>{title}</div>
                  <span>{artist}</span>
                </div>
              </div>
            </div>
            <div className="fm-meta">
              <span data-lit={audible}>{level === 0 ? '静音' : label}</span>
              <span>
                {clock(at)} / {clock(duration)}
              </span>
            </div>
            <input
              aria-label="播放进度"
              className="fm-track"
              type="range"
              min="0"
              max={duration}
              step=".1"
              value={Math.min(at, duration)}
              aria-valuetext={clock(at)}
              style={fill((100 * at) / duration)}
              onChange={(e) => {
                const t = +e.target.value
                player.current!.currentTime = t
                position(t)
              }}
            />
            <div className="fm-deck">
              <button
                aria-label="上一首"
                title="上一首"
                onClick={() => tune(index - 1)}
              >
                <SkipBack size={18} fill="currentColor" />
              </button>
              <button
                className="fm-play"
                aria-label={playing ? '暂停' : '播放'}
                onClick={() => (playing ? pause() : toggle())}
              >
                {playing ? (
                  <Pause size={19} fill="currentColor" />
                ) : (
                  <Play size={19} fill="currentColor" />
                )}
              </button>
              <button
                aria-label="下一首"
                title="下一首"
                onClick={() => tune(index + 1)}
              >
                <SkipForward size={18} fill="currentColor" />
              </button>
              <button
                className="fm-repeat"
                title={single ? '切换到列表循环' : '切换到单曲循环'}
                onClick={() => repeat(!single)}
              >
                {single ? <Repeat1 size={17} /> : <Repeat size={17} />}
                {single ? '单曲循环' : '列表循环'}
              </button>
            </div>
            <div className="fm-level">
              <button
                aria-label={level ? '静音' : '恢复音量'}
                onClick={() => setLevel(level ? 0 : lastVolume.current)}
              >
                {level ? <Volume2 size={17} /> : <VolumeX size={17} />}
              </button>
              <input
                type="range"
                aria-label="音乐音量"
                max="100"
                min="0"
                value={level}
                style={fill(level)}
                onChange={(e) => setLevel(+e.target.value)}
              />
              <span>{level}%</span>
            </div>
            <div className="fm-list-label">
              电台歌单 <i />
              {String(index + 1).padStart(2, '0')} / 07
            </div>
            <div className="fm-list">
              {tracks.map(([key, song, by, length], i) => (
                <button
                  key={key}
                  aria-pressed={index === i}
                  onClick={() => tune(i)}
                >
                  <span>
                    {i === index && audible ? (
                      <span className="fm-eq">
                        <i />
                        <i />
                        <i />
                      </span>
                    ) : (
                      '0' + (i + 1)
                    )}
                  </span>
                  <span>
                    {song}
                    <small>{by}</small>
                  </span>
                  <span>{clock(length)}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </dialog>
    </Radio.Provider>
  )
}

export function useFilmSound() {
  return useContext(Radio)!.film
}
