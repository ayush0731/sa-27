import { useEffect, useState, type CSSProperties } from 'react'
import { daysUntil, shortDate, weekday } from './dates'
import { live, type Trip } from './model'
import { INDIA_MATCHES } from './seed'
import { Ground, Plates } from './ui'

type Match = (typeof INDIA_MATCHES)[number]
/** One line of a replay, and where the ball is on the 400 by 400 ground when it shows. */
type Beat = [line: string, x: number, y: number]

// Keyed by match date. A match without a story still gets a poster and a countdown.
const STORIES: Record<string, { button: string; beats: Beat[]; ending: string; after: string }> = {
  '2027-10-07': {
    button: 'Remember 19 Nov 2023?',
    beats: [
      ['Ten matches. Ten wins.', 200, 235],
      ['One final left, at home, in Ahmedabad.', 200, 165],
      ['Travis Head made 137.', 60, 90],
      ['A stadium in blue went silent.', 60, 90],
      ['Now it is Australia again. At a World Cup.', 200, 235],
    ],
    ending: 'Settle it.',
    after: 'Newlands, 7 October. Be loud.',
  },
  '2027-10-10': {
    button: 'Relive the last ball of 2007',
    beats: [
      ['This ground. 24 September 2007. The World T20 final.', 200, 235],
      ['Pakistan need 6 from 4 balls. One wicket left.', 200, 235],
      ['Joginder Sharma runs in to Misbah.', 200, 165],
      ['Misbah scoops it. It goes up, and up.', 262, 105],
      ['Sreesanth is under it.', 290, 72],
    ],
    ending: 'Caught!',
    after: 'India, world champions by 5 runs. Same ground, same opponent, 10 October.',
  },
}
const BEAT_MS = 2100
const COLOURS: Record<string, string> = { Australia: '#8a6200', Pakistan: '#07613a', Afghanistan: '#8f1d2c' }

export function BigMatches({ trip }: { trip: Trip }) {
  const planned = new Set(live(trip.stops).filter((s) => s.kind === 'match').map((s) => s.date))
  const matches = INDIA_MATCHES.filter((m) => planned.has(m.date) && daysUntil(m.date) >= 0)
  if (matches.length === 0) return null
  return (
    <ul className="posters" aria-label="Your India matches">
      {matches.map((m) => <Poster key={m.date} match={m} />)}
    </ul>
  )
}

function Poster({ match }: { match: Match }) {
  const story = STORIES[match.date]
  const [step, setStep] = useState<number | null>(null)
  const beat = step === null ? undefined : story?.beats[step]
  const ended = step !== null && !beat

  useEffect(() => {
    if (!beat) return
    const timer = setTimeout(() => setStep((s) => s! + 1), BEAT_MS)
    return () => clearTimeout(timer)
  }, [beat])
  useEffect(() => { if (ended) navigator.vibrate?.([80, 60, 240]) }, [ended])

  const [, x, y] = beat ?? story?.beats.at(-1) ?? ['', 200, 235]
  return (
    <li
      className="poster" data-playing={step !== null}
      style={{ '--them': COLOURS[match.opponent] ?? '#2f4a3d' } as CSSProperties}
    >
      <Ground>
        {step !== null && <circle className="ball" r="9" style={{ transform: `translate(${x}px, ${y}px)` }} />}
      </Ground>
      {ended && <Confetti />}
      <p className="poster-when">
        <strong>{weekday(match.date)} {shortDate(match.date)}, 1:30 pm IST</strong>
        {match.venue}, {match.city}
      </p>
      {step === null && (
        <div className="poster-body">
          <h2>India <span>v {match.opponent}</span></h2>
          <Countdown date={match.date} />
        </div>
      )}
      <div className="poster-body replay" aria-live="polite">
        {beat && <p key={step} className="beat">{beat[0]}</p>}
        {ended && <><p className="ending">{story!.ending}</p><p>{story!.after}</p></>}
      </div>
      {story && (
        <button type="button" className={step === null ? 'primary' : ''} onClick={() => setStep(step === null ? 0 : null)}>
          {step === null ? story.button : ended ? 'Back to the countdown' : 'Skip'}
        </button>
      )}
    </li>
  )
}

/** Ticks towards the first ball: 10:00 in South Africa, which is UTC+2 all year. */
function Countdown({ date }: { date: string }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const left = Math.floor((Date.parse(`${date}T10:00:00+02:00`) - now) / 1000)
  if (left <= 0) return <p className="ending">Match day!</p>
  const parts: [number, string][] = [
    [Math.floor(left / 86_400), 'days'], [Math.floor(left / 3600) % 24, 'hours'],
    [Math.floor(left / 60) % 60, 'min'], [left % 60, 'sec'],
  ]
  return (
    <div className="first-ball" role="timer" aria-label="Time to the first ball">
      {parts.map(([value, unit]) => <div key={unit}><Plates value={value} unit={unit} pad={2} /><small>{unit}</small></div>)}
    </div>
  )
}

/** Fixed spread, so a re-render does not reshuffle the pieces. */
const Confetti = () => (
  <div className="confetti" aria-hidden="true">
    {Array.from({ length: 36 }, (_, i) => (
      <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 9) * 0.11}s`, animationDuration: `${1.8 + (i % 5) * 0.3}s` }} />
    ))}
  </div>
)
