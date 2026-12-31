import { FOUNDATIONS, LESSONS, PATH } from '../content/lessons'
import { RELICS } from '../content/puzzles'
import { conceptOf, finishLesson, nextLesson, showCard, today } from '../game/rules'
import { getSave, update, useSave } from '../game/store'
import { Rich } from '../Rich'
import { SIMS } from '../sims'
import { act, Case, Choices, FIRST_CHOICE, go, inline, openLesson, openPuzzle, Practice, RelicPicture, say } from '../ui'

export function Learn() {
  const { learned } = useSave()
  return (
    <>
      <h1>Learn</h1>
      <p>
        Learn a concept by doing it, solve its puzzle to earn the relic, then recall it days later to wake the creature.
        Take them in order, or jump to whatever you have forgotten. You have finished {Object.keys(learned).length} of{' '}
        {Object.keys(LESSONS).length} lessons.
      </p>
      {PATH.map(({ title, ids }) => (
        <section key={title}>
          <h2>{title}</h2>
          <ol className="path">{ids.map(id => <Concept key={id} id={id} />)}</ol>
        </section>
      ))}
    </>
  )
}

function Concept({ id }: { id: string }) {
  const { learned, lesson, relics } = useSave()
  const relic = relics[id]
  const hasPuzzle = id in RELICS
  const steps: [name: string, done: boolean][] = [['Learn', id in learned]]
  if (hasPuzzle) steps.push(['Solve', !!relic && !relic.cracked], ['Remember', relic?.level > 0])
  return (
    <li className={hasPuzzle ? '' : 'plain'}>
      {hasPuzzle && <RelicPicture id={id} />}
      <div>
        <h3>{conceptOf(id)}</h3>
        <ol className="track">{steps.map(([name, done]) => <li key={name} className={done ? 'r0' : ''}>{name}</li>)}</ol>
        <div className="row">
          <button className={learned[id] ? '' : 'go'} onClick={() => openLesson(id)}>
            {lesson?.id === id ? 'Carry on' : learned[id] ? 'Read again' : 'Start the lesson'}
          </button>
          {hasPuzzle && <button onClick={() => solve(id)}>{relic ? 'Practise' : 'Try the puzzle'}</button>}
        </div>
      </div>
    </li>
  )
}

// Opens a concept's puzzle, going back to the round if it is already under way.
const solve = (id: string) => (getSave().round?.id === id ? go('play') : openPuzzle(id))

export function Lesson() {
  const { lesson } = useSave()
  if (!lesson) return <Learn />

  const { id, at, done, sim } = lesson
  const cards = LESSONS[id]
  const card = cards[at]
  const last = at + 1 === cards.length
  const play = card.play ? SIMS[card.play] : null

  const answer = (k: number) => {
    say(`${k === 0 ? 'Right.' : 'Not this one.'} ${card.opts![k][1]}`)
    act(s => {
      if (k === 0) s.lesson!.done = true
      else s.lesson!.wrong.push(k)
    }, '#next', FIRST_CHOICE)
  }
  const move = (m: string) => {
    act(s => {
      play!.act(s.lesson!.sim!, m)
      s.lesson!.done = !!s.lesson!.sim!.done
    }, '#next', `[data-move="${m}"]`, '[data-move]')
    say(getSave().lesson!.sim!.msg!)
  }
  const next = () => {
    if (!last) {
      act(s => showCard(s, id, at + 1), '#q')
      document.querySelector('.step')!.scrollIntoView({ block: 'nearest' })
      return
    }
    update(s => finishLesson(s, today(s)))
    go('learned')
  }

  const [codeStart, codeEnd] = card.code?.split('____') ?? []
  return (
    <Case>
      <div className="step lesson">
        <p className="kind">{conceptOf(id)} lesson, {at + 1} of {cards.length}</p>
        <progress max={cards.length} value={at + (done ? 1 : 0)} aria-label="Lesson progress" />
        <h2 id="q" tabIndex={-1}><Rich text={card.h} /></h2>
        {card.t && <p><Rich text={card.t} /></p>}
        {card.code && (
          <pre tabIndex={0}>
            {codeStart}
            {codeEnd !== undefined && (done ? card.opts![0][0] : <mark>____</mark>)}
            {codeEnd}
          </pre>
        )}
        {play && sim && (
          <div className="sim">
            {play.view(sim)}
            {sim.msg && <p className={sim.bad ? 'no' : ''}>{sim.msg}</p>}
            {!done && (
              <div className="row">
                {play.moves(sim).map(([m, label]) => (
                  <button key={m} data-move={m} onClick={() => move(m)}>{label}</button>
                ))}
              </div>
            )}
          </div>
        )}
        {card.opts && (
          <Choices options={card.opts} order={lesson.order} wrong={lesson.wrong} solved={done} onPick={answer} />
        )}
        {done && (
          <div className="next">
            <button className="go" id="next" onClick={next}>{last ? 'Finish the lesson' : 'Next'}</button>
          </div>
        )}
      </div>
    </Case>
  )
}

export function Learned() {
  const save = useSave()
  const id = save.open
  if (!id || !save.learned[id]) return <Learn />

  const relic = RELICS[id]
  const found = save.relics[id]
  const more = nextLesson(save)
  return (
    <Case>
      <div className="front">
        <div className="addr">
          <p className="kind">Lesson finished</p>
          <h1>You learned {inline(id)}</h1>
          <p>
            {!relic ? (
              <>
                Foundations have no relic. To practise in code, these LeetCode problems use it:{' '}
                <Practice problems={FOUNDATIONS[id].practice} />.
              </>
            ) : found ? (
              `You already have the ${relic.name}. Practise its puzzle now, or let the next recall test you.`
            ) : (
              `Now use it on a problem you have not seen. Solving it earns the ${relic.name}, with something asleep inside.`
            )}
          </p>
          <div className="row">
            {relic ? (
              <button className="go" onClick={() => solve(id)}>{found ? 'Practise the puzzle' : 'Play its puzzle'}</button>
            ) : more && (
              <button className="go" onClick={() => openLesson(more)}>Next: {inline(more)}</button>
            )}
            <button onClick={() => go('learn')}>Back to the path</button>
          </div>
        </div>
        {relic && <div className="slot"><RelicPicture id={id} /></div>}
      </div>
    </Case>
  )
}
