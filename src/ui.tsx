import type { ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { emptySvg, FINISHES, relicSvg, type Finish } from './art'
import type { Option, ProblemLink } from './content/puzzles'
import { conceptOf, showCard, startRound } from './game/rules'
import { update, useSave } from './game/store'
import { Rich } from './Rich'

/* Moving around and announcing changes */

// Switches view straight away, so a change to the save just before it shows in the same render.
export function go(view: string) {
  if (location.hash !== `#${view}`) history.pushState(null, '', `#${view}`)
  dispatchEvent(new HashChangeEvent('hashchange'))
}

// Changes the save, then moves keyboard focus to the first selector that matches the updated page.
export function act(change: Parameters<typeof update>[0], ...focus: string[]) {
  flushSync(() => update(change))
  for (const selector of focus) {
    const target = document.querySelector<HTMLElement>(`main ${selector}`)
    if (target) return target.focus({ preventScroll: selector === '#q' })
  }
}
export const FIRST_CHOICE = '.opts button:not(:disabled)'

// Reads a message to screen readers.
export function say(message: string) {
  document.getElementById('live')!.textContent = message.replace(/`/g, '')
}

export function openPuzzle(id: string) {
  update(s => startRound(s, id))
  go('play')
}
export function openLesson(id: string) {
  update(s => {
    if (s.lesson?.id !== id) showCard(s, id, 0)
  })
  go('lesson')
}

/* Text */

export const KIND = { algo: 'Algorithm', design: 'System design' }

export const niceDate = (day: string) =>
  new Date(day + 'T12:00').toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' })

// A concept name in the middle of a sentence.
export const inline = (id: string) =>
  conceptOf(id).replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase()).replace('big O', 'Big O')

/* Shared pieces */

export const Case = ({ children }: { children: ReactNode }) => <section className="case">{children}</section>

// Shows the relic as the player has it, its outline if they have not found it, or an empty plinth without an id.
export function RelicPicture({ id }: { id?: string }) {
  const { relics } = useSave()
  const svg = id && relics[id] ? relicSvg(id, relics[id]) : emptySvg(id)
  return <div dangerouslySetInnerHTML={{ __html: svg }} />
}

export function Swatch({ finish }: { finish: Finish }) {
  const { l, b, d } = FINISHES[finish]
  return <i className="sw" style={{ background: `linear-gradient(135deg,${l} 0 33%,${b} 33% 67%,${d} 67%)` }} />
}

export const Squares = ({ score }: { score: number[] }) => (
  <div
    className="score"
    role="img"
    aria-label={score.map((x, i) => `Step ${i + 1}: ${['first try', 'second try', 'shown'][x]}`).join(', ')}
  >
    {score.map((x, i) => <i key={i} className={`s${x}`} />)}
  </div>
)

export const Practice = ({ problems }: { problems: ProblemLink[] }) =>
  problems.map(([number, title], i) => (
    <span key={number}>
      {i > 0 && ' and '}
      <a
        href={`https://leetcode.com/problems/${title.toLowerCase().replace(/[ -]+/g, '-')}/`}
        target="_blank"
        rel="noopener"
      >
        {number}. {title}
      </a>
    </span>
  ))

// Answer buttons with their feedback, for puzzles and lessons. The first option is the right one.
export function Choices({ options, order, wrong, solved, shown = false, onPick }: {
  options: Option[]
  order: number[]
  wrong: number[]
  solved: boolean
  shown?: boolean // the answer was given away
  onPick: (option: number) => void
}) {
  return (
    <div className="opts">
      {order.map(k => {
        const [answer, feedback] = options[k]
        const bad = wrong.includes(k)
        const good = solved && k === 0
        return (
          <button
            key={k}
            className={bad ? 'bad' : good ? 'good' : solved ? 'off' : ''}
            disabled={bad || solved}
            onClick={() => onPick(k)}
          >
            <Rich text={answer} />
            {(bad || good) && (
              <small>
                <b>{bad ? 'Not this one.' : shown ? 'This is the answer.' : 'Right.'}</b> <Rich text={feedback} />
              </small>
            )}
          </button>
        )
      })}
    </div>
  )
}
