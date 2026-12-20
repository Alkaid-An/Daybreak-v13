'use client'
import { useVolume } from './volume-context'
import { useState } from 'react'
import { Corners, Turn } from './paper'
export function Hearing({
  order,
  notes,
  finish,
}: {
  order: () => void
  notes: () => void
  finish: () => void
}) {
  const { id, caption } = useVolume(),
    second = id === 619
  const [name, pick] = useState(''),
    [retry, again] = useState(false)
  const suspects = second
    ? ['谭爽', '汪兴业', '步薇', '范五', '黑桃 K']
    : ['楚慈', '丁当', '刁勇', '柳宛秋', '王乐']
  const answer = second ? '步薇' : '丁当'
  return (
    <div className="folder hearing">
      <div className="leaf">
        <div className="type">{caption}　　勘查完毕</div>
        <h2>{second ? '指认本案主谋' : '指认凶手'}</h2>
        <div className="photo502">
          <img
            src={second ? '/619/grove.webp' : '/ktv.webp'}
            alt={second ? '凤凰林' : '不夜宫后厨'}
          />
          <span>{caption} · 现场回顾</span>
        </div>
        <p className="inkline">
          {second
            ? '旧案的幕后人物和这一次主动策划的人，未必是同一个人。'
            : '看清楚，他最后见到的人，和登记在背包上的人，是同一个吗？'}
        </p>
        <div className="controls">
          <button onClick={order}>查时间线</button>
          <button onClick={notes}>查笔记</button>
        </div>
      </div>
      <div className="leaf">
        <div className="type">嫌疑人名单　/　单选</div>
        <h3>
          {second
            ? '谁主动策划了申晓奇绑架案，想借此取代江停？'
            : '谁隐瞒样品风险并将它交给冯宇光，导致他死亡？'}
        </h3>
        <div className="options">
          {suspects.map((v) => (
            <button
              key={v}
              aria-pressed={name === v}
              onClick={() => {
                again(false)
                pick(v)
              }}
            >
              {v}
            </button>
          ))}
        </div>
        {retry && (
          <p className="feedback" role="status">
            {second
              ? '证据不符。对照 5 月 9 日的搜索、照片背面的字和步家的对质记录。'
              : '证据不符。回看 19:12 的通话、19:15 的后门画面和交接录音。'}
          </p>
        )}
        <div className="controls">
          <button
            className="red-btn"
            disabled={!name}
            onClick={() => (name === answer ? finish() : again(true))}
          >
            确认指认
          </button>
        </div>
      </div>
    </div>
  )
}
import { Collect } from './review'
import type { Review } from './question-bank'
export function Exam({
  answers,
  commit,
  best,
  leave,
  items,
  change,
}: {
  items: Review[]
  change: (items: Review[]) => void
  answers: number[]
  commit: (a: number[], b: number) => void
  best: number
  leave: () => void
}) {
  const [idx, set] = useState(answers.length)

  const { questions, id, caption } = useVolume()
  const done = answers.length === questions.length
  const score = (a: number[]) =>
    a.filter((n, i) => n === questions[i][2]).length
  const question = questions[idx],
    answer = answers[idx] ?? -1
  function select(answer: number) {
    if (idx === answers.length) {
      const a = [...answers, answer]
      commit(a, a.length === questions.length ? Math.max(best, score(a)) : best)
    }
  }
  function jump(n: number) {
    set(n)
  }
  return (
    <div className="folder handbook exam">
      <div className="leaf">
        <div className="type">建宁市　·　禁毒教育手册</div>
        <h2>{question ? '现场应答' : '答题回顾'}</h2>
        <div className="photo502">
          <img
            src={
              '/' +
              (id === 619
                ? [
                    '619/shirt',
                    '619/inn',
                    '619/bend',
                    '619/album',
                    '619/study',
                    '619/grove',
                  ]
                : ['ktv', 'ktv', 'interview', 'interview', 'factory', 'desk'])[
                idx
              ] +
              '.webp'
            }
            alt="训练资料照"
          />
          <span>
            {question
              ? '情境 ' + (idx + 1) + ' / ' + questions.length
              : caption + ' · 随堂测验'}
          </span>
        </div>
        <div className="inkline">
          {question && answer >= 0
            ? question[3]
            : done
              ? '回翻左下角，复查每一题。'
              : '“如果今天收到这条消息的人是你呢？”'}
        </div>
      </div>
      <div className="leaf">
        {question ? (
          <>
            <div className="type">情境题　　{idx + 1} / 5</div>
            <h3>{question[0]}</h3>
            <div className="options">
              {question[1].map((v, i) => (
                <button
                  key={i}
                  aria-pressed={answer === i}
                  disabled={answer >= 0}
                  onClick={() => select(i)}
                >
                  {'ABC'[i]}　{v}
                </button>
              ))}
            </div>
            <Collect
              items={items}
              change={change}
              id={(id === 619 ? 20 : 15) + idx}
            />
            {answer >= 0 && (
              <p className="feedback" role="status">
                {answer === question[2]
                  ? '判断正确'
                  : '正确选项是 ' + 'ABC'[question[2]]}
                　请翻右下角
              </p>
            )}
          </>
        ) : (
          <>
            <h2>答对 {score(answers)} / 5 题</h2>
            <p>
              最佳成绩 {best} / 5　{best === 5 ? '已获得「识毒先锋」' : ''}
            </p>
            <div className="options">
              {questions.map(([q, , ,], i) => (
                <button key={i} onClick={() => jump(i)}>
                  {answers[i] === questions[i][2] ? '✓' : '×'}　回看第 {i + 1}{' '}
                  题
                </button>
              ))}
            </div>
            <div className="controls">
              <button
                onClick={() => {
                  commit([], best)
                  jump(0)
                }}
              >
                再练一次
              </button>
              <button className="red-btn" onClick={leave}>
                返回案件实战
              </button>
            </div>
          </>
        )}
      </div>
      <Corners
        kind="manual"
        left={idx ? () => jump(idx - 1) : undefined}
        right={question && answer >= 0 ? () => jump(idx + 1) : undefined}
        label={idx === 4 ? '翻至成绩' : '向后翻页'}
      />
    </div>
  )
}
