import { FINISHES, type Finish } from '../art'
import { PUZZLES, RELICS } from '../content/puzzles'
import { LEAF_PRICE, puzzleById, today, wearFinish, type RelicState } from '../game/rules'
import { update, useSave } from '../game/store'
import { act, Case, go, niceDate, RelicPicture, say, Swatch } from '../ui'

const LEVELS = ['Restored', 'Polished', 'Gilded', 'Radiant']
const GROWTH = ['asleep', 'awake', 'fully grown', 'in its final form']

const status = ({ cracked, level }: RelicState) =>
  cracked ? `Cracked, ${level ? 'napping' : 'asleep'}` : `${LEVELS[level]}, ${GROWTH[level]}`

export function Cabinet() {
  const { relics } = useSave()
  const found = PUZZLES.filter(p => relics[p.id])
  const missing = PUZZLES.filter(p => !relics[p.id])
  const look = (id: string) => {
    update(s => { s.open = id })
    go('relic')
  }
  return (
    <div className="cabinet">
      {found.map(({ id }) => (
        <button key={id} onClick={() => look(id)}>
          <RelicPicture id={id} />
          <span><b>{RELICS[id].name}</b>{status(relics[id])}</span>
        </button>
      ))}
      {missing.map(({ id }) => (
        <div key={id}>
          <RelicPicture id={id} />
          <span><b>{RELICS[id].name}</b>Not found yet</span>
        </div>
      ))}
    </div>
  )
}

export const CabinetPage = () => (
  <>
    <h1>Your cabinet</h1>
    <p>
      A relic shows what you have solved. The creature inside shows what you still remember: it wakes when you recall
      the concept days later. Open a relic to see its history and finishes.
    </p>
    <Cabinet />
  </>
)

export function RelicPage() {
  const save = useSave()
  const id = save.open
  const state = id && save.relics[id]
  if (!state) return <CabinetPage />

  const { level, cracked, owned, worn, due, found } = state
  const relic = RELICS[id]
  const next = cracked ? 'It can be repaired'
    : level === 0 ? `The ${relic.creature} can wake`
    : level < 3 ? `The ${relic.creature} can grow`
    : 'It asks for another recall'

  const wear = (finish: Finish) => {
    act(s => wearFinish(s, id, finish))
    if (!owned.includes(finish)) say(`${FINISHES[finish].name} bought`)
  }
  return (
    <>
      <Case>
        <div className="front">
          <div className="addr">
            <p className="kind">{relic.concept}, {relic.rarity.toLowerCase()} relic</p>
            <h1>{relic.name}</h1>
            <p>{relic.does}</p>
            <h3>{relic.creature}{level === 0 && ', still asleep'}</h3>
            <p>{relic.how}</p>
            <ol className="track grow">
              {LEVELS.map((name, i) => (
                <li
                  key={name}
                  className={i > level ? '' : cracked ? 'r1' : 'r0'}
                  aria-current={i === level ? 'step' : undefined}
                >
                  {name}
                </li>
              ))}
            </ol>
            <p>{cracked && <b>Cracked. </b>}{next} {due <= today(save) ? 'now' : `on ${niceDate(due)}`}.</p>
            <p className="engraved">
              Found {niceDate(found)}, {found.slice(0, 4)}, in “{puzzleById[id].title}”
            </p>
          </div>
          <div className="slot"><RelicPicture id={id} /></div>
        </div>
      </Case>
      <section className="fin">
        <h2>Finishes</h2>
        <p>
          Chance picks these, and they change only how the relic looks. A repeat becomes a gold leaf, and {LEAF_PRICE}{' '}
          leaves buy any finish. You have {save.leaves}.
        </p>
        <div className="row">
          {(Object.keys(FINISHES) as Finish[]).map(finish => {
            const own = owned.includes(finish)
            const canBuy = !own && owned.length > 0 && save.leaves >= LEAF_PRICE
            return (
              <button key={finish} aria-pressed={worn === finish} disabled={!own && !canBuy} onClick={() => wear(finish)}>
                <Swatch finish={finish} />
                {FINISHES[finish].name}
                {worn === finish ? ', wearing' : canBuy && `, buy for ${LEAF_PRICE}`}
              </button>
            )
          })}
        </div>
        {!owned.length && <p className="fb">A cracked relic is bare stone. Repair it to draw its first finish.</p>}
      </section>
      <p className="next"><a href="#cabinet">Back to the cabinet</a></p>
    </>
  )
}
