import { useState } from 'react'
import { FINISHES } from '../art'
import { RELICS, type Relic, type Step } from '../content/puzzles'
import {
  dueRelics, extraPuzzle, keepOffer, puzzleById, today, type Outcome, type RelicState, type Result,
} from '../game/rules'
import { useSave } from '../game/store'
import { Rich } from '../Rich'
import { act, Case, go, inline, niceDate, openLesson, openPuzzle, Practice, RelicPicture, Squares, Swatch } from '../ui'
import { Home } from './Home'
import { RECALL_STEP, STEPS } from './Play'

function headline(outcome: Outcome, { name, creature, how }: Relic, { level, cracked, due }: RelicState) {
  const on = niceDate(due)
  const text: Record<Outcome, [title: string, detail: string]> = {
    found: [`You found the ${name}`, `Something is asleep inside. Recall this from ${on}, and the ${creature} wakes.`],
    foundCracked: ['You found a cracked relic', `It is the ${name}. An answer had to be shown, so it cracked. You can repair it from ${on}.`],
    woke: [`The ${creature} is awake`, `You remembered. ${how} It can grow from ${on}.`],
    grew: [`The ${creature} is fully grown`, `The ${name} is now gilded. One more recall from ${on} brings out its final form.`],
    final: [`The ${creature} reached its final form`, `The ${name} is radiant. It asks for another recall from ${on}.`],
    kept: [`The ${creature} still shines`, `You have really kept this one. See it again from ${on}.`],
    repaired: [`The ${name} is whole again`, level ? `The ${creature} is up from its nap and can go on growing from ${on}.` : `The ${creature} is still asleep inside. It can wake from ${on}.`],
    cracked: [`The ${name} cracked`, `An answer had to be shown. The ${creature} ${level ? 'keeps its size and naps' : 'sleeps on'} until you repair it, from ${on}.`],
    stillCracked: ['Not repaired yet', `An answer had to be shown, so the ${name} is still cracked. Try again from ${on}.`],
    practice: ['Practice done', `The ${name} was not due, so nothing about it changed level. ${cracked ? 'It can be repaired' : 'Its next recall counts'} from ${on}.`],
  }
  return text[outcome]
}

// The right answer to a step, as one line of the recap.
function answerText(step: Step) {
  if (step.order) return `${step.order.join('. ')}.`
  const [answer] = step.opts[0]
  return /[.?!]$/.test(answer) ? answer : `${answer}.`
}

export function Done() {
  const save = useSave()
  const { last } = save
  if (!last) return <Home />

  const day = today(save)
  const puzzle = puzzleById[last.id]
  const relic = RELICS[last.id]
  const [title, detail] = headline(last.outcome, relic, save.relics[last.id])
  const due = dueRelics(save, day)
  const other = puzzle.kind === 'algo' ? 'design' : 'algo'
  const recall = RECALL_STEP[puzzle.kind]
  const words = last.words[recall]?.trim()

  return (
    <div className="done">
      <Case>
        <div className="front">
          <div className="addr">
            <p className="kind">{relic.concept}</p>
            <h1>{title}</h1>
            <p>{detail}</p>
            <Squares score={last.score} />
            {last.minutes > 0 && <p>Finished in {last.minutes} minute{last.minutes === 1 ? '' : 's'}.</p>}
            <Drawn last={last} />
            <div className="row">
              {due.length ? (
                <button className="go" onClick={() => openPuzzle(due[0])}>Next recall, {due.length} ready</button>
              ) : (
                <button className="go" onClick={() => openPuzzle(extraPuzzle(save, day, other).id)}>
                  Play {other === 'algo' ? 'an algorithm' : 'a system design'} round
                </button>
              )}
              {last.score.some(misses => misses > 0) && (
                <button onClick={() => openLesson(last.id)}>Learn {inline(last.id)}</button>
              )}
              <CopyResult last={last} />
              <button onClick={() => go('home')}>Home</button>
            </div>
          </div>
          <div className="slot"><RelicPicture id={last.id} /></div>
        </div>
      </Case>
      <div className="recap">
        <div>
          <h2>What to remember</h2>
          <ol>
            {puzzle.steps.map((step, i) => (
              <li key={i}><b>{STEPS[puzzle.kind][i]}:</b> <Rich text={answerText(step)} /></li>
            ))}
          </ol>
          <h3>Watch out</h3>
          <p><Rich text={puzzle.trap} /></p>
          <h3>Follow-up you may get</h3>
          <p><Rich text={puzzle.talk} /></p>
        </div>
        <div>
          {words && (
            <>
              <h2>In your words</h2>
              <p>{words}</p>
              <h3>Compare with</h3>
              <p><Rich text={puzzle.steps[recall].opts![0].join(' ')} /></p>
            </>
          )}
          {puzzle.kind === 'algo' ? (
            <>
              <h2>The code</h2>
              <pre tabIndex={0}>{puzzle.code}</pre>
              <h3>Now write it yourself</h3>
              <p>These LeetCode problems use the same pattern: <Practice problems={puzzle.practice} />.</p>
            </>
          ) : (
            <>
              <h2>The design</h2>
              <p><Rich text={puzzle.steps[1].opts![0][1]} /></p>
              <h3>When it broke</h3>
              <p><Rich text={puzzle.steps[2].opts![0][1]} /></p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function Drawn({ last: { offer, kept, gotLeaf, before } }: { last: Result }) {
  if (!offer.length) return null
  if (offer.length === 1) {
    const name = FINISHES[offer[0]].name.toLowerCase()
    return <p>{gotLeaf ? `You drew ${name} again, so it became a gold leaf.` : `You drew a new finish: ${name}.`}</p>
  }
  return (
    <>
      <p><b>Today's puzzle drew two finishes. Keep one.</b></p>
      <div className="row pickfin">
        {offer.map((finish, i) => (
          <button key={finish} aria-pressed={kept === i} onClick={() => act(s => keepOffer(s, i))}>
            <Swatch finish={finish} />
            {FINISHES[finish].name}
            {before.owned.includes(finish) && ', becomes a gold leaf'}
          </button>
        ))}
      </div>
    </>
  )
}

function CopyResult({ last }: { last: Result }) {
  const [label, setLabel] = useState('Copy result')
  const copy = async () => {
    const squares = last.score.map(misses => ['🟩', '🟨', '🟥'][misses]).join('')
    try {
      await navigator.clipboard.writeText(`Daily Leet, ${niceDate(last.day)}\n${puzzleById[last.id].title}\n${squares}`)
      setLabel('Copied')
    } catch {
      setLabel('Copying is blocked here')
    }
  }
  return <button onClick={copy}>{label}</button>
}
