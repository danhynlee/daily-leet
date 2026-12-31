import { describe, expect, test } from 'vitest'
import { PUZZLES } from '../content/puzzles'
import {
  addDays, dueRelics, extraPuzzle, featured, finishRound, keepOffer, newSave, startRound, streak, wearFinish,
} from './rules'

const DAY = '2027-01-01'
const FIRST_TRY = [0, 0, 0, 0, 0]
const SHOWN = [0, 0, 2, 0, 0] // the answer to the third step had to be shown

function play(save: ReturnType<typeof newSave>, id: string, day: string, score = FIRST_TRY) {
  startRound(save, id)
  save.round!.score = score
  finishRound(save, day)
  return save.last!.outcome
}
const notFeatured = PUZZLES.find(p => p !== featured(DAY))!.id

describe('streak', () => {
  test('counts days in a row', () => {
    expect(streak([], DAY).count).toBe(0)
    expect(streak(['2026-12-30', '2026-12-31', DAY], DAY)).toEqual({ count: 3, graceReady: true })
  })
  test('is still alive before today is played', () => {
    expect(streak(['2026-12-30', '2026-12-31'], DAY).count).toBe(2)
  })
  test('forgives one missed day a week', () => {
    expect(streak(['2026-12-28', '2026-12-29', '2026-12-31'], DAY)).toEqual({ count: 3, graceReady: false })
  })
  test('resets on a second missed day in the same week', () => {
    expect(streak(['2026-12-28', '2026-12-30', '2026-12-31'], '2027-01-02').count).toBe(0)
  })
  test('forgives again a week later', () => {
    const days = ['2026-12-28', '2026-12-30', '2026-12-31', DAY, '2027-01-02', '2027-01-03', '2027-01-04', '2027-01-06']
    expect(streak(days, '2027-01-06').count).toBe(8)
  })
  test('resets after two missed days in a row', () => {
    expect(streak(['2026-12-28', '2026-12-29'], DAY).count).toBe(0)
  })
})

describe('reviews', () => {
  test('wake, grow and finish a creature after 2, 7 and 30 days', () => {
    const save = newSave()
    expect(play(save, notFeatured, DAY)).toBe('found')
    let day = DAY
    for (const [gap, outcome] of [[2, 'woke'], [7, 'grew'], [30, 'final'], [30, 'kept']] as const) {
      expect(dueRelics(save, addDays(day, gap - 1))).toEqual([])
      day = addDays(day, gap)
      expect(dueRelics(save, day)).toEqual([notFeatured])
      expect(play(save, notFeatured, day)).toBe(outcome)
    }
    expect(save.relics[notFeatured].level).toBe(3)
  })
  test('playing early is practice and changes no level or date', () => {
    const save = newSave()
    play(save, notFeatured, DAY)
    const { due } = save.relics[notFeatured]
    expect(play(save, notFeatured, addDays(DAY, 1))).toBe('practice')
    expect(save.relics[notFeatured]).toMatchObject({ level: 0, due })
  })
  test('a shown answer cracks the relic but keeps its level, and a repair takes 2 days', () => {
    const save = newSave()
    play(save, notFeatured, DAY)
    play(save, notFeatured, '2027-01-03')
    expect(play(save, notFeatured, '2027-01-10', SHOWN)).toBe('cracked')
    expect(save.relics[notFeatured]).toMatchObject({ level: 1, cracked: true, due: '2027-01-12' })
    expect(play(save, notFeatured, '2027-01-12')).toBe('repaired')
    expect(save.relics[notFeatured]).toMatchObject({ level: 1, cracked: false })
  })
  test('a first round with a shown answer gives a cracked relic and no finish', () => {
    const save = newSave()
    expect(play(save, notFeatured, DAY, SHOWN)).toBe('foundCracked')
    expect(save.relics[notFeatured].owned).toEqual([])
  })
})

describe('finishes', () => {
  test('the featured puzzle draws two different finishes once a day, and one is kept', () => {
    const save = newSave()
    const { id } = featured(DAY)
    play(save, id, DAY)
    const [first, second] = save.last!.offer
    expect(second).not.toBe(first)
    keepOffer(save, 1)
    expect(save.relics[id]).toMatchObject({ owned: [second], worn: second })
    play(save, id, DAY)
    expect(save.last!.offer).toHaveLength(1)
  })
  test('a repeat becomes a gold leaf, and three leaves buy a finish', () => {
    const save = newSave()
    play(save, notFeatured, DAY)
    const relic = save.relics[notFeatured]
    relic.owned = ['bronze']
    wearFinish(save, notFeatured, 'jade')
    expect(relic.owned).toEqual(['bronze'])
    save.leaves = 3
    wearFinish(save, notFeatured, 'jade')
    expect(relic).toMatchObject({ owned: ['bronze', 'jade'], worn: 'jade' })
    expect(save.leaves).toBe(0)
  })
})

test('extra rounds offer unseen puzzles first and never the featured one', () => {
  const save = newSave()
  const { kind, id } = featured(DAY)
  const others = PUZZLES.filter(p => p.kind === kind && p.id !== id).map(p => p.id)
  const offered = others.map(() => {
    const extra = extraPuzzle(save, DAY, kind).id
    play(save, extra, DAY)
    return extra
  })
  expect(offered.sort()).toEqual(others.sort())
})
