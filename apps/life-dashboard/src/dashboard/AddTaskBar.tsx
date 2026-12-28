import { useCallback, useRef, useState } from 'react'
import { TOPICS } from '../data/demo'
import type { Topic } from '../data/types'
import { pad } from '../lib/date'
import { ClockIcon, TagIcon, TopicEmoji } from './icons'
import { Popover } from './Popover'

type Props = {
  onAdd: (task: { name: string; time: string; topic: Topic }) => void
  onError: (message: string) => void
}
const HALF_HOURS = Array.from({ length: 33 }, (_, i) => `${pad(7 + Math.floor(i / 2))}:${i % 2 ? '30' : '00'}`)

export function AddTaskBar({ onAdd, onError }: Props) {
  const [name, setName] = useState('')
  const [time, setTime] = useState('')
  const [topic, setTopic] = useState<Topic>('Other')
  const [menu, setMenu] = useState<{ kind: 'topic' | 'time'; anchor: HTMLElement } | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const closeMenu = useCallback(() => setMenu(null), [])

  const toggle = (kind: 'topic' | 'time', anchor: HTMLElement) => setMenu(menu?.kind === kind ? null : { kind, anchor })
  const pickTime = (value: string) => {
    setTime(value)
    closeMenu()
    input.current?.focus()
  }
  const add = () => {
    if (!name.trim()) return
    onAdd({ name: name.trim(), time, topic })
    setName('')
    setTime('')
  }

  return (
    <div className="add">
      <input
        type="text"
        ref={input}
        placeholder="Add a task…"
        aria-label="Add a task"
        dir="auto"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && add()}
      />
      {}
      <button className="pk pki" aria-haspopup="menu" aria-label={'Topic: ' + topic} title={'Topic: ' + topic} onClick={(e) => toggle('topic', e.currentTarget)}>
        {topic === 'Other' ? <TagIcon /> : <TopicEmoji topic={topic} />}
      </button>
      <button className={'pk pki' + (time ? ' pkon' : '')} aria-haspopup="menu" aria-label={time ? 'Time ' + time : 'Set a time'} title={time ? 'Time ' + time : 'Set a time'} onClick={(e) => toggle('time', e.currentTarget)}>
        <ClockIcon />
        {time && <span className="pkt">{time}</span>}
      </button>
      <button className="plus" aria-label="Add task" onClick={add}>
        +
      </button>

      {menu?.kind === 'topic' && (
        <Popover anchor={menu.anchor} onClose={closeMenu}>
          {TOPICS.map((t) => (
            <button
              className={t.name === topic ? 'pi2 cur' : 'pi2'}
              key={t.name}
              onClick={() => {
                setTopic(t.name)
                closeMenu()
                input.current?.focus()
              }}
            >
              <TopicEmoji topic={t.name} />
              {t.name}
              <small>{t.name === topic && '✓'}</small>
            </button>
          ))}
        </Popover>
      )}
      {menu?.kind === 'time' && (
        <Popover anchor={menu.anchor} onClose={closeMenu}>
          <TimeMenu time={time} onPick={pickTime} onError={onError} />
        </Popover>
      )}
    </div>
  )
}

type TimeProps = { time: string; onPick: (time: string) => void; onError: (message: string) => void }

function TimeMenu({ time, onPick, onError }: TimeProps) {
  const [exact, setExact] = useState('')
  const setExactTime = () => {
    const m = /^(\d{1,2}):?(\d{2})$/.exec(exact.trim())
    if (m && +m[1] < 24 && +m[2] < 60) onPick(`${pad(+m[1])}:${m[2]}`)
    else onError('Use HH:MM')
  }
  return (
    <>
      <div className="ph">Time</div>
      <div className="tms">
        {HALF_HOURS.map((t) => (
          <button className={t === time ? 'pi2 cur' : 'pi2'} key={t} onClick={() => onPick(t)}>
            {t}
          </button>
        ))}
      </div>
      <div className="dt">
        <input
          type="text"
          inputMode="numeric"
          placeholder="HH:MM"
          maxLength={5}
          aria-label="Exact time"
          value={exact}
          onChange={(e) => setExact(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && setExactTime()}
        />
        <button onClick={setExactTime}>Set</button>
      </div>
      {time && (
        <button className="pi2" onClick={() => onPick('')}>
          No time
        </button>
      )}
    </>
  )
}
