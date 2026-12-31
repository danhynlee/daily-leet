import { useState } from 'react'
import { newSave, today } from '../game/rules'
import { getSave, update } from '../game/store'
import { act, go, niceDate, say } from '../ui'

const REASONS: [title: string, reason: string, guess?: boolean][] = [
  ['Recall, not full code','Interviews turn on spotting the pattern and explaining it. Pulling an answer from memory also makes it stick better than rereading (the testing effect, Roediger and Karpicke, 2006). The cost is no practice at typing out solutions, so each algorithm puzzle ends with links to LeetCode problems on the same pattern.'],
  ['Learn, solve, remember','You cannot recall what you never learned. Lessons walk through a worked example and hand you the controls, because beginners learn more from worked examples than from solving cold (Sweller and Cooper, 1985). The puzzle then uses a different problem, to check that the idea carries over.'],
  ['Lessons have no score','You can miss as often as you like, and a finished lesson counts for your streak. Relics still come only from solving, so the cabinet stays honest.', true],
  ['Your own words first','One step in each round hides the choices until you have had a go. Otherwise multiple choice only trains you to recognise an answer.'],
  ['Every wrong answer explains itself','The wrong choices are plausible mistakes, each with its own reason. Knowing why an option fails is what an interviewer asks next.'],
  ['Debugging and deep dives','The last step is a buggy version of the code, or an implementation question on locks, keys or queries. Interviewers go there once your first answer is right.'],
  ['The topic stays hidden','Puzzles are mixed and never name the pattern up front. Mixing makes practice feel harder, but improves choosing the right method later (interleaving, Rohrer and Taylor, 2007).'],
  ['Creatures wake when you remember','Practice spread over days lasts longer than practice in one sitting (Cepeda and others, 2006). Solving earns the relic, but only recalling it later wakes the creature, so it is an honest reason to return.'],
  ['Gaps of 2, 7 and 30 days','Spacing itself is well supported. Studies disagree on whether growing gaps beat equal ones, and these exact numbers are ours to tune with real play.', true],
  ['A miss cracks the relic','If an answer has to be shown, the relic cracks and can be repaired 2 days later. It keeps its level, and creatures never die or leave. Counting a second try as solved is a guess.', true],
  ['Relics act out their concepts','Each relic and creature behaves the way its idea does, as a memory hook. The relic shows what you solved, and the creature shows what you still remember.', true],
  ['Luck only changes the finish','Six finishes at equal odds are the gacha part. Luck never decides which relic you get or how far it grows, so a good draw cannot be mistaken for knowledge.', true],
  ['Recalls do not name the relic','The game says a creature is ready, but not which one. Naming it would give the pattern away before you start.'],
  ['A streak with a grace day','One missed day a week is forgiven automatically. The streak unlocks nothing, so breaking it never costs you a creature.'],
  ['One featured puzzle, no limit','Everyone gets the same puzzle on the same date, so results can be compared. Extra rounds are always open, because a daily limit would block learning.'],
  ['About five minutes','A fifth, more technical step may push it a little over. Nobody has timed it yet, so the result screen shows how long you took.', true],
]

export const Why = () => (
  <>
    <h1>How it works, and why</h1>
    <p>
      Five short steps, no clock. Two wrong picks on a step and the answer is shown. Items marked “Guess” are choices to
      test, not settled facts.
    </p>
    <div className="why">
      {REASONS.map(([title, reason, guess]) => (
        <div key={title}>
          <h3>{title}{guess && <> <span className="guess">Guess</span></>}</h3>
          <p>{reason}</p>
        </div>
      ))}
    </div>
    <h2>Your progress</h2>
    <p>Progress is saved in this browser only.</p>
    <div className="row">
      {import.meta.env.DEV && [1, 5].map(days => (
        <button key={days} onClick={() => skip(days)}>Skip ahead {days} day{days > 1 && 's'}</button>
      ))}
      <Erase />
    </div>
  </>
)

// For testing recalls without waiting. Only shown while developing.
function skip(days: number) {
  act(s => { s.shift += days })
  say(`It is now ${niceDate(today(getSave()))}`)
}

function Erase() {
  const [sure, setSure] = useState(false)
  const erase = () => {
    if (!sure) return setSure(true)
    update(s => Object.assign(s, newSave()))
    go('home')
  }
  return <button onClick={erase}>{sure ? 'Tap again to erase everything' : 'Erase my progress'}</button>
}
