import { PUZZLES } from '../content/puzzles'
import { dueRelics, extraPuzzle, featured, hasNew, nextLesson, puzzleById, streak, today, type Save } from '../game/rules'
import { useSave } from '../game/store'
import { Case, go, inline, KIND, niceDate, openLesson, openPuzzle, RelicPicture, Squares } from '../ui'
import { Cabinet } from './Cabinet'

export function Home() {
  const save = useSave()
  const day = today(save)
  const puzzle = featured(day)
  const score = save.featured[day]
  const { round } = save
  const { count, graceReady } = streak(save.days, day)
  const relics = Object.values(save.relics)
  const woken = relics.filter(relic => relic.level > 0).length

  return (
    <>
      <Due save={save} />
      <Case>
        <div className="front">
          <div className="addr">
            <p className="kind">{niceDate(day)}</p>
            <h1>{puzzle.title}</h1>
            <p>{KIND[puzzle.kind]} puzzle of the day, about 5 minutes. It draws two finishes, and you keep one.</p>
            {score && (
              <>
                <Squares score={score} />
                <p>Done for today. The next one arrives tomorrow, and you can keep playing below.</p>
              </>
            )}
            {round ? (
              <button className="go" onClick={() => go('play')}>
                Carry on with {round.id === puzzle.id ? 'this puzzle' : `“${puzzleById[round.id].title}”`}
              </button>
            ) : !score && (
              <button className="go" onClick={() => openPuzzle(puzzle.id)}>Open today's puzzle</button>
            )}
          </div>
          <div className="slot"><RelicPicture id={score && puzzle.id} /></div>
        </div>
      </Case>
      <div className="stats">
        <span>
          <b>{count}</b>day{count === 1 ? '' : 's'} in a row
          {save.days.length > 0 && (graceReady ? ', grace day ready' : ', grace day used this week')}
        </span>
        <span><b>{relics.length}</b>of {PUZZLES.length} relics</span>
        <span><b>{woken}</b>creature{woken === 1 ? '' : 's'} woken</span>
        <span><b>{save.leaves}</b>gold lea{save.leaves === 1 ? 'f' : 'ves'}</span>
      </div>
      <h2>Keep going</h2>
      <p>Play as many as you like. Every puzzle holds its own relic.</p>
      <More save={save} day={day} />
      <h2>Your cabinet</h2>
      <Cabinet />
    </>
  )
}

// Says what the next recall will do without naming the relic: the name would give the pattern away.
function Due({ save }: { save: Save }) {
  const due = dueRelics(save, today(save))
  if (!due.length) return null
  const relics = due.map(id => save.relics[id])
  const text = [
    [relics.filter(r => !r.cracked && r.level === 0), 'a creature is ready to wake', 'creatures are ready to wake'],
    [relics.filter(r => !r.cracked && (r.level === 1 || r.level === 2)), 'a creature is ready to grow', 'creatures are ready to grow'],
    [relics.filter(r => r.cracked), 'a relic is ready to repair', 'relics are ready to repair'],
    [relics.filter(r => !r.cracked && r.level === 3), 'a radiant relic needs a polish', 'radiant relics need a polish'],
  ]
    .filter(([group]) => group.length)
    .map(([group, one, many]) => (group.length === 1 ? one : `${group.length} ${many}`))
    .join(', and ')
  return (
    <section className="due">
      <h2>{text[0].toUpperCase() + text.slice(1)}</h2>
      <p>Recall the concept to do it. You will find out which one it is by solving it.</p>
      <button className="go" onClick={() => openPuzzle(due[0])}>Start the recall</button>
    </section>
  )
}

function More({ save, day }: { save: Save; day: string }) {
  const lesson = nextLesson(save)
  return (
    <div className="more">
      {lesson && (
        <button onClick={() => openLesson(lesson)}>
          <b>Learn {inline(lesson)}</b>
          {save.lesson?.id === lesson ? 'Carry on with the lesson' : 'A hands-on lesson, no score'}
        </button>
      )}
      {(['algo', 'design'] as const).map(kind => (
        <button key={kind} onClick={() => openPuzzle(extraPuzzle(save, day, kind).id)}>
          <b>{KIND[kind]} round</b>
          {hasNew(save, day, kind) ? 'Find a relic you do not have' : 'Nothing new left, but you still draw a finish'}
        </button>
      ))}
    </div>
  )
}
