import type { AlgoPuzzle, DesignPuzzle } from '../content/puzzles'
import { finishRound, MAX_MISS, nextStep, pick, puzzleById, today, type Round } from '../game/rules'
import { update, useSave } from '../game/store'
import { Rich } from '../Rich'
import { act, Case, Choices, FIRST_CHOICE, go, KIND, openLesson, say } from '../ui'
import { Home } from './Home'

export const STEPS = {
  algo: ['Pattern', 'Insight', 'Steps', 'Cost', 'Debug'],
  design: ['Estimate', 'Design', 'Incident', 'Defend', 'Deep dive'],
}
const ALGO_QUESTIONS = [
  'Which pattern fits best?',
  'What is the key insight?',
  'Tap the steps in the order they run.',
  'What are the time and space complexity?',
  'This version has a bug. What is wrong?',
]
export const RECALL_STEP = { algo: 1, design: 3 } // answered in the player's own words first
const INCIDENT_STEP = 2

export function Play() {
  const { round } = useSave()
  if (!round) return <Home />

  const puzzle = puzzleById[round.id]
  const { step: at, solved, placed, slip } = round
  const names = STEPS[puzzle.kind]
  const step = puzzle.steps[at]
  const wrong = round.wrong[at]
  const shown = wrong.length >= MAX_MISS
  const last = at + 1 === names.length

  const choose = (option: number) => {
    let message = ''
    act(s => { message = pick(s, option) }, '#next', FIRST_CHOICE)
    say(message)
  }
  const next = () => {
    if (!last) {
      act(nextStep, '#q')
      document.querySelector('.step')!.scrollIntoView({ block: 'nearest' })
      return
    }
    update(s => finishRound(s, today(s)))
    go('done')
  }

  return (
    <Case>
      <div className="round">
        <div className="brief">
          <p><b>{KIND[puzzle.kind]}</b></p>
          <h1>{puzzle.title}</h1>
          <p><Rich text={puzzle.text} /></p>
          {puzzle.kind === 'algo' ? <Example puzzle={puzzle} /> : <Diagram puzzle={puzzle} round={round} />}
          <p className="next"><button onClick={() => openLesson(puzzle.id)}>Teach me this first</button></p>
        </div>
        <div className="step">
          <ol className="track">
            {names.map((name, i) => (
              <li
                key={name}
                className={round.score[i] !== undefined ? `r${round.score[i]}` : i === at ? 'now' : ''}
                aria-current={i === at ? 'step' : undefined}
              >
                {name}
              </li>
            ))}
          </ol>
          <h2 id="q" tabIndex={-1}><Rich text={step.ask ?? ALGO_QUESTIONS[at]} /></h2>
          {step.code && <pre tabIndex={0}>{step.code}</pre>}
          {step.note && <p className="fb"><Rich text={step.note} /></p>}
          {at === RECALL_STEP[puzzle.kind] && !round.open && !solved ? (
            <>
              <label htmlFor="words">Say it in your own words before you see the choices</label>
              <textarea
                id="words"
                placeholder="One sentence is enough"
                value={round.words[at] ?? ''}
                onChange={e => update(s => { s.round!.words[at] = e.target.value })}
              />
              <div className="row">
                <button className="go" onClick={() => act(s => { s.round!.open = true }, '#q')}>Show the choices</button>
              </div>
            </>
          ) : step.opts ? (
            <Choices options={step.opts} order={round.order[at]} wrong={wrong} solved={solved} shown={shown} onPick={choose} />
          ) : (
            <>
              <ol className="placed">{placed.map(k => <li key={k}><Rich text={step.order[k]} /></li>)}</ol>
              {!solved && (
                <div className="opts">
                  {round.order[at].filter(k => !placed.includes(k)).map(k => (
                    <button key={k} className={slip === k ? 'bad' : ''} onClick={() => choose(k)}>
                      <Rich text={step.order[k]} />
                      {slip === k && <small>Not yet. Something else has to happen first.</small>}
                    </button>
                  ))}
                </div>
              )}
              {solved && shown && (
                <p className="fb">
                  That was two misses, so here is the full order. Read it through once before you go on.
                </p>
              )}
            </>
          )}
          {solved && (
            <div className="next">
              <button className="go" id="next" onClick={next}>
                {last ? 'Finish and open the relic' : `Next: ${names[at + 1].toLowerCase()}`}
              </button>
            </div>
          )}
        </div>
      </div>
    </Case>
  )
}

const Example = ({ puzzle }: { puzzle: AlgoPuzzle }) => (
  <>
    <dl className="ex">
      <dt>Example</dt>
      <dd><code>{puzzle.input}</code></dd>
      <dt>Answer</dt>
      <dd><code>{puzzle.output}</code></dd>
    </dl>
    <p><Rich text={puzzle.note} /></p>
    <dl className="ex">
      <dt>Constraints</dt>
      <dd>{puzzle.limits}</dd>
    </dl>
  </>
)

// The gap is filled once the design step is answered, and the failing node lights up during the incident.
function Diagram({ puzzle, round }: { puzzle: DesignPuzzle; round: Round }) {
  const filled = round.step > 1 || (round.step === 1 && round.solved)
  const incident = round.step === INCIDENT_STEP && !round.solved
  return (
    <ol className="nodes">
      {puzzle.nodes.map((node, i) => {
        const gap = node === '?'
        const classes = [gap && (filled ? 'new' : 'gap'), incident && puzzle.hot === i && 'hot']
        return <li key={i} className={classes.filter(Boolean).join(' ')}>{gap && filled ? puzzle.fill : node}</li>
      })}
    </ol>
  )
}
