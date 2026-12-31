import { PUZZLES, RELICS } from '../content/puzzles'
import { FOUNDATIONS, LESSONS, PATH } from '../content/lessons'
import { FINISHES, type Finish } from '../art'
import { SIMS, type SimState } from '../sims'

// Every function that takes a save as `s` may change it in place; the store hands it a copy.

export interface RelicState {
  level: number // 0 asleep, 1 awake, 2 grown, 3 final form
  cracked: boolean
  worn: Finish | null
  owned: Finish[]
  found: string
  seen: string
  due: string
}

export interface Round {
  id: string
  step: number
  order: number[][] // shuffled option order for each step
  wrong: number[][] // wrong picks for each step
  placed: number[] // options placed so far in the ordering step
  slip: number | null
  solved: boolean
  open: boolean // the choices are showing on a recall step
  words: Record<number, string>
  score: number[] // misses per step; MAX_MISS means the answer was shown
  startedAt: number
}

export type Outcome =
  | 'found' | 'foundCracked' | 'woke' | 'grew' | 'final' | 'kept'
  | 'repaired' | 'cracked' | 'stillCracked' | 'practice'

export interface Result {
  id: string
  score: number[]
  words: Record<number, string>
  outcome: Outcome
  day: string
  offer: Finish[] // drawn finishes; two for the featured puzzle, of which one is kept
  kept: number
  gotLeaf: boolean
  before: { worn: Finish | null; owned: Finish[]; leaves: number }
  minutes: number // 0 when the round sat open too long to be meaningful
}

export interface LessonProgress {
  id: string
  at: number
  order: number[]
  wrong: number[]
  done: boolean
  sim: SimState | null
}

export interface Save {
  shift: number // days skipped ahead, for testing
  days: string[] // days with a finished round or lesson
  relics: Record<string, RelicState>
  leaves: number
  featured: Record<string, number[]> // day to score of its featured puzzle
  round: Round | null
  last: Result | null
  open: string | null // the relic or finished lesson being looked at
  learned: Record<string, string> // lesson id to the day it was finished
  lesson: LessonProgress | null
}

export const newSave = (): Save => ({
  shift: 0, days: [], relics: {}, leaves: 0, featured: {},
  round: null, last: null, open: null, learned: {}, lesson: null,
})

export const MAX_MISS = 2 // wrong picks before a step is revealed
export const LEAF_PRICE = 3 // gold leaves that buy one finish
const GAPS = [2, 7, 30, 30] // days until a relic at this level is ready for its next recall
const REPAIR = 2 // days until a cracked relic can be repaired
const FINISH_IDS = Object.keys(FINISHES) as Finish[]

export const puzzleById = Object.fromEntries(PUZZLES.map(p => [p.id, p]))
export const conceptOf = (id: string) => (RELICS[id] ?? FOUNDATIONS[id]).concept

/* Dates are the player's own calendar days, written YYYY-MM-DD. */

export function today(s: Save) {
  const d = new Date()
  d.setDate(d.getDate() + s.shift)
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-')
}
const dayNumber = (day: string) => Date.parse(day) / 864e5
export const addDays = (day: string, n: number) =>
  new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10)

// Days in a row. One missed day a week is forgiven automatically; it holds the streak but adds nothing.
export function streak(days: string[], day: string) {
  let count = 0
  let previous: number | null = null
  let grace: number | null = null
  const forgive = (missed: number) => {
    if (grace !== null && missed - grace < 7) return false
    grace = missed
    return true
  }
  for (const d of days.map(dayNumber).sort((a, b) => a - b)) {
    const gap = previous === null ? 0 : d - previous
    count = gap === 1 || (gap === 2 && forgive(d - 1)) ? count + 1 : 1
    previous = d
  }
  const now = dayNumber(day)
  const gap = previous === null ? Infinity : now - previous
  if (gap > 2 || (gap === 2 && !forgive(now - 1))) count = 0
  return { count, graceReady: grace === null || now - grace >= 7 }
}

/* Choosing puzzles */

const puzzleAt = (n: number) => PUZZLES[((n % PUZZLES.length) + PUZZLES.length) % PUZZLES.length]
export const featured = (day: string) => puzzleAt(dayNumber(day)) // the same puzzle for everyone on a date

export const dueRelics = (s: Save, day: string) =>
  Object.keys(s.relics)
    .filter(id => s.relics[id].due <= day)
    .sort((a, b) => s.relics[a].due.localeCompare(s.relics[b].due))

export const hasNew = (s: Save, day: string, kind: string) =>
  PUZZLES.some(p => p.kind === kind && !s.relics[p.id] && p !== featured(day))

// Walks backwards from today, so extras avoid the puzzles that are about to be featured.
export function extraPuzzle(s: Save, day: string, kind: string) {
  const list = PUZZLES.map((_, i) => puzzleAt(dayNumber(day) - i)).slice(1).filter(p => p.kind === kind)
  const found = list.find(p => !s.relics[p.id])
  if (found) return found
  list.sort((a, b) => s.relics[a.id].seen.localeCompare(s.relics[b.id].seen))
  return list.find(p => p.id !== s.last?.id) ?? list[0]
}

/* A round */

function shuffle(n: number) {
  const a = [...Array(n).keys()]
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function startRound(s: Save, id: string) {
  if (s.last) s.last.offer = []
  const { steps } = puzzleById[id]
  s.round = {
    id,
    step: 0,
    order: steps.map(step => {
      if (step.opts) return shuffle(step.opts.length)
      let order
      do order = shuffle(step.order.length)
      while (order.every((v, i) => v === i))
      return order
    }),
    wrong: steps.map(() => []),
    placed: [], slip: null, solved: false, open: false, words: {}, score: [],
    startedAt: Date.now(),
  }
}

// Picks an option and returns what to announce.
export function pick(s: Save, i: number) {
  const round = s.round!
  const step = puzzleById[round.id].steps[round.step]
  const wrong = round.wrong[round.step]
  const solve = () => {
    round.solved = true
    round.score[round.step] = Math.min(MAX_MISS, wrong.length)
  }
  if (step.order) {
    if (i === round.placed.length) {
      round.placed.push(i)
      round.slip = null
      if (round.placed.length === step.order.length) solve()
      return 'Right.'
    }
    wrong.push(i)
    round.slip = i
    if (wrong.length >= MAX_MISS) {
      round.placed = step.order.map((_, k) => k)
      solve()
    }
    return 'Not yet. Something else has to happen first.'
  }
  if (i === 0) solve()
  else {
    wrong.push(i)
    if (wrong.length >= MAX_MISS) solve()
  }
  return `${i === 0 ? 'Right.' : 'Not this one.'} ${step.opts[i][1]}`
}

export function nextStep(s: Save) {
  Object.assign(s.round!, { step: s.round!.step + 1, solved: false, open: false, slip: null })
}

const drawFinish = () => FINISH_IDS[Math.floor(Math.random() * FINISH_IDS.length)]

// Puts a drawn finish on a relic. One you already have turns into a gold leaf; returns whether it did.
function gain(s: Save, relic: RelicState, finish: Finish) {
  if (relic.owned.includes(finish)) {
    s.leaves++
    return true
  }
  relic.owned.push(finish)
  relic.worn = finish
  return false
}

const playedOn = (s: Save, day: string) => {
  if (!s.days.includes(day)) s.days.push(day)
}

export function finishRound(s: Save, day: string) {
  const { id, score, words, startedAt } = s.round!
  const old = s.relics[id]
  const solved = !score.includes(MAX_MISS)
  const firstFeatured = id === featured(day).id && !s.featured[day]
  const relic = old ?? { level: 0, cracked: !solved, worn: null, owned: [], found: day, seen: day, due: day }

  let outcome: Outcome
  if (!old) outcome = solved ? 'found' : 'foundCracked'
  else if (old.due > day) outcome = 'practice'
  else if (!solved) {
    outcome = old.cracked ? 'stillCracked' : 'cracked'
    relic.cracked = true
  } else if (old.cracked) {
    outcome = 'repaired'
    relic.cracked = false
  } else if (old.level < 3) {
    outcome = (['woke', 'grew', 'final'] as const)[relic.level++]
  } else outcome = 'kept'

  if (outcome !== 'practice') relic.due = addDays(day, relic.cracked ? REPAIR : GAPS[relic.level])
  relic.seen = day
  s.relics[id] = relic

  const before = { worn: relic.worn, owned: [...relic.owned], leaves: s.leaves }
  const offer: Finish[] = []
  if (solved) {
    offer.push(drawFinish())
    while (firstFeatured && offer.length < 2) {
      const finish = drawFinish()
      if (finish !== offer[0]) offer.push(finish)
    }
  }
  const gotLeaf = solved && gain(s, relic, offer[0])

  playedOn(s, day)
  if (firstFeatured) s.featured[day] = score
  const minutes = Math.max(1, Math.round((Date.now() - startedAt) / 6e4))
  s.last = { id, score, words, outcome, day, offer, kept: 0, gotLeaf, before, minutes: minutes <= 30 ? minutes : 0 }
  s.round = null
}

/* Finishes */

export function keepOffer(s: Save, i: number) {
  const last = s.last!
  const relic = s.relics[last.id]
  relic.worn = last.before.worn
  relic.owned = [...last.before.owned]
  s.leaves = last.before.leaves
  last.kept = i
  last.gotLeaf = gain(s, relic, last.offer[i])
}

// Wears a finish, buying it first if needed. Doing this closes the choice on the result screen.
export function wearFinish(s: Save, id: string, finish: Finish) {
  const relic = s.relics[id]
  if (!relic.owned.includes(finish)) {
    if (s.leaves < LEAF_PRICE) return
    s.leaves -= LEAF_PRICE
    relic.owned.push(finish)
  }
  relic.worn = finish
  if (s.last) s.last.offer = []
}

/* Lessons have no score, and you can try again until it makes sense. */

export function showCard(s: Save, id: string, at: number) {
  const card = LESSONS[id][at]
  s.lesson = {
    id,
    at,
    order: shuffle(card.opts?.length ?? 0),
    wrong: [],
    done: !card.opts && !card.play,
    sim: card.play ? SIMS[card.play].start() : null,
  }
}

export function finishLesson(s: Save, day: string) {
  const { id } = s.lesson!
  s.learned[id] = day
  s.lesson = null
  s.open = id
  playedOn(s, day)
}

export const nextLesson = (s: Save) => PATH.flatMap(track => track.ids).find(id => !s.learned[id])
