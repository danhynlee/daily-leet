// Puzzle content. In every `opts` list the FIRST entry is the right answer; the game shuffles them.
// An option is [answer, feedback shown after picking it]. Every puzzle has five steps.
// algo: pattern, insight, order, cost, debug. design: estimate, design, incident, defend, deep dive.
export type Option = [answer: string, feedback: string]
export type ProblemLink = [number: number, title: string]
export type Step = { ask?: string; code?: string; note?: string } & (
  | { opts: Option[]; order?: never }
  | { order: string[]; opts?: never }
)

interface PuzzleBase {
  id: string // also the concept, relic and lesson id
  title: string
  text: string
  steps: Step[]
  trap: string
  talk: string
}
export interface AlgoPuzzle extends PuzzleBase {
  kind: 'algo'
  input: string
  output: string
  note: string
  limits: string
  code: string
  practice: ProblemLink[]
}
export interface DesignPuzzle extends PuzzleBase {
  kind: 'design'
  nodes: string[] // '?' is the gap that `fill` goes in
  fill: string
  hot: number // the node that breaks in the incident step
}
export type Puzzle = AlgoPuzzle | DesignPuzzle

export interface Relic {
  name: string
  concept: string
  rarity: string
  does: string
  creature: string
  how: string
}

export const PUZZLES: Puzzle[] = [
{ id:'window', kind:'algo', title:'Quiet stretch in the request log',
  text:'`requests[i]` is the number of API calls a service handled in minute `i`. Return the length of the longest contiguous subarray whose sum is at most `cap`.',
  input:'requests = [3, 1, 2, 1, 5, 1], cap = 7', output:'4', note:'The subarray `[3, 1, 2, 1]` sums to exactly 7.', limits:'1 ≤ n ≤ 10⁵, 0 ≤ requests[i] ≤ 10⁴',
  steps:[
   { opts:[
     ['Sliding window','The subarray is contiguous, and with non-negative values the sum only grows as the window expands. That monotonic behaviour is what a window needs.'],
     ['Prefix sums with a hash map','A hash map looks up one exact sum. "At most cap" allows a whole range of sums, so there is no single key to look up.'],
     ['Sort, then pick greedily','Sorting destroys the original order, so the result is no longer a contiguous subarray.'],
     ['Dynamic programming over all subarrays','There are O(n²) subarrays, which is about 5 billion at n = 10⁵. Look for something that keeps one candidate at a time.']]},
   { opts:[
     ['Once a window exceeds `cap`, only advancing `left` can make it valid.','Values are non-negative, so advancing `right` never lowers the sum. No later window needs to start at the old `left`.'],
     ['Once a window exceeds `cap`, reset both pointers to `right + 1`.','That discards the tail of the window, which may be the start of the best answer.'],
     ['Once a window exceeds `cap`, remove its largest element.','Removing from the middle breaks contiguity.'],
     ['The best window always starts at the minimum element.','In the example the minimum is 1, but the best window starts at 3.']]},
   { order:['Initialise `left = 0`, `total = 0` and `best = 0`','Add `requests[right]` to `total`','While `total > cap`, subtract `requests[left]` and increment `left`','Update `best` with `right - left + 1`','After the last `right`, return `best`'] },
   { opts:[
     ['O(n) time, O(1) space','`left` and `right` each advance at most n times over the whole run, so the inner loop is amortised O(1) per element.'],
     ['O(n²) time, O(1) space','Nested loops suggest it, but `left` never moves back. Count its total moves, not its moves per iteration.'],
     ['O(n log n) time, O(1) space','A log factor comes from sorting, a heap or halving. None of them is here.'],
     ['O(n) time, O(n) space','The window is two indexes and a sum. Its contents are never copied.']]},
   { code:`for right, count in enumerate(requests):
    total += count
    best = max(best, right - left + 1)
    while total > cap:
        total -= requests[left]
        left += 1`, note:'On the example this returns 5 instead of 4.', opts:[
     ['`best` is updated before the window is valid again','The window is measured while it may still be over the cap. Restore the invariant first, then record.'],
     ['`while` should be `if`','Interviewers like this one: with the update in the right place, `if` also gives the right answer here, because the window never has to get shorter than the best so far. It is not this bug.'],
     ['`right - left + 1` should be `right - left`','Both ends are inclusive, so the length does need the + 1.'],
     ['`left` should go back to 0 after each shrink','That makes it quadratic, and re-adds elements already ruled out.']]}],
  code:`def longest_quiet(requests, cap):
    left = total = best = 0
    for right, count in enumerate(requests):
        total += count
        while total > cap:
            total -= requests[left]
            left += 1
        best = max(best, right - left + 1)
    return best`,
  trap:'With negative values the sum is no longer monotonic, so the window breaks. Say this before the interviewer asks.',
  talk:'"What if values can be negative?" Then combine prefix sums with an ordered structure or binary search, for O(n log n).',
  practice:[[209,'Minimum Size Subarray Sum'],[3,'Longest Substring Without Repeating Characters']] },

{ id:'cache', kind:'design', title:'The recipe everyone shared',
  text:'A recipe site serves 40 million page views a day and gets about 2,000 edits a day. Every view reads the recipe from one database. Readers can live with an edit showing up a minute late.',
  nodes:['Readers','Web app','?','Database'], fill:'Cache', hot:3,
  steps:[
   { ask:'Roughly how many reads per second is that on average?', opts:[
     ['About 500','40 million divided by 86,400 seconds is about 460. Peaks will be several times higher.'],
     ['About 50','Too low. A day has 86,400 seconds, so round it to 100,000 and divide again.'],
     ['About 5,000','Too high for an average. That could be a peak, though.'],
     ['About 50,000','That would be over 4 billion views a day.']]},
   { ask:'What goes in the gap?', opts:[
     ['A cache-aside layer such as Redis, with a 60 second TTL','Reads outnumber edits about 20,000 to 1 and may be a minute old, so most never need the database. Cache-aside means the app fills the cache on a miss, and TTL is the time an entry may live.'],
     ['Database shards, with recipes partitioned by id','A popular recipe still lives on one of them, so its readers all land in the same place.'],
     ['A queue that hands reads to the database at a steady rate','A reader is waiting for the page. A queue suits work that nobody is waiting on.'],
     ['A second web app tier that retries slow database reads','Retries add load to the database just when it is slowest.']]},
   { ask:'A celebrity shares one recipe. When its cache entry expires, 3,000 requests miss together and all ask the database for the same row. What do you change?', opts:[
     ['Let one request rebuild the entry while the rest get the old copy','The database sees one query instead of 3,000. This is request coalescing with stale-while-revalidate, and it prevents a cache stampede.'],
     ['Add more cache servers to share the load','The entry is missing from all of them, so the same 3,000 requests still fall through.'],
     ['Shorten the TTL so that entries stay fresher','That makes the same pile-up happen more often.'],
     ['Remove the TTL so that entries never go missing','Edits would then never appear, unless you build a reliable way to clear entries.']]},
   { ask:'An interviewer asks what your design gives up. What do you say?', opts:[
     ['Edits can show up to about a minute late, which the brief allows.','You named the cost, its size and why it is acceptable here.'],
     ['Edits can be lost if the cache servers go down.','Edits are written to the database. Losing the cache costs speed, not data.'],
     ['Nothing, because the cache always matches the database.','Between an edit and the expiry they differ. Claiming no cost is the answer interviewers probe.'],
     ['Page views get slower, since each one checks two places.','A cache hit is faster than the database read it replaces. Only a miss pays for both.']]},
   { ask:'Which Redis command lets exactly one request win the right to rebuild `recipe:42`?', opts:[
     ['`SET lock:42 <token> NX EX 10`','NX sets the key only if it is absent, in one atomic step. EX releases the lock after 10 seconds, even if the winner crashes. Check the token before you delete the lock. A single-node lock like this can fail in rare cases, which is fine here, because an extra rebuild does no harm.'],
     ['`GET lock:42`, then `SET lock:42 1`','Two requests can both see an empty key before either writes. This is a check-then-act race.'],
     ['`SETNX lock:42 1` with no expiry','It is atomic, but if the winner crashes the lock stays forever and nobody can rebuild.'],
     ['`EXPIRE recipe:42 60`','That changes how long the entry lives. It does not choose a winner.']]}],
  trap:'Stagger expiry times a little, or many popular entries can expire in the same second.',
  talk:'"How would you know the cache is working?" Track hit rate, p99 latency and database queries per second. A falling hit rate often means the working set no longer fits, or the TTL is too short.' },

{ id:'stack', kind:'algo', title:'Next CPU spike',
  text:'`cpu[i]` is the CPU usage sampled at minute `i`. For each sample, return how many minutes pass until a strictly higher sample, or 0 if there is none.',
  input:'cpu = [40, 20, 30, 60, 50]', output:'[3, 1, 1, 0, 0]', note:'After 40, the first higher sample is 60, three minutes later.', limits:'1 ≤ n ≤ 10⁵, 0 ≤ cpu[i] ≤ 100',
  steps:[
   { opts:[
     ['Monotonic stack','This is "next greater element". Unresolved samples wait on a stack whose values never increase from bottom to top.'],
     ['Sliding window','A window needs one shared condition for when to shrink. Here every index has its own stopping point.'],
     ['Two pointers from both ends','Moving in from the ends says nothing about the nearest higher sample for an index in the middle.'],
     ['Binary search','The samples are not sorted, so no half can be ruled out.']]},
   { opts:[
     ['The stack never increases from bottom to top, so a new sample resolves from the top down.','Any lower sample below the top would already have been popped by the one above it.'],
     ['Samples resolve in the order they arrived, so the stack should be a queue.','In the example 40 arrived first, but 20 and 30 are resolved before it.'],
     ['A new sample can resolve only the one directly before it.','In the example, 60 resolves both 30 and 40.'],
     ['The global maximum resolves every sample to its right.','Resolution looks to the right, so a value can only resolve samples to its left.']]},
   { order:['Create `result` filled with 0 and an empty stack of indexes','Read the next sample at index `i`','While it is higher than the sample at the top index, pop `j` and set `result[j] = i - j`','Push `i` onto the stack','After the last sample, return `result`'] },
   { opts:[
     ['O(n) time, O(n) space','Each index is pushed once and popped at most once, so it is amortised O(1) each. A descending input keeps all n on the stack.'],
     ['O(n²) time, O(n) space','One sample can pop many, but there are only n pushes, so there are at most n pops in total.'],
     ['O(n) time, O(1) space','Try a strictly descending input and count how many indexes are waiting.'],
     ['O(n log n) time, O(n) space','That is the cost with a heap. The stack stays ordered by itself.']]},
   { code:`for i, value in enumerate(cpu):
    if stack and value > cpu[stack[-1]]:
        j = stack.pop()
        result[j] = i - j
    stack.append(i)`, note:'On the example this returns `[0, 1, 1, 0, 0]`.', opts:[
     ['`if` should be `while`','One sample can resolve several waiting ones. Here 60 pops 30 and then stops, so 40 is never resolved.'],
     ['`>` should be `>=`','The problem says strictly higher, so equal samples must stay on the stack.'],
     ['`stack.append(i)` should come first','The new index would then sit on top and compare with itself, so nothing would ever pop.'],
     ['The loop should run from right to left','That version exists and also works. The direction is not the bug.']]}],
  code:`def minutes_to_spike(cpu):
    result = [0] * len(cpu)
    stack = []                      # indexes still waiting
    for i, value in enumerate(cpu):
        while stack and value > cpu[stack[-1]]:
            j = stack.pop()
            result[j] = i - j
        stack.append(i)
    return result`,
  trap:'Store indexes, not values. You need the index for the distance, and it still gives you the value.',
  talk:'"What if the samples arrive as a stream?" The same code works online. You just report `result[j]` at the moment `j` is popped.',
  practice:[[739,'Daily Temperatures'],[84,'Largest Rectangle in Histogram']] },

{ id:'queue', kind:'design', title:'Photo contest, final hour',
  text:'People upload photos to a contest. Each photo takes a worker 4 seconds to resize and check. Uploads normally arrive at 2 per second. The deadline is fixed, and no entry may be lost.',
  nodes:['Entrants','Web app','?','Resize workers'], fill:'Queue', hot:3,
  steps:[
   { ask:'How many workers are busy at once on a normal day?', opts:[
     ['About 8','2 arrivals a second times 4 seconds each is 8 in progress. This is Little\'s law.'],
     ['About 2','That would be right if each photo took one second.'],
     ['About 80','Ten times too many. Multiply the arrival rate by the time each photo takes.'],
     ['About 1','One worker finishes a photo every 4 seconds, and 8 more arrive in that time.']]},
   { ask:'What goes in the gap?', opts:[
     ['Object storage plus a durable queue, then reply `202 Accepted`','Accepting an entry is quick and durable, and workers consume at their own pace. SQS or RabbitMQ would do this job.'],
     ['A synchronous call to a worker, with a longer timeout','Entrants would hold connections open during the slow work, and a crash would lose it.'],
     ['A cache of recently processed photos','Every photo is new, so there is almost nothing to reuse.'],
     ['A load balancer that sends each photo to the least busy worker','It spreads the work evenly, but has nowhere to keep photos when every worker is busy.']]},
   { ask:'In the final hour uploads reach 50 per second. Your 40 workers finish 10 per second, so the queue grows by 40 every second. What do you do?', opts:[
     ['Autoscale workers on the age of the oldest message, and show entrants "received"','Entries are already safe, so the backlog only affects waiting time. Message age measures that directly, which queue length alone does not.'],
     ['Cap the queue and return an error when it is full','That turns entrants away right at the deadline, and the brief says no entry may be lost.'],
     ['Let the web servers resize the photos that workers cannot reach','The web servers then slow down and stop accepting uploads, which is the one job they must do.'],
     ['Drop the oldest jobs so that new ones start sooner','Those are real entries, and the brief says none may be lost.']]},
   { ask:'An interviewer asks what your design gives up. What do you say?', opts:[
     ['Processed photos appear late at peak, but every upload is accepted.','You traded something people can wait for against something they cannot get back.'],
     ['Processed photos appear at once, but uploads take longer.','It is the other way round. The upload returns quickly and the processing lags.'],
     ['Nothing, because the queue makes each photo faster to process.','Each photo still takes 4 seconds. The queue changes when the work happens, not how much.'],
     ['A little storage, but every job is certain to run only once.','Most queues deliver at least once, so a crash can cause a repeat and workers must be idempotent.']]},
   { ask:'When should a worker acknowledge a message so that the queue can delete it?', opts:[
     ['After the resized photo is safely stored','If the worker dies earlier, the message becomes visible again and another worker retries it. That is at-least-once delivery.'],
     ['As soon as it receives the message','A crash halfway would then lose the entry. That is at-most-once delivery.'],
     ['Just before it writes the result','The write can still fail after the message has gone.'],
     ['Never, and let messages expire','Every photo would be processed again and again until it expired.']]}],
  trap:'Make the resize step safe to repeat, because a job may be delivered more than once.',
  talk:'"What if one photo always crashes its worker?" Limit the retries, then move the message to a dead-letter queue, raise an alert and keep the rest flowing.' },

{ id:'halve', kind:'algo', title:'Smallest worker memory',
  text:'A batch job reads chunks of `sizes` megabytes. Split them, in order, into at most `k` contiguous groups, one per worker. Every worker has the same memory limit. Return the smallest limit that fits every group.',
  input:'sizes = [4, 3, 2, 5, 1], k = 3', output:'6', note:'A limit of 6 gives `[4]`, `[3, 2]` and `[5, 1]`.', limits:'1 ≤ k ≤ n ≤ 10⁵, 1 ≤ sizes[i] ≤ 10⁶',
  steps:[
   { opts:[
     ['Binary search on the answer','Checking one limit takes O(n), and feasibility is monotonic: limits go from too small to large enough exactly once.'],
     ['Greedy on its own','Greedy checks whether one limit is feasible. It does not tell you which limit to check.'],
     ['Sliding window','A window finds one subarray. Here the whole array has to be partitioned at once.'],
     ['Heap of least loaded workers','That suits jobs that can go to any worker. Here the groups must be contiguous and in order.']]},
   { opts:[
     ['If a limit is feasible, every larger limit is feasible too.','That gives a predicate of the form no, no, yes, yes. Binary search finds its first yes.'],
     ['The answer is always `ceil(sum / k)`.','Here that is 5, which needs four workers. It is only a lower bound, because chunks cannot be split.'],
     ['The array must be sorted before you can search.','You are searching the range of limits, which is already ordered. The array stays as it is.'],
     ['If a limit fails, a smaller one may still be feasible.','A smaller limit holds a subset of what the larger one holds, so it fails too.']]},
   { order:['Set `low = max(sizes)` and `high = sum(sizes)`','Compute `mid = (low + high) // 2`','Greedily count the workers needed at limit `mid`','If the count is at most `k`, set `high = mid`, otherwise set `low = mid + 1`','When `low == high`, return it'] },
   { note:'S is the sum of the sizes.', opts:[
     ['O(n log S) time, O(1) space','About log S feasibility checks, each a single O(n) pass.'],
     ['O(n × S) time, O(1) space','That is a linear scan over every limit. S can reach 10¹¹ here.'],
     ['O(log S) time, O(1) space','That counts the checks, but leaves out the O(n) cost of each.'],
     ['O(k × n²) time, O(k × n) space','That is the partition DP. It is correct, but far too slow at n = 10⁵.']]},
   { code:`while low < high:
    mid = (low + high) // 2
    if workers(mid) <= k:
        high = mid
    else:
        low = mid`, note:'On some inputs this never returns.', opts:[
     ['`low = mid` should be `low = mid + 1`','When `high = low + 1`, `mid` rounds down to `low`, so nothing changes and it loops forever. `mid` has failed, so it is safe to skip.'],
     ['`high = mid` should be `high = mid - 1`','`mid` is feasible, so it may be the answer. Skipping it can miss the minimum.'],
     ['`low < high` should be `low <= high`','With `high = mid`, that would add an infinite loop once they meet.'],
     ['`low` should start at 0','That is wasteful, and a limit below the largest chunk cannot hold it at all. It does not cause the hang.']]}],
  code:`def smallest_limit(sizes, k):
    def workers(limit):
        count, used = 1, 0
        for size in sizes:
            if used + size > limit:
                count, used = count + 1, 0
            used += size
        return count
    low, high = max(sizes), sum(sizes)
    while low < high:
        mid = (low + high) // 2
        if workers(mid) <= k:
            high = mid
        else:
            low = mid + 1
    return low`,
  trap:'In languages with fixed-size integers, `low + high` can overflow. Write `low + (high - low) / 2`.',
  talk:'"How did you know to search the answer?" Look for "minimise the maximum" or "maximise the minimum", plus a cheap yes or no check that is monotonic.',
  practice:[[410,'Split Array Largest Sum'],[875,'Koko Eating Bananas']] },

{ id:'once', kind:'design', title:'Charged twice for one coffee',
  text:'A phone app takes 300,000 payments a day over patchy networks. About 1 in 200 requests reaches the server but times out before the app hears back. The app then retries, and some customers pay twice.',
  nodes:['Phone app','Payment API','?','Card provider'], fill:'Key store', hot:1,
  steps:[
   { ask:'How many payments a day leave the app unsure what happened?', opts:[
     ['About 1,500','300,000 divided by 200. That is far too many to fix by hand.'],
     ['About 150','That would be 1 in 2,000.'],
     ['About 15,000','That would be 1 in 20.'],
     ['About 15','That would be 1 in 20,000.']]},
   { ask:'What do you add?', opts:[
     ['An idempotency key sent by the client, stored with the result','A retry carries the same key, so the server returns the first result. Payment APIs commonly take it as an `Idempotency-Key` header.'],
     ['A rule that blocks two equal amounts within a minute','Two people buying the same coffee on one card is a real case, and you would refuse it.'],
     ['A queue that holds payments until the network recovers','A queue can deliver twice as well, and it cannot tell a retry from a new payment.'],
     ['A setting that turns off retries in the app','The customer sees an error and taps Pay again, which is still a second payment.']]},
   { ask:'The server crashes after the provider takes the money, but before the result is saved. The app retries with the same key. What should the server do?', opts:[
     ['Ask the provider what happened to that key, then save and return the result','The key was saved as "started" and passed to the provider, so the provider can say what happened.'],
     ['Charge the card, because no result was saved for that key','No saved result means unknown, not unpaid. This is how the double charge happens.'],
     ['Return success, because the key shows a payment had started','Started is not the same as paid. The provider may have declined it.'],
     ['Delete the key and ask the customer to start again','The first charge may have gone through, and you have just thrown away the way to find it.']]},
   { ask:'An interviewer asks what your design costs. What do you say?', opts:[
     ['An extra write per payment, plus keys kept for a day or so.','A small, known cost against refunds and lost trust.'],
     ['Nothing, because the keys can live in the server\'s memory.','A restart would forget them, and a retry may reach a different server.'],
     ['Slower retries, but the network now delivers each request once.','The network still delivers repeats. You made the repeats harmless.'],
     ['Some storage, but daily checks against the provider can stop.','Keep those checks. They catch whatever the keys miss, such as bugs.']]},
   { ask:'Two retries with the same key arrive at the same instant on two servers. What guarantees that only one charges the card?', opts:[
     ['A `UNIQUE` constraint on the key, inserted before charging','The database lets one insert succeed and rejects the other. Only the server whose insert succeeded may charge.'],
     ['A `SELECT` for the key, then an `INSERT` if it is missing','Both servers can select before either inserts. This is a check-then-act race.'],
     ['A mutex in the payment service','A mutex lives in one process. The other server cannot see it.'],
     ['A plain index on the key column','An index makes the lookup fast, but only a unique one rejects duplicates.']]}],
  trap:'Create the key when the customer opens the payment screen. A new key for each retry protects nothing.',
  talk:'"So is this exactly-once?" Not at the network level. Delivery is at least once, and idempotent processing makes the effect happen once.' },

{ id:'ripple', kind:'algo', title:'Farthest rack from a switch',
  text:'A data centre is a grid: `S` is a switch, `.` is a rack and `#` is blocked. Cables run between cells that share an edge. Return the largest distance from any rack to its nearest switch, or -1 if some rack cannot reach one.',
  input:'grid = ["S..", "##.", "..S"]', output:'2', note:'The top right rack is 2 hops from either switch.', limits:'1 ≤ m, n ≤ 1000',
  steps:[
   { opts:[
     ['Breadth-first search','The graph is unweighted, so BFS visits cells in order of distance and the first visit is a shortest path.'],
     ['Depth-first search','DFS finds a path, but not necessarily a shortest one.'],
     ['Union-find','It answers whether two cells are connected, not how far apart they are.'],
     ['Dynamic programming, row by row','A shortest path can go up or left, so one pass sees cells before their distances are final.']]},
   { opts:[
     ['Put every switch in the queue at distance 0 and run one BFS.','This is multi-source BFS. It acts like one virtual source joined to every switch, so each first visit is from the nearest.'],
     ['Run a BFS from every rack and stop at the first switch.','That is correct, but O((m × n)²) in the worst case, which is 10¹² steps at the limits.'],
     ['Run a BFS from every switch and keep the minimum.','That is correct, but it costs O(m × n) for every switch. One search can do it.'],
     ['Start at the centre and expand outwards.','Distance to a switch has nothing to do with the centre of the grid.']]},
   { order:['Enqueue every switch with distance 0','Dequeue the cell at the front','Enqueue each unvisited rack next to it with distance + 1','When the queue is empty, return -1 if any rack was never visited','Otherwise return the largest distance'] },
   { opts:[
     ['O(m × n) time, O(m × n) space','Each cell is enqueued at most once and checks four neighbours. In graph terms this is O(V + E).'],
     ['O(m × n × switches) time, O(m × n) space','That is one BFS for each switch.'],
     ['O(m × n) time, O(1) space','The queue and the visited distances both grow with the grid.'],
     ['O(m × n × log(m × n)) time, O(m × n) space','That is Dijkstra with a heap. With unit weights, a plain queue is already in order.']]},
   { code:`queue = deque(switches)
while queue:
    r, c = queue.pop()
    for cell in neighbours(r, c):
        if cell not in dist:
            dist[cell] = dist[r, c] + 1
            queue.append(cell)`, note:'On some grids the distances come out too large.', opts:[
     ['`queue.pop()` should be `queue.popleft()`','`pop` takes the newest cell, which turns the queue into a stack and the search into DFS. BFS needs first in, first out.'],
     ['`dist[cell]` should be set when the cell is dequeued','Setting it on enqueue is right. Waiting would let one cell join the queue several times.'],
     ['The switches should start at distance 1','A switch is 0 hops from itself.'],
     ['The search should restart for each switch','Starting from all of them together is what makes it fast.']]}],
  code:`from collections import deque

def farthest_rack(grid):
    m, n = len(grid), len(grid[0])
    dist = {(r, c): 0 for r in range(m)
            for c in range(n) if grid[r][c] == "S"}
    queue = deque(dist)
    while queue:
        r, c = queue.popleft()
        for p in ((r+1, c), (r-1, c), (r, c+1), (r, c-1)):
            if (0 <= p[0] < m and 0 <= p[1] < n
                    and grid[p[0]][p[1]] == "." and p not in dist):
                dist[p] = dist[r, c] + 1
                queue.append(p)
    cells = sum(ch != "#" for row in grid for ch in row)
    return max(dist.values(), default=0) if len(dist) == cells else -1`,
  trap:'Mark a cell as visited when you enqueue it, not when you dequeue it, or the queue fills with duplicates.',
  talk:'"What if cables have different lengths?" Then the graph is weighted, so use Dijkstra with a min-heap at O(E log V).',
  practice:[[994,'Rotting Oranges'],[542,'01 Matrix']] },

{ id:'shard', kind:'design', title:'One shop too many',
  text:'An order system hosts 10,000 shops in one database. It holds 2 billion orders of about 1 KB each, and it can no longer keep up with writes. Nearly every query asks about a single shop.',
  nodes:['Shops','Order API','?','Order data'], fill:'Shard router', hot:3,
  steps:[
   { ask:'Roughly how much order data is there?', opts:[
     ['About 2 TB','2 billion times 1 KB is 2 trillion bytes, before indexes and copies.'],
     ['About 200 GB','That would be 200 million orders.'],
     ['About 20 GB','That would be 20 million orders.'],
     ['About 20 TB','That would be 10 KB for each order.']]},
   { ask:'How do you spread the load?', opts:[
     ['Shard by shop id','Each query names one shop, so it goes to one database, and writes spread out across shops.'],
     ['Shard by order date','All of today\'s orders would go to one shard. A key that only grows always creates a write hot spot.'],
     ['Keep one database and add read replicas','Replicas scale reads. Every replica still applies every write, and writes are the problem.'],
     ['Shard by a hash of the order id','Writes spread well, but a query for one shop becomes a scatter-gather across every shard.']]},
   { ask:'One shop runs a huge sale and makes 30% of all writes. Its database is struggling. What do you do?', opts:[
     ['Split that shop\'s orders over several databases, and leave the rest alone','You fix the hot spot, and only that shop pays for the added complexity.'],
     ['Re-split every shop by order id, so that no shop can be hot','All 10,000 shops would get slower queries because of one.'],
     ['Put a cache in front of the struggling database','The load is new orders being written, and a cache helps with repeated reads.'],
     ['Move that shop to a database it shares with quieter shops','It still brings 30% of all writes to a single database.']]},
   { ask:'An interviewer asks what your design gives up. What do you say?', opts:[
     ['Reports for the big shop must combine several databases.','The cost lands on one shop, and the other 9,999 still ask one database.'],
     ['Reports for every shop must combine several databases.','Only the shop you split has that problem.'],
     ['Reports cost the same, but orders may go missing in the move.','A careful move copies, checks and then switches over. Losing orders is a bug, not a tradeoff.'],
     ['Nothing, because each database now has less to do.','Splitting data always makes some question harder. Say which one.']]},
   { ask:'Orders now live on many shards. How do you generate order ids that are unique and roughly sorted by time?', opts:[
     ['A timestamp, a shard number and a sequence, packed into 64 bits','This is the idea behind Snowflake ids. Each shard generates its own without talking to the others.'],
     ['`AUTO_INCREMENT` on each shard','Every shard would hand out 1, 2, 3, so ids collide between shards.'],
     ['`SELECT MAX(id) + 1` across all shards','It asks every shard on each write, and two writers can still get the same number.'],
     ['A random UUID (version 4)','It is unique, but not sorted by time, and random keys scatter inserts across a B-tree index.']]}],
  trap:'Keep a lookup of which shop lives where. A bare `shop_id % databases` moves almost everything when you add one.',
  talk:'"How do you move a shop without downtime?" Copy its rows, stream the changes made meanwhile, verify, then switch its entry in the shard directory.' },

{ id:'heap', kind:'algo', title:'Live k-th slowest request',
  text:'Request latencies arrive as an unbounded stream. Once at least `k` have arrived, output the k-th largest latency so far after each new one.',
  input:'latencies = [5, 9, 3, 8, 10], k = 3', output:'[3, 5, 8]', note:'After 5, 9 and 3 arrive, the third largest is 3.', limits:'1 ≤ k ≤ 10⁴, and n is too large to store',
  steps:[
   { opts:[
     ['Heap (priority queue)','You need the extreme of a small, changing set over and over. A heap gives O(1) peek and O(log k) updates.'],
     ['Sort after each arrival','You would have to store all n values, at O(n log n) per arrival.'],
     ['Monotonic stack','A stack discards values that newer ones beat. Here an old large value still counts.'],
     ['Hash map of counts','It counts values well, but has no order, so finding the k-th largest means a scan.']]},
   { opts:[
     ['Keep the `k` largest values in a min-heap.','The root is the k-th largest, and it is also the value to evict when a larger one arrives.'],
     ['Keep every value in a max-heap.','The root would be the largest, not the k-th, and memory would grow with the stream.'],
     ['Keep only the k-th largest value.','When a larger value arrives, you need the one ranked just above it, which you did not keep.'],
     ['Keep the latest `k` values in a ring buffer.','That gives the most recent values, not the largest.']]},
   { order:['Create an empty min-heap','Push the new latency','If the heap size is above `k`, pop the minimum','If the heap size equals `k`, output the root'] },
   { opts:[
     ['O(log k) per arrival, O(k) space','The heap never holds more than k + 1 values, so each push and pop sifts through log k levels.'],
     ['O(log n) per arrival, O(n) space','That is a heap of the whole stream. You keep only k.'],
     ['O(k) per arrival, O(k) space','That is a sorted array, where an insert shifts elements.'],
     ['O(1) per arrival, O(k) space','A peek is O(1), but an insert has to restore the heap property.']]},
   { code:`heapq.heappush(heap, latency)
if len(heap) > k:
    heap.pop()
if len(heap) == k:
    output.append(heap[0])`, note:'On the example this returns `[3, 3, 3]`.', opts:[
     ['`heap.pop()` removes the last array slot, not the minimum','A Python heap is a plain list with the minimum at index 0. Use `heapq.heappop(heap)`.'],
     ['The values should be negated to make a max-heap','A max-heap would evict the largest, which is what you want to keep.'],
     ['The size check should come before the push','Then the new value would never be compared with the current minimum.'],
     ['`heap[0]` should be `heap[-1]`','The last slot of the array has no special meaning. The minimum is at index 0.']]}],
  code:`import heapq

def kth_slowest(latencies, k):
    heap, output = [], []
    for latency in latencies:
        heapq.heappush(heap, latency)
        if len(heap) > k:
            heapq.heappop(heap)
        if len(heap) == k:
            output.append(heap[0])
    return output`,
  trap:'It feels backwards, but the k largest need a min-heap, because you evict the smallest.',
  talk:'"What about a live p99?" Then k grows with n, so a fixed-size heap no longer works. Monitoring systems use approximate sketches or histograms instead.',
  practice:[[703,'Kth Largest Element in a Stream'],[347,'Top K Frequent Elements']] },

{ id:'bucket', kind:'design', title:'The noisy weather app',
  text:'A public weather API allows each customer key 10 requests per second on average. Well-behaved apps send a burst of about 30 requests when they open, then go quiet. There are 5,000 keys.',
  nodes:['Customer apps','?','Weather API','Forecast data'], fill:'Rate limiter', hot:1,
  steps:[
   { ask:'If every key used its full allowance, how many requests per second would you serve?', opts:[
     ['50,000','5,000 keys times 10 per second. This is the load to plan for.'],
     ['5,000','That is one request per second for each key.'],
     ['500,000','That is 100 per second for each key.'],
     ['150,000','That is every key sending its 30-request burst in the same second, not the sustained load.']]},
   { ask:'What goes in the gap?', opts:[
     ['A token bucket for each key: refill 10 a second, capacity 30','The refill rate sets the average and the capacity allows the opening burst.'],
     ['A fixed window counter for each key that stops at 10 a second','A normal app opening with 30 requests would have 20 of them refused.'],
     ['A queue for each key that releases 10 requests a second','The last requests in the opening burst would wait about 3 seconds, and noisy keys would fill memory.'],
     ['A blocklist that bans any key going over 10 in a second','Every well-behaved app does that each time it opens.']]},
   { ask:'You run 20 API servers, and each keeps its own buckets in memory. One key is getting 200 requests a second. What do you change?', opts:[
     ['Keep the buckets in one fast shared store, updated atomically','All 20 servers now draw from the same bucket, and two of them cannot spend the same token.'],
     ['Give each server a twentieth of the limit for every key','Each server\'s share would be half a request a second, so a burst that lands unevenly gets refused.'],
     ['Send all the traffic through one server that keeps the count','That server becomes the bottleneck, and everything stops if it fails.'],
     ['Copy the bucket counts between the servers once a minute','A key could overspend on every server for a whole minute before anyone noticed.']]},
   { ask:'An interviewer asks what happens when the shared store goes down. What do you say?', opts:[
     ['We let requests through for a while, since weather data is low risk.','You chose how it fails and tied the choice to this product. A login limit might choose the opposite.'],
     ['We refuse all requests, since the limit protects us.','That turns a problem in a helper into a full outage of the product.'],
     ['It will not go down, since the store keeps several copies.','Copies make failure rarer, not impossible. The question is what you do then.'],
     ['Nothing changes, since the buckets are only for billing.','They are what stops one noisy key from using up everyone\'s capacity.']]},
   { ask:'How do you store each bucket so that a check is cheap and atomic?', opts:[
     ['Token count and last refill time, updated in one Lua script','You compute the refill from the elapsed time when a request arrives, and Redis runs the script atomically.'],
     ['Token count only, with a job adding 10 to every key each second','That is 5,000 writes a second even when nobody calls, and the job is one more thing to fail.'],
     ['Token count only, using `GET` and then `DECR`','Two servers can both read 1 and both spend it, unless the check and the update are one atomic step.'],
     ['Every request timestamp, in a sorted set','That is a sliding window log. It is accurate, but stores one entry per request instead of two numbers per key.']]}],
  trap:'Tell refused clients when to try again (status 429 with `Retry-After`), or they will retry at once.',
  talk:'"What does the client see?" Status 429 with `Retry-After`. Well-behaved clients then back off exponentially with jitter, so they do not all return at once.' },

{ id:'prefix', kind:'algo', title:'Memory deltas that match',
  text:'A profiler logs each allocation as a positive number of bytes and each free as a negative one. Count the contiguous subarrays of `deltas` whose sum equals `target`.',
  input:'deltas = [2, -1, 3, -2, 2], target = 2', output:'5', note:'Two of the five are the single elements equal to 2.', limits:'1 ≤ n ≤ 10⁵, -10⁴ ≤ deltas[i] ≤ 10⁴',
  steps:[
   { opts:[
     ['Prefix sums with a hash map','A subarray sum is the difference of two prefix sums, and a hash map finds the matching earlier one in O(1) on average.'],
     ['Sliding window','Negative values mean the sum is not monotonic, so you cannot tell which pointer to move.'],
     ['Sort, then use two pointers','Sorting destroys contiguity.'],
     ['Kadane’s algorithm','That finds the maximum subarray sum. Here you count the subarrays with one exact sum.']]},
   { opts:[
     ['A subarray sums to `target` when `prefix[j] - prefix[i] = target`.','So at each j, ask how many earlier prefixes equal `prefix[j] - target`.'],
     ['A subarray sums to `target` when two of its elements add up to it.','That is Two Sum. A subarray can have any length, and every element in it counts.'],
     ['After a match, the next subarray must start past it.','Subarrays can overlap. In the example, `[2]` and `[2, -1, 3, -2]` both count.'],
     ['Once the sum passes `target`, extending cannot reach it again.','A later negative value can bring the sum back down.']]},
   { order:['Create a map with prefix sum 0 seen once','Add the next delta to the running prefix sum','Add `seen[prefix - target]` to the answer','Increment `seen[prefix]`','After the last delta, return the answer'] },
   { opts:[
     ['O(n) time, O(n) space','One pass with an average O(1) lookup per element. In the worst case all n prefix sums are distinct.'],
     ['O(n²) time, O(1) space','That checks every start and end pair. The map replaces the inner loop.'],
     ['O(n) time, O(1) space','Earlier prefix sums have to be remembered, and there can be n of them.'],
     ['O(n log n) time, O(n) space','That would be the cost with a balanced tree instead of a hash map.']]},
   { code:`seen = {0}
for delta in deltas:
    prefix += delta
    if prefix - target in seen:
        answer += 1
    seen.add(prefix)`, note:'On the example this returns 4 instead of 5.', opts:[
     ['`seen` must count occurrences, not just membership','The same prefix sum can occur several times, and each occurrence starts a different subarray. Use a map of counts.'],
     ['`seen` should start empty','Then subarrays that start at index 0 would be missed, and the count would drop further.'],
     ['`seen.add` should run before the check','With `target = 0`, that would count empty subarrays.'],
     ['`prefix` should reset to 0 after a match','That would miss overlapping subarrays.']]}],
  code:`from collections import Counter

def count_matches(deltas, target):
    seen = Counter({0: 1})
    prefix = answer = 0
    for delta in deltas:
        prefix += delta
        answer += seen[prefix - target]
        seen[prefix] += 1
    return answer`,
  trap:'Look up before you record. The other way round, a target of 0 would count empty subarrays.',
  talk:'"Could you use O(1) space?" Not for this version. With only non-negative values, a sliding window could do it.',
  practice:[[560,'Subarray Sum Equals K'],[525,'Contiguous Array']] },

{ id:'fanout', kind:'design', title:'A feed for fifty million',
  text:'A social app gets 1 million posts a day. An average author has 200 followers. People open their feed 50 million times a day and expect it to load at once.',
  nodes:['Authors','Post API','?','Follower feeds'], fill:'Fan-out workers', hot:2,
  steps:[
   { ask:'If every post is copied to each follower\'s feed, how many copies is that a day?', opts:[
     ['About 200 million','1 million posts times 200 followers. That is a lot, but the writes are small and can run in the background.'],
     ['About 50 million','That is the number of times people open their feed.'],
     ['About 20 million','That would be 20 followers per author.'],
     ['About 2 billion','That would be 2,000 followers per author.']]},
   { ask:'How should feeds be built?', opts:[
     ['Fan-out on write: push each post id into every follower\'s feed','The slow work happens when someone posts, so opening a feed is one quick read.'],
     ['Fan-out on read: query everyone the reader follows on each open','If people follow about 200 accounts, 50 million opens become about 10 billion lookups a day.'],
     ['Rebuild every feed in one batch job each night','Posts would show up as much as a day late.'],
     ['Keep one global list of posts and filter it on the phone','Each phone would download a million posts a day to show a few.']]},
   { ask:'An account with 20 million followers posts. The copying takes minutes and holds up everyone else\'s posts. What do you change?', opts:[
     ['Go hybrid: skip the push for huge accounts, and merge their posts in on read','A reader follows only a few huge accounts, so the merge is small, and 20 million writes disappear.'],
     ['Stop copying for all accounts, and build every feed when it opens','That fixes the rare case by slowing down all 50 million opens.'],
     ['Copy to the 20 million followers from the web server itself','The work is the same size, and now it blocks the server that takes new posts.'],
     ['Retry the copying job whenever it runs for longer than a minute','Starting again adds writes to a job that already has too many.']]},
   { ask:'An interviewer asks what your design gives up. What do you say?', opts:[
     ['Two ways to build a feed, and a slightly heavier read.','You accept more code to maintain so that no single post causes 20 million writes.'],
     ['One way to build a feed, and slightly heavier writes.','You now have two ways, and the writes for huge accounts got lighter.'],
     ['Posts from huge accounts always arrive later than others.','They are merged in when the feed opens, so they can appear at once.'],
     ['Nothing, since each kind of account gets its best method.','Each part is a good fit, but running both has a cost. Name it.']]},
   { ask:'New posts arrive while someone scrolls. How should the API fetch the next page of a feed?', opts:[
     ['`WHERE (created_at, id) < (?, ?) ORDER BY created_at DESC, id DESC LIMIT 20`','This is cursor (keyset) pagination. In PostgreSQL an index on both columns jumps straight to the cursor, and new posts do not shift the pages. Some databases handle this row comparison poorly and need it written out.'],
     ['`ORDER BY created_at DESC LIMIT 20 OFFSET 40`','New posts push items down, so the reader sees repeats. The database also reads and discards the skipped rows.'],
     ['`ORDER BY created_at DESC`, then slice in the API server','That reads the whole feed to return 20 rows.'],
     ['`WHERE created_at < ? LIMIT 20`','With no ORDER BY the database may return any 20 matching rows, and posts with equal timestamps can be skipped.']]}],
  trap:'Store post ids in the feeds, not the full posts. Then an edited or deleted post is right everywhere.',
  talk:'"Push or pull?" Name both: fan-out on write makes reads cheap, fan-out on read makes writes cheap, and most large feeds mix them.' },
];

// One relic per concept, each with a creature asleep inside. Both act out the idea.
export const RELICS: Record<string, Relic> = {
  window:{name:'Travelling Frame', concept:'Sliding window', rarity:'Common', does:'It slides along a scroll, adding one letter as it drops another.', creature:'Inchworm', how:'It stretches its front, then pulls up its back.'},
  cache:{name:'Innkeeper’s Front Shelf', concept:'Cache', rarity:'Common', does:'It keeps popular items within reach, though they can go stale.', creature:'Hamster', how:'It keeps favourites in its cheeks, with little room.'},
  stack:{name:'Monk’s Bowls', concept:'Stack', rarity:'Common', does:'Only the top bowl can be lifted.', creature:'Tortoise Tower', how:'The last to climb on is the first off.'},
  queue:{name:'Patient Postbox', concept:'Message queue', rarity:'Common', does:'It holds letters until the reader is ready.', creature:'Penguin', how:'It waits its turn in line.'},
  halve:{name:'Halving Blade', concept:'Binary search', rarity:'Common', does:'Each cut on a sorted rope discards the half you don’t need.', creature:'Mantis', how:'One strike, and half the rope is gone.'},
  once:{name:'Once-Only Seal', concept:'Idempotency', rarity:'Rare', does:'Pressing it twice leaves the same single mark.', creature:'Elephant', how:'It remembers it already did that.'},
  ripple:{name:'Ripple Bell', concept:'Breadth-first search', rarity:'Rare', does:'Its ring reaches everything one step away, then two.', creature:'Frog', how:'It visits every near lily pad before a far one.'},
  shard:{name:'Divided Map', concept:'Sharding', rarity:'Rare', does:'Each piece covers one region, so you must know which to open.', creature:'Octopus', how:'Each arm looks after its own region.'},
  heap:{name:'Crown Scale', concept:'Heap', rarity:'Rare', does:'The heaviest stone always rises to the top.', creature:'Mountain Goat', how:'The strongest always holds the peak.'},
  bucket:{name:'Gatekeeper’s Hourglass', concept:'Rate limiter', rarity:'Common', does:'It lets only so many through before the sand runs out.', creature:'Badger', how:'It guards the door and counts who enters.'},
  prefix:{name:'Pilgrim’s Tally Rod', concept:'Prefix sums', rarity:'Rare', does:'Subtract two marks to get the distance between them.', creature:'Snail', how:'Its trail keeps a running total.'},
  fanout:{name:'Hundred-Thread Loom', concept:'Fan-out', rarity:'Rare', does:'One pull at the top moves every thread below.', creature:'Spider', how:'It tugs once, and the whole web feels it.'},
};
