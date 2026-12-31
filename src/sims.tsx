import type { ReactNode } from 'react'
import { Rich } from './Rich'

// Hands-on steps in the lessons. act() applies a move and leaves feedback in s.msg; s.bad marks a wrong move.
export interface SimState {
  msg?: string
  bad?: boolean
  done?: boolean
}
interface Sim<S extends SimState> {
  start: () => S
  moves: (s: S) => [id: string, label: string][]
  act: (s: S, move: string) => void
  view: (s: S) => ReactNode
}
interface WalkStep {
  view: ReactNode
  moves: string[]
  want: string
  yes: string
  no: string
}

const cells = (a: (string | number)[], cls: (i: number) => string = () => '', extra = '') => (
  <div className={'cells' + extra}>
    {a.map((x, i) => (
      <b key={i} className={cls(i)}>
        {x}
      </b>
    ))}
  </div>
)
const facts = (o: Record<string, ReactNode>) => (
  <p className="tally">
    {Object.entries(o).map(([k, v]) => (
      <span key={k}>
        {k} <b>{v}</b>
      </span>
    ))}
  </p>
)
const code = (t: string) => <pre>{t}</pre>
// A sim with one right move at a time. Each step: view, moves, want, yes and no (feedback). `end` closes it.
const walk = (steps: WalkStep[], end: string): Sim<SimState & { i: number }> => ({
  start: () => ({ i: 0 }),
  moves: s => steps[s.i].moves.map(m => [m, m]),
  act(s, m) {
    const t = steps[s.i]
    s.bad = m !== t.want
    s.msg = s.bad ? t.no : t.yes
    if (!s.bad && ++s.i === steps.length) {
      s.done = true
      s.msg += ' ' + end
    }
  },
  view: s => steps[Math.min(s.i, steps.length - 1)].view,
})

const bigo = [
  ['return nums[0]', 'O(1)', 'One step, whatever n is.', 'It reads one element and never looks at the rest.'],
  [
    'while n > 1:\n    n = n // 2',
    'O(log n)',
    'Each pass halves n, so a million takes about 20 passes.',
    'Ask how many times you can halve n before it reaches 1.',
  ],
  ['for x in nums:\n    total += x', 'O(n)', 'One pass over n elements.', 'Count how often the loop body runs.'],
  [
    'for a in nums:\n    for b in nums:\n        pairs += 1',
    'O(n²)',
    'n passes, each doing n steps.',
    'The inner loop runs in full for every step of the outer one.',
  ],
  [
    'for a in nums:\n    n = len(nums)\n    while n > 1:\n        n = n // 2',
    'O(n log n)',
    'n passes, each doing log n steps. Good sorting algorithms cost this too.',
    'Work out the inner loop first, then multiply by n.',
  ],
].map(([t, want, yes, no]) => ({
  view: code(t),
  moves: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)', 'O(n²)'],
  want,
  yes,
  no,
}))

const array = (() => {
  const a = [1, 3, 4, 6, 8, 11],
    target = 10,
    out: WalkStep[] = []
  let l = 0,
    r = a.length - 1
  for (;;) {
    const sum = a[l] + a[r],
      want = sum > target ? 'Move right down' : sum < target ? 'Move left up' : 'Return the pair'
    out.push({
      view: (
        <>
          {cells(a, i => (i === l || i === r ? 'in' : ''))}
          {facts({ left: l, right: r, sum, target })}
        </>
      ),
      moves: ['Move left up', 'Move right down', 'Return the pair'],
      want,
      yes:
        sum > target
          ? `${sum} is too big, and ${a[r]} is too big with every value still in range, so drop it.`
          : sum < target
            ? `${sum} is too small, and ${a[l]} is too small with every value still in range, so drop it.`
            : `${a[l]} + ${a[r]} = ${target}.`,
      no:
        sum === target
          ? 'The sum already matches the target.'
          : `The sum is ${sum}. You need it ${sum > target ? 'smaller' : 'larger'}, and the array is sorted.`,
    })
    if (sum > target) r--
    else if (sum < target) l++
    else return out
  }
})()

const hashmap = (() => {
  const a = [5, 8, 2, 11, 4],
    target = 15,
    seen: number[] = [],
    out: WalkStep[] = []
  for (const [i, x] of a.entries()) {
    const need = target - x,
      hit = seen.includes(need)
    out.push({
      view: (
        <>
          {cells(a, j => (j === i ? 'in' : ''))}
          {facts({ current: x, needs: need, 'map holds': seen.join(', ') || 'nothing' })}
        </>
      ),
      moves: ['Store it and move on', 'Return the pair'],
      want: hit ? 'Return the pair' : 'Store it and move on',
      yes: hit
        ? `${need} is in the map, so the pair is ${need} and ${x}.`
        : `${need} is not in the map yet. Store ${x} for later values to find.`,
      no: hit ? `Look at the map: ${need} is already there.` : `${need} is not in the map, so there is no pair yet.`,
    })
    if (hit) break
    seen.push(x)
  }
  return out
})()

const prefix = (() => {
  const a = [1, 2, 1, -1, 3],
    k = 3,
    seen = [0],
    out: WalkStep[] = []
  let sum = 0,
    found = 0
  for (const [i, x] of a.entries()) {
    sum += x
    const n = seen.filter(v => v === sum - k).length
    out.push({
      view: (
        <>
          {cells(a, j => (j === i ? 'in' : ''))}
          {facts({
            'prefix sum': sum,
            'look up': `${sum} − ${k} = ${sum - k}`,
            'seen so far': seen.join(', '),
            found: found,
          })}
        </>
      ),
      moves: ['Add 0', 'Add 1', 'Add 2'],
      want: 'Add ' + n,
      yes: n
        ? `${sum - k} was seen ${n === 1 ? 'once' : 'twice'}, so ${n === 1 ? 'one subarray ending here sums' : 'two subarrays ending here sum'} to 3.`
        : `${sum - k} was never seen, so nothing ending here sums to 3.`,
      no: `Count how often ${sum - k} appears in the list of prefix sums seen so far.`,
    })
    found += n
    seen.push(sum)
  }
  return out
})()

const stack = (() => {
  const text = '([]{)',
    pair: Record<string, string> = { ')': '(', ']': '[', '}': '{' },
    st: string[] = [],
    out: WalkStep[] = []
  for (const [i, c] of [...text].entries()) {
    const top = st.at(-1),
      want = !pair[c] ? 'Push' : pair[c] === top ? 'Pop' : 'Reject'
    out.push({
      view: (
        <>
          {cells([...text], j => (j === i ? 'in' : ''))}
          {facts({ 'stack, top on the right': st.join(' ') || 'empty' })}
        </>
      ),
      moves: ['Push', 'Pop', 'Reject'],
      want,
      yes:
        want === 'Push'
          ? `${c} opens, so it waits on the stack for its partner.`
          : want === 'Pop'
            ? `${c} closes the ${top} on top.`
            : `${c} needs a ( on top, but the top is ${top}. The string is not balanced.`,
      no:
        want === 'Push'
          ? `${c} is an opening bracket. It cannot be matched yet.`
          : `${c} is a closing bracket. Compare it with the top of the stack, which is ${top}.`,
    })
    if (want === 'Push') st.push(c)
    else if (want === 'Pop') st.pop()
  }
  return out
})()

const halve = (() => {
  const a = [1, 3, 5, 5, 8, 9, 12, 15],
    out: WalkStep[] = []
  let low = 0,
    high = a.length
  while (low < high) {
    const mid = (low + high) >> 1,
      left = a[mid] >= 5,
      [l, h] = [low, high]
    out.push({
      view: (
        <>
          {cells(a, i => (i === mid ? 'over' : i >= l && i < h ? 'in' : ''))}
          {facts({ low, high, mid, 'nums[mid]': a[mid] })}
        </>
      ),
      moves: ['high = mid', 'low = mid + 1'],
      want: left ? 'high = mid' : 'low = mid + 1',
      yes: left
        ? `${a[mid]} is at least 5, so index ${mid} may be the answer. Keep it and search to its left.`
        : `${a[mid]} is below 5, so index ${mid} and everything before it are ruled out.`,
      no: `nums[mid] is ${a[mid]}. Is it at least 5?`,
    })
    if (left) high = mid
    else low = mid + 1
  }
  return out
})()

const ripple = (() => {
  const g: Record<string, string> = { A: 'BCD', B: 'E', C: 'EF', D: 'G', E: 'H', F: 'H', G: '', H: '' },
    dist: Record<string, number> = { A: 0, B: 1, C: 1, D: 1 },
    q = ['B', 'C', 'D'],
    out: WalkStep[] = []
  while (q.length > 1) {
    const v = q[0],
      fresh = [...g[v]].filter(w => !(w in dist))
    out.push({
      view: (
        <>
          {code('A: B, C, D     B: E     C: E, F     D: G\nE: H           F: H     G: -     H: -')}
          {facts({
            'queue, front first': q.join(' '),
            'hops from A': Object.entries(dist)
              .map(([n, d]) => n + d)
              .join(' '),
          })}
        </>
      ),
      moves: [...q].sort(),
      want: v,
      yes: `${v} is at the front. ${fresh.length ? `It adds ${fresh.join(' and ')} at distance ${dist[v] + 1}.` : 'It adds nothing new, because its neighbours are already visited.'}`,
      no: `A queue is first in, first out. ${v} has waited longest.`,
    })
    q.shift()
    for (const w of fresh) {
      dist[w] = dist[v] + 1
      q.push(w)
    }
  }
  return out
})()

const heap = (() => {
  const h = [2, 5, 3, 9, 6],
    out: WalkStep[] = []
  for (const x of [1, 4, 3]) {
    let i = h.push(x) - 1
    while (i > 0) {
      const up = (i - 1) >> 1,
        swap = h[i] < h[up],
        at = i
      out.push({
        view: (
          <>
            {cells([...h], j => (j === at ? 'in' : j === up ? 'over' : ''))}
            {facts({ pushed: x, 'at index': i, parent: `${h[up]} at index ${up}` })}
          </>
        ),
        moves: ['Swap with parent', 'Stop here'],
        want: swap ? 'Swap with parent' : 'Stop here',
        yes: swap
          ? `${x} is smaller than ${h[up]}, so it moves up.`
          : `${x} is not smaller than ${h[up]}, so the heap is valid again.`,
        no: `In a min-heap a parent is never larger than its child. Compare ${x} with ${h[up]}.`,
      })
      if (!swap) break
      ;[h[i], h[up]] = [h[up], h[i]]
      i = up
    }
  }
  return out
})()

const QUEUE = ['Process it', 'Acknowledge it', 'Send to dead-letter queue']
const queue = (
  [
    ['Message A arrives. The done table is empty.', 0, 'New work, so do it.', 'A has never been processed.'],
    [
      'A is processed and its result is saved.',
      1,
      'Now the queue can safely delete A.',
      'The work is finished and stored. The queue is still waiting to hear that.',
    ],
    ['Message B arrives. The done table holds A.', 0, 'New work, so do it.', 'B is not in the done table.'],
    [
      'B’s result was saved, but the worker crashed before acknowledging. B is delivered again. The done table holds A and B.',
      1,
      'The done table made the repeat harmless. That is an idempotent consumer.',
      'B is already in the done table, so running it again would repeat its side effects.',
    ],
    [
      'Message C arrives for the 5th time. It fails with the same parsing error each time.',
      2,
      'A poison message. Set it aside for a person, and raise an alert.',
      'It will fail again, and acknowledging it would lose it without a trace.',
    ],
  ] as [string, number, string, string][]
).map(([t, w, yes, no]) => ({
  view: (
    <p>
      <Rich text={t} />
    </p>
  ),
  moves: QUEUE,
  want: QUEUE[w],
  yes,
  no,
}))

const bucket = (() => {
  const cap = 3,
    out: WalkStep[] = []
  let tokens = cap,
    last = 0
  for (const t of [0, 0, 0, 0, 1, 1, 6]) {
    const gain = t - last,
      before = tokens
    tokens = Math.min(cap, tokens + gain)
    last = t
    const ok = tokens > 0
    out.push({
      view: (
        <>
          {facts({ time: t + ' s', 'tokens before refill': before, 'seconds since last request': gain })}
          <p>Capacity 3, refill 1 per second.</p>
        </>
      ),
      moves: ['Allow (200)', 'Refuse (429)'],
      want: ok ? 'Allow (200)' : 'Refuse (429)',
      yes: ok
        ? `${tokens} token${tokens === 1 ? '' : 's'} after the refill${before + gain > cap ? `, because ${before + gain} is capped at ${cap}` : ''}. Spend one, ${tokens - 1} left.`
        : 'No tokens, so refuse it and say when to retry.',
      no: `Refill first: min(${cap}, ${before} + ${gain}) = ${tokens}. Is there a token to spend?`,
    })
    if (ok) tokens--
  }
  return out
})()

const ONCE = ['Run it', 'Return the saved result', 'Return an error']
const once = (
  [
    [
      'Key **a1**, amount 20. The store has never seen a1.',
      0,
      'Save a1 as started, then charge.',
      'A new key means new work.',
    ],
    [
      'Key **a1**, amount 20 again. The store has a1 as done.',
      1,
      'A retry gets the same answer, and the card is charged once.',
      'This request already finished. Its result is in the store.',
    ],
    [
      'Key **b2**, amount 35. The store has b2 as started, less than a second ago.',
      2,
      'The first attempt is still running. Reply 409 Conflict, and the client can retry shortly.',
      'There is no result to return yet, and running it now could charge twice.',
    ],
    [
      'Key **a1**, amount 900. The store has a1 as done, with amount 20.',
      2,
      'Same key, different request. That is a client bug, so reply 422 instead of guessing.',
      'The key matches but the amount does not. Neither running it nor replying with the old result is safe.',
    ],
  ] as [string, number, string, string][]
).map(([t, w, yes, no]) => ({
  view: (
    <p>
      <Rich text={t} />
    </p>
  ),
  moves: ONCE,
  want: ONCE[w],
  yes,
  no,
}))

const shard = [
  [4, 27],
  [4, 14],
  [4, 8],
  [5, 27],
  [5, 14],
  [5, 8],
].map(([n, h]) => ({
  view: facts({ shards: n, 'hash(user)': h, rule: `hash % ${n}` }),
  moves: [...Array(n).keys()].map(i => 'Shard ' + i),
  want: 'Shard ' + (h % n),
  yes: `${h} % ${n} = ${h % n}.${n === 5 ? ` With 4 shards it was on ${h % 4}, so this user’s data has to move.` : ''}`,
  no: `Divide ${h} by ${n} and take the remainder.`,
}))

const fanout = (
  [
    [
      'An author with 300 followers posts.',
      0,
      '300 small writes, and 300 fast reads later.',
      '300 writes in the background are cheap.',
    ],
    [
      'An author with 40 million followers posts.',
      1,
      'One write. Readers merge it in when they open their feed.',
      'Pushing would mean 40 million writes for one post.',
    ],
    [
      'An author with 2,000 followers posts.',
      0,
      'Still cheap to push, and it keeps reads fast.',
      '2,000 writes is small. Making every reader do extra work costs more.',
    ],
    [
      'A follower has not opened the app for six months.',
      1,
      'Skip the push for inactive users, and rebuild their feed if they come back.',
      'Writing to a feed nobody reads is wasted work and storage.',
    ],
  ] as [string, number, string, string][]
).map(([t, w, yes, no]) => ({
  view: (
    <p>
      <Rich text={t} />
    </p>
  ),
  moves: ['Push (on write)', 'Pull (on read)'],
  want: ['Push (on write)', 'Pull (on read)'][w],
  yes,
  no,
}))

const LOAD = [3, 2, 4, 1, 1, 5, 2],
  LIMIT = 8
const slidingWindow: Sim<SimState & { l: number; r: number; total: number; best: number }> = {
  start: () => ({ l: 0, r: 0, total: 0, best: 0 }),
  moves: () => [
    ['expand', 'Expand right'],
    ['shrink', 'Shrink left'],
  ],
  act(s, m) {
    const over = s.total > LIMIT
    s.bad = m !== (over ? 'shrink' : 'expand')
    if (s.bad) {
      s.msg = over
        ? `The sum is ${s.total}, so the invariant is broken. Values are non-negative, so expanding cannot fix it.`
        : `The sum is ${s.total}, so the window is valid. Shrinking now only makes it shorter.`
      return
    }
    if (over) s.total -= LOAD[s.l++]
    else s.total += LOAD[s.r++]
    const now = s.total > LIMIT,
      len = s.r - s.l,
      record = !now && len > s.best
    if (record) s.best = len
    s.msg = now
      ? `The sum is ${s.total}, which breaks the invariant.`
      : `The sum is ${s.total}. Valid, length ${len}.${record ? ' New best.' : ''}`
    s.done = !now && s.r === LOAD.length
    if (s.done)
      s.msg += ` You are finished: right moved ${s.r} times and left moved ${s.l} times. Neither ever moves back, so n elements take at most 2n moves.`
  },
  view: s => (
    <>
      {cells(LOAD, i => (i >= s.l && i < s.r ? (s.total > LIMIT ? 'over' : 'in') : ''))}
      {facts({ left: s.l, right: s.r, sum: s.total, best: s.best })}
    </>
  ),
}

const REQUESTS = ['user:7', 'user:9', 'user:7', 'user:4', 'user:7', 'user:4'],
  ROOM = 2
const lru: Sim<SimState & { i: number; held: string[]; hits: number; full?: boolean }> = {
  start: () => ({ i: 0, held: [], hits: 0 }), // held: least recently used first
  moves: s =>
    s.full
      ? s.held.map(x => [x, 'Evict ' + x])
      : [
          ['cache', 'Serve from cache'],
          ['db', 'Query the database'],
        ],
  act(s, m) {
    const want = REQUESTS[s.i],
      hit = s.held.includes(want)
    if (s.full) {
      s.bad = m !== s.held[0]
      if (s.bad) {
        s.msg = `${m} was used more recently, so it is more likely to be used again. Evict the key left unused the longest.`
        return
      }
      s.held = [s.held[1], want]
      s.full = false
      s.msg = `Evicted ${m} and stored ${want}. This policy is LRU, least recently used.`
    } else {
      s.bad = m !== (hit ? 'cache' : 'db')
      if (s.bad) {
        s.msg = hit
          ? `${want} is already cached. A database query would be wasted work.`
          : `${want} is not in the cache, so this is a miss.`
        return
      }
      if (hit) {
        s.hits++
        s.held = [...s.held.filter(x => x !== want), want]
        s.msg = `Hit. ${want} is now the most recently used key.`
      } else if (s.held.length === ROOM) {
        s.full = true
        s.msg = `Miss. You fetched ${want}, but the cache is at capacity. Which key goes?`
        return
      } else {
        s.held = [...s.held, want]
        s.msg = `Miss. You fetched ${want} and cached it.`
      }
    }
    s.i++
    s.done = s.i === REQUESTS.length
    if (s.done)
      s.msg += ` Finished: ${s.hits} hits out of ${s.i}, a hit rate of ${Math.round((100 * s.hits) / s.i)}%, so the database saw half the traffic.`
  },
  view: s => (
    <>
      <p className="tally">
        <span>
          {s.done ? (
            'No more requests'
          ) : (
            <>
              Request {s.i + 1} of {REQUESTS.length}: <b>GET {REQUESTS[s.i]}</b>
            </>
          )}
        </span>
        <span>
          Hits <b>{s.hits}</b>
        </span>
      </p>
      {cells(
        [0, 1].map(i => s.held[i] ?? 'empty'),
        i => (s.held[i] ? 'in' : ''),
        ' slots',
      )}
    </>
  ),
}

// Each sim has its own state shape, and a lesson only ever passes a sim the state that sim made.
export const SIMS: Record<string, Sim<any>> = {
  window: slidingWindow,
  cache: lru,
  bigo: walk(bigo, 'Those five cover most interview answers.'),
  array: walk(array, 'Each move drops one value for good, so this takes O(n) time and O(1) space.'),
  hashmap: walk(hashmap, 'One pass: O(n) time and O(n) space, instead of checking all O(n²) pairs.'),
  prefix: walk(prefix, 'Five subarrays in one pass, with one lookup per element.'),
  stack: walk(stack, 'If you reach the end instead, the stack must also be empty.'),
  halve: walk(halve, 'Now low equals high at index 2, the first 5. Three checks for eight elements.'),
  ripple: walk(
    ripple,
    'Only H is left. The distances never went down along the way, and that is why the first visit is a shortest path.',
  ),
  heap: walk(heap, 'An element climbs at most one level per swap, so a push is O(log n).'),
  queue: walk(queue, 'Process, save, then acknowledge.'),
  bucket: walk(bucket, 'Bursts up to the capacity pass, and the long-run average stays at the refill rate.'),
  once: walk(once, 'The IETF draft for the Idempotency-Key header recommends the same two codes.'),
  shard: walk(shard, 'All three keys moved after adding one shard. Consistent hashing fixes that.'),
  fanout: walk(fanout, 'Most large feeds mix the two like this.'),
}
