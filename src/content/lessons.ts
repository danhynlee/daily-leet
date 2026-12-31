import type { Option, ProblemLink } from './puzzles'

// A lesson is a list of cards: h heading, t text, code, and either opts (first is right) or play (a step in sims.tsx).
// Lessons use a different problem from the puzzle, so the puzzle still tests something.
export interface Card {
  h: string
  t?: string
  code?: string // ____ marks the gap that the right option fills
  opts?: Option[]
  play?: string
}

// The learning path. Each entry is a concept id; foundations have a lesson but no puzzle.
export const PATH = [
  {title:'Foundations', ids:['bigo','array','hashmap']},
  {title:'Algorithms', ids:['window','prefix','stack','halve','ripple','heap']},
  {title:'System design', ids:['cache','queue','bucket','once','shard','fanout']},
];

export const LESSONS: Record<string, Card[]> = {
window:[
  { h:'Start with brute force', t:'Given `load = [4, 2, 5, 1, 6, 3]`, find the largest sum of any 3 consecutive values. A **subarray** is a contiguous slice of an array. Brute force sums every subarray of length k, which is O(n × k). For n = 10⁵ and k = 10⁴ that is a billion additions.' },
  { h:'You know `4 + 2 + 5 = 11`. What is the cheapest way to get the next sum, `2 + 5 + 1`?', opts:[
    ['11 − 4 + 1','Subtract the element that leaves and add the one that enters. Each step is O(1) whatever k is, so the whole pass is O(n). This is a **fixed-size** sliding window.'],
    ['2 + 5 + 1','Correct, but it repeats k − 1 additions that you have already done.'],
    ['11 + 1','The window moved, so index 0 has to leave the sum too.']]},
  { h:'Now a variable-size window', t:'Find the longest subarray whose sum is **at most 8**. The window is `[left, right)`: `left` is included, and `right` is the next index to read. Its **invariant** is that the sum is at most 8. Expand while it holds, and shrink when it breaks.', play:'window' },
  { h:'Why can `left` skip an index and never come back to it?', opts:[
    ['Every longer window from that index is also over the limit','That window was already over 8. Values are non-negative, so extending it cannot lower the sum. This is the correctness argument interviewers want to hear.'],
    ['The skipped index always held the largest value','No. You dropped the 2 while the 4 stayed.'],
    ['Each index may only be used once','That is not a rule. It is a result of how the sums behave.']]},
  { h:'What goes in the gap?', code:`def longest_at_most(load, limit):
    left = total = best = 0
    for right, value in enumerate(load):
        total += value              # expand
        while ____:
            total -= load[left]     # shrink
            left += 1
        best = max(best, right - left + 1)
    return best`, t:'Here `right` is the last index in the window, so the length is `right - left + 1`.', opts:[
    ['total > limit','Shrink until the invariant holds again. After the loop the window is always valid, so it is safe to record.'],
    ['total <= limit','That shrinks a window that is already valid.'],
    ['left < right','That shrinks to one element every time, whatever the sum.']]},
  { h:'Trace it. With `load = [3, 2, 4, 1, 1, 5, 2]` and `limit = 8`, what is `left` after the loop body runs for `right = 5`?', opts:[
    ['3','Before it, `left` is 1 and the sum is 8. Adding 5 gives 13. Dropping 2 gives 11, and dropping 4 gives 7, so `left` stops at 3.'],
    ['2','One shrink brings 13 down to 11, which is still over 8.'],
    ['5','That would drop more than needed. The sum is already 7 at `left = 3`.']]},
  { h:'There is a `while` inside a `for`. Why is this O(n) and not O(n²)?', opts:[
    ['`left` only moves forward, so it moves at most n times in total','This is **amortised analysis**: one iteration can be expensive, but all of them together cost at most 2n pointer moves.'],
    ['The inner loop runs at most once per iteration','It can run many times. You just traced two shrinks in one iteration.'],
    ['The inner loop only does constant-time work','True for each step, but you still have to bound how many steps there are.']]},
  { h:'Which of these is a sliding window problem?', t:'Check three things: a **contiguous** range, an **optimum or a count** over ranges, and a condition that is **monotonic** as the range grows.', opts:[
    ['Longest substring with no repeated character','Contiguous, a longest, and expanding can only add repeats. Keep a hash map of each character’s last index.'],
    ['Two values anywhere in an array that sum to a target','They need not be contiguous. Use a hash map, or two pointers if the array is sorted.'],
    ['Longest subarray with sum at most k, with negative values allowed','Expanding can now lower the sum, so the condition is not monotonic. Prefix sums are the starting point.']]},
],
cache:[
  { h:'Why cache at all?', t:'As a rough guide, a memory read takes about 100 nanoseconds, a Redis call inside one data centre under a millisecond, and a database query that touches disk several milliseconds or more. A **cache** keeps hot results in memory, so it cuts **latency** and takes load off the database.' },
  { h:'You be the cache', t:'Six `GET` requests arrive, one at a time. Your cache has a capacity of **2 keys**. Serve each request from the right place, and choose a victim when you need an **eviction**.', play:'cache' },
  { h:'A hit takes 1 ms. A miss takes 11 ms: 1 to check the cache and 10 for the database. What is the average latency at a 90% hit rate?', opts:[
    ['2 ms','0.9 × 1 + 0.1 × 11 = 2.0. At 99% it falls to 1.1 ms, and the database gets a tenth of the traffic it had at 90%. The last few percent matter most.'],
    ['1.1 ms','That is the average at 99%.'],
    ['6 ms','That is the average at 50%.']]},
  { h:'Which data structures give an LRU cache O(1) `get` and `put`?', t:'You need to find a key fast, move it to "most recent", and drop the oldest.', opts:[
    ['A hash map plus a doubly linked list','The map finds the node in O(1), and the list unlinks and moves it in O(1). This is LeetCode 146, a very common interview question.'],
    ['A hash map plus a sorted array','Moving a key to the end shifts the elements after it, which is O(n).'],
    ['A min-heap ordered by last use','Each update is O(log n), and finding a key inside a heap is O(n) without a map beside it.']]},
  { h:'What goes in the gap?', t:'This read path is called **cache-aside**, or lazy loading. The app talks to both stores.', code:`def get_user(user_id):
    key = f"user:{user_id}"
    user = cache.get(key)
    if user is None:                     # miss
        user = db.fetch_user(user_id)
        ____
    return user`, opts:[
    ['cache.set(key, user, ttl=60)','Fill the cache on a miss so the next read is a hit. The **TTL** (time to live) limits how stale the copy can get.'],
    ['db.save_user(user)','The row just came from the database, so there is nothing to write.'],
    ['cache.delete(key)','There is nothing to delete. The key was missing.']]},
  { h:'A user changes their name. What should the write path do in cache-aside?', opts:[
    ['Update the database, then delete the cache key','The next read misses and loads the new row. Keep the TTL as a safety net in case the delete fails.'],
    ['Update the cache, and let the TTL write it to the database','A TTL only expires entries. It never writes anything back, so the change would be lost.'],
    ['Update the database only','Readers get the old name until the TTL runs out. That is fine for some data, but it is a choice you should state.']]},
  { h:'**Write-back** caching saves to the cache first and to the database later, in batches. What is the main risk?', opts:[
    ['Losing writes if the cache node dies before it flushes','You trade durability for fast writes. **Write-through** updates both at once, which is safer and slower.'],
    ['Reads become slower than the database','Reads still come from memory.'],
    ['The cache can never evict anything','It can, but it must flush changed entries to the database first.']]},
  { h:'A hot key expires and 500 requests miss in the same instant. How many database queries run?', opts:[
    ['500','This is a **cache stampede**, or thundering herd. Fix it with a lock so that one request rebuilds the entry, and serve the old value meanwhile.'],
    ['1','That is the goal, but you have to build it. By default every request checks the cache on its own.'],
    ['0','The key is gone, so something has to load it.']]},
  { h:'A service handles 10 million reads a day. What is the average rate?', t:'**QPS** means queries per second. A day has 86,400 seconds, and rounding to 10⁵ is fine in an interview.', opts:[
    ['About 100 QPS','10⁷ / 10⁵ = 10². Then multiply by 2 to 10 for the peak, and say which factor you assumed.'],
    ['About 1,000 QPS','That is 100 million a day.'],
    ['About 10 QPS','That is 1 million a day.']]},
],
bigo:[
  { h:'What Big O measures', t:'**Big O** describes how the work grows as the input grows. It keeps the fastest-growing term and drops constants, so `3n + 20` steps is O(n). It says nothing about speed on small inputs. It tells you what happens at a million.' },
  { h:'Name the time complexity', t:'`n` is the length of `nums`.', play:'bigo' },
  { h:'A problem says n ≤ 10⁵ and allows about one second. Which complexity should you aim for?', t:'A rough budget is 10⁷ to 10⁸ simple operations a second, and less in Python.', opts:[
    ['O(n log n) or better','10⁵ × 17 is about 1.7 million steps. Reading the constraint first often tells you which pattern is expected.'],
    ['O(n²)','That is 10¹⁰ steps, which is minutes rather than a second.'],
    ['O(2ⁿ)','That is hopeless beyond n of about 25.']]},
  { h:'What is the complexity?', code:`for a in users:        # n users
    print(a)
for b in orders:       # m orders
    print(b)`, opts:[
    ['O(n + m)','One loop after the other adds up. Keep both letters, because either input could be the larger one.'],
    ['O(n × m)','That is for nested loops, where one runs in full for each step of the other.'],
    ['O(n)','That hides m. If there are a million orders and ten users, m is what matters.']]},
  { h:'What is the extra space used by this recursion?', code:`def total(nums, i=0):
    if i == len(nums):
        return 0
    return nums[i] + total(nums, i + 1)`, opts:[
    ['O(n)','Each call waits for the next one, so n frames sit on the call stack at once. Interviewers often check that you count this.'],
    ['O(1)','It creates no list, but the call stack is memory too.'],
    ['O(log n)','That is for recursion that halves the input each time.']]},
  { h:'Appending to a Python list is **amortised** O(1). What does that mean?', opts:[
    ['A rare append is slow, but the average over many is constant','When the list is full it copies everything to a larger block. Because the block grows in proportion, copies become rarer as it grows.'],
    ['Every append takes the same time','An append that triggers a resize copies the whole list.'],
    ['It is O(1) on most inputs and O(n) on unlucky ones','That describes average case over inputs. Amortised is a guarantee over a sequence of operations.']]},
],
array:[
  { h:'Why arrays are fast', t:'An **array** stores its elements side by side in memory. The address of element `i` is `start + i × size`, so reading any index is O(1). Neighbours also share cache lines, which makes a scan very fast in practice.' },
  { h:'What does it cost to insert at the front of an array of n elements?', opts:[
    ['O(n)','Every element has to shift one place. In Python that is `nums.insert(0, x)`. Use a deque if you need fast inserts at both ends.'],
    ['O(1)','That is the cost of appending at the end, on average.'],
    ['O(log n)','Finding a position in a sorted array takes O(log n), but making room still means shifting.']]},
  { h:'Two pointers', t:'The array is **sorted**. Find two values that sum to 10. Start one pointer at each end, and move the one that can fix the sum.', play:'array' },
  { h:'Why does this fail on an unsorted array?', opts:[
    ['Moving a pointer no longer changes the sum in a known direction','Sorted order is what lets you discard a value for good. Without it, sort first for O(n log n), or use a hash map.'],
    ['The pointers might never meet','They always move towards each other, so they do meet.'],
    ['It would take O(n²) time','It would still be fast. It would just be wrong.']]},
  { h:'What goes in the gap?', t:'Remove duplicates from a sorted array **in place**. `write` marks where the next kept value goes.', code:`def dedupe(nums):
    write = 1
    for read in range(1, len(nums)):
        if nums[read] != nums[read - 1]:
            ____
            write += 1
    return write if nums else 0`, opts:[
    ['nums[write] = nums[read]','Read and write pointers are a second common form. One scans, the other builds the answer, and it uses O(1) extra space.'],
    ['nums[read] = nums[write]','That overwrites a value you have not used yet.'],
    ['nums.pop(read)','Each pop shifts the rest, so the whole thing becomes O(n²).']]},
  { h:'What is wrong with this loop?', code:`text = ""
for word in words:
    text = text + word`, opts:[
    ['Each step can copy the whole string, so it can take quadratic time','Strings are immutable in Python, Java and JavaScript. Collect the parts and join them once, as in `"".join(words)`.'],
    ['Nothing, it is linear','CPython sometimes optimises this, but you should not rely on it.'],
    ['It uses too many variables','The cost is in the copying, not the variables.']]},
  { h:'What does the slice `nums[1:]` cost in Python?', opts:[
    ['O(n), because it copies','A recursive function that passes `nums[1:]` each time is O(n²). Pass an index instead.'],
    ['O(1), because it is a view','NumPy arrays and Go slices work that way. Python lists copy.'],
    ['O(log n)','Nothing is halved here.']]},
],
hashmap:[
  { h:'How a hash map finds a key', t:'A **hash function** turns the key into a number, and that number picks a **bucket**. The lookup goes straight there, so `get`, `put` and `delete` are O(1) on average, however many keys there are.' },
  { h:'Two keys land in the same bucket. What happens?', opts:[
    ['Both are kept, and a lookup compares keys to find the right one','That is a **collision**. Maps handle it by chaining or probing, and resize to keep buckets short. If every key collided, a lookup would be O(n).'],
    ['The second key overwrites the first','Only if the keys are equal. Sharing a bucket is not the same as being equal.'],
    ['The map raises an error','Collisions are normal, and every hash map is built to handle them.']]},
  { h:'Two Sum on an unsorted array', t:'Find two values that sum to 15. For each value, ask whether its partner has already gone past.', play:'hashmap' },
  { h:'Which of these can be a key in a Python dictionary?', opts:[
    ['The tuple `(3, 7)`','A key must be hashable, and its hash must never change. A tuple of numbers is a handy key for grid cells.'],
    ['The list `[3, 7]`','A list can change after it is stored, and then its hash would point to the wrong bucket.'],
    ['The set `{3, 7}`','Sets are mutable too. A `frozenset` would work.']]},
  { h:'What goes in the gap?', t:'Group words that are anagrams, such as "tea" and "eat". The trick is a key that is the same for every word in a group.', code:`from collections import defaultdict

def group_anagrams(words):
    groups = defaultdict(list)
    for word in words:
        key = ____
        groups[key].append(word)
    return list(groups.values())`, opts:[
    ['tuple(sorted(word))','Anagrams sort to the same letters. For words of length L that costs O(L log L) each. A tuple of 26 letter counts brings it down to O(L).'],
    ['len(word)','"tea" and "dog" have the same length, but are not anagrams.'],
    ['hash(word)','"tea" and "eat" are different strings, so their hashes differ.']]},
  { h:'When is a hash map the wrong choice?', opts:[
    ['When you need all keys between 100 and 200','Hashing destroys order, so you would scan everything. Use a sorted structure. Databases use a B-tree index for the same reason.'],
    ['When you need to count how often each word appears','That is one of its best uses.'],
    ['When you need to know if you have seen an id before','Also a good use. A hash set does exactly this.']]},
],
prefix:[
  { h:'The problem with repeated range sums', t:'You have a day of request counts and get many queries such as "how many between minutes `i` and `j`?" Summing each range takes O(n), so q queries cost O(n × q). A **prefix sum** array does the adding once.' },
  { h:'With `nums = [3, 1, 4, 1, 5]`, the prefix sums are `[0, 3, 4, 8, 9, 14]`. How do you get the sum of `nums[1]` to `nums[3]`?', t:'`prefix[i]` is the sum of the first `i` values.', opts:[
    ['`prefix[4] - prefix[1]`, which is 6','Take everything up to index 3, and remove what comes before index 1. Each query is now O(1).'],
    ['`prefix[3] - prefix[1]`, which is 5','That stops one value early. `prefix[3]` covers indexes 0 to 2.'],
    ['`prefix[4] - prefix[0]`, which is 9','That still includes `nums[0]`.']]},
  { h:'What goes in the gap?', code:`def build(nums):
    prefix = [0] * (len(nums) + 1)
    for i, value in enumerate(nums):
        ____
    return prefix`, opts:[
    ['prefix[i + 1] = prefix[i] + value','Each entry extends the one before it. The extra 0 at the front saves you a special case for ranges that start at index 0.'],
    ['prefix[i] = prefix[i - 1] + value','At `i = 0` this reads `prefix[-1]`, which in Python is the last element.'],
    ['prefix[i + 1] = value','That copies the values without adding them up.']]},
  { h:'Now count subarrays', t:'Count the subarrays that sum to **3**. If the prefix sum is now `p`, a subarray ending here sums to 3 for every earlier prefix equal to `p − 3`.', play:'prefix' },
  { h:'Why did the list of seen sums start with a 0?', opts:[
    ['So that subarrays starting at index 0 are counted','Their sum is `p − 0`. Forgetting this is the most common bug in this pattern.'],
    ['To avoid an error on an empty map','A missing key simply counts as zero matches.'],
    ['Because the array might contain a 0','The first 0 stands for "nothing added yet", whatever the values are.']]},
  { h:'Find the **longest** subarray with equal numbers of 0s and 1s. Count each 0 as −1, so you want sum 0. What should the map store for each prefix sum?', opts:[
    ['The first index where it appeared','The same prefix sum at two places means the part between them sums to 0. The earliest index gives the longest one.'],
    ['How many times it appeared','That is for counting subarrays, not for finding the longest.'],
    ['The latest index where it appeared','That gives the shortest one ending here.']]},
  { h:'Where do plain prefix sums stop working well?', opts:[
    ['When values change between queries','One update forces O(n) of prefixes to change. A **Fenwick tree** or segment tree does both updates and queries in O(log n).'],
    ['When there are negative values','Negatives are fine. That is where prefix sums beat a sliding window.'],
    ['When there are very many queries','That is when they help most.']]},
],
stack:[
  { h:'Last in, first out', t:'A **stack** adds and removes at one end only. `push`, `pop` and `peek` are all O(1). It fits whenever the most recent thing has to be dealt with first: undo, nested brackets, and the **call stack** that runs your functions.' },
  { h:'Is this string balanced?', t:'Read `([]{)` from left to right. Every closing bracket must match the most recent one still open.', play:'stack' },
  { h:'A recursive search crashes in Python on a chain of 100,000 nodes. Why?', opts:[
    ['Each call adds a frame, and Python limits the depth to about 1,000 by default','That is a stack overflow. Rewrite it with your own stack in a loop, which lives on the heap and can grow.'],
    ['Recursion always takes exponential time','It depends on the function. A search that visits each node once is linear.'],
    ['The nodes do not fit in memory','100,000 nodes is small.']]},
  { h:'A **monotonic stack** keeps its values in order. This one must increase from bottom to top. It holds `[2, 5]` and 3 arrives. What happens?', opts:[
    ['5 is popped, then 3 is pushed','5 can no longer be the nearest smaller value for anything later, because 3 is both smaller and closer.'],
    ['2 and 5 are popped, then 3 is pushed','2 is smaller than 3, so it stays in order beneath it.'],
    ['3 is pushed on top of 5','Then the stack would be 2, 5, 3, which is not increasing.']]},
  { h:'What goes in the gap?', t:'For each value, find the nearest smaller value to its left.', code:`def previous_smaller(nums):
    result, stack = [], []
    for x in nums:
        while stack and ____:
            stack.pop()
        result.append(stack[-1] if stack else None)
        stack.append(x)
    return result`, opts:[
    ['stack[-1] >= x','Remove everything that is not smaller. Whatever is left on top is the nearest smaller value.'],
    ['stack[-1] < x','That throws away the very values you are looking for.'],
    ['len(stack) > 1','The size of the stack says nothing about the order of its values.']]},
  { h:'What is the time complexity of `previous_smaller`?', opts:[
    ['O(n)','Each value is pushed once and popped at most once, so there are at most 2n stack operations in total.'],
    ['O(n²)','The inner loop can be long once, but then the stack is short again.'],
    ['O(n log n)','Nothing is sorted. The stack keeps its own order.']]},
  { h:'Which of these calls for a stack?', opts:[
    ['Evaluating an expression with nested parentheses','The innermost part, opened last, has to be finished first.'],
    ['Running print jobs in the order they arrive','First in, first out is a queue.'],
    ['Always running the job with the highest priority','That is a heap.']]},
],
halve:[
  { h:'Throw away half each time', t:'**Binary search** works on anything sorted. Look at the middle, decide which half cannot hold the answer, and drop it. A million elements take about 20 looks, because 2²⁰ is about a million.' },
  { h:'About how many looks does a billion sorted elements take?', opts:[
    ['30','A billion is about 2³⁰. A thousand times more data costs only 10 more looks.'],
    ['20,000','That grows in proportion to the data. Logarithms grow far more slowly.'],
    ['1,000','That is well over what halving needs.']]},
  { h:'Find the first 5', t:'Return the first index whose value is **at least 5**. The answer is always inside `[low, high]`, and the loop ends when they meet.', play:'halve' },
  { h:'Why set `high = mid`, and not `high = mid - 1`?', opts:[
    ['`mid` might be the answer','You only know that `nums[mid]` is large enough, not that it is the first one. `low = mid + 1` is safe, because there `mid` has been ruled out.'],
    ['It avoids integer overflow','Overflow comes from computing `low + high`, not from this line.'],
    ['It makes the loop finish sooner','`mid - 1` would shrink it slightly faster, but could skip the answer.']]},
  { h:'What goes in the gap?', code:`def lower_bound(nums, target):
    low, high = 0, len(nums)
    while low < high:
        mid = (low + high) // 2
        if ____:
            low = mid + 1
        else:
            high = mid
    return low`, opts:[
    ['nums[mid] < target','Too small, so `mid` and everything before it are out. Python ships this as `bisect.bisect_left`.'],
    ['nums[mid] <= target','That skips past equal values and finds the first one greater than the target, which is `bisect_right`.'],
    ['nums[mid] == target','That moves right on a match and left on everything else.']]},
  { h:'`git bisect` finds the commit that broke a build by binary search. What has to be true?', opts:[
    ['Once a commit is broken, all later ones are too','The answers read good, good, bad, bad. Any yes or no question with that **monotonic** shape can be binary searched.'],
    ['The commits must be sorted by author','Only the order in time matters.'],
    ['Exactly half the commits must be broken','The change can be anywhere.']]},
  { h:'You need the fewest servers, from 1 to 1,000, that keep p99 latency under 200 ms. More servers never make it worse. How many load tests do you need?', opts:[
    ['About 10','This is **binary search on the answer**: you search the range of possible answers, and a test tells you which half to keep.'],
    ['About 1,000','That tries every count in turn.'],
    ['About 500','That is the average for a linear scan.']]},
],
ripple:[
  { h:'Graphs in one minute', t:'A **graph** is nodes joined by edges: services that call each other, pages that link, cells in a grid. V is the number of nodes and E the number of edges. An **adjacency list** stores the neighbours of each node.' },
  { h:'A network has 1 million users with about 100 friends each. Why not store it as a V × V matrix?', opts:[
    ['It needs 10¹² cells, and almost all are empty','An adjacency list takes O(V + E), about 100 million entries here. A matrix suits small or dense graphs.'],
    ['A matrix cannot store friendships','It can, with a 1 for each pair. It is just very wasteful here.'],
    ['Checking whether two users are friends would be slow','That is the one thing a matrix does best, in O(1).']]},
  { h:'Run a breadth-first search from A', t:'A has been visited, and its neighbours are in the queue. Choose the node to dequeue next.', play:'ripple' },
  { h:'Why is the first visit to a node a shortest path?', opts:[
    ['Nodes leave the queue in order of distance','Everything at distance d is dequeued before anything at d + 1, so no shorter route can turn up later.'],
    ['The queue sorts nodes by distance','It never sorts. The order comes from adding nodes one layer at a time.'],
    ['BFS tries every path and keeps the best','It visits each node once. Trying every path could take exponential time.']]},
  { h:'What goes in the gap?', code:`from collections import deque

def hops(graph, start):
    dist = {start: 0}
    queue = deque([start])
    while queue:
        node = queue.popleft()
        for nxt in graph[node]:
            if ____:
                dist[nxt] = dist[node] + 1
                queue.append(nxt)
    return dist`, opts:[
    ['nxt not in dist','`dist` doubles as the visited set. Without this check, a cycle would keep the loop running forever.'],
    ['nxt not in queue','A node that has already left the queue would be added again. Searching a queue is also O(n).'],
    ['nxt != start','That stops you returning to the start, but not going round other cycles.']]},
  { h:'Why is BFS O(V + E)?', opts:[
    ['Each node is dequeued once, and each edge is looked at once or twice','Once in a directed graph, and once from each end in an undirected one.'],
    ['Each node checks every other node','That is O(V²), which is what a matrix would cost.'],
    ['It stops as soon as it finds the target','That can help, but the worst case still visits everything.']]},
  { h:'Which task suits **depth-first** search better?', opts:[
    ['Finding a cycle in a build’s dependency graph','DFS knows which nodes are on the current path, and an edge back to one of them is a cycle.'],
    ['Finding the fewest hops between two servers','Fewest hops in an unweighted graph is BFS.'],
    ['Finding the nearest free parking spot in a grid','Nearest means BFS, because it expands outwards by distance.']]},
  { h:'The edges now have different latencies in milliseconds. What replaces the queue?', opts:[
    ['A min-heap ordered by total latency so far','That is **Dijkstra’s algorithm**, O(E log V) with a binary heap. It needs weights that are not negative.'],
    ['A stack','That gives DFS, which does not find shortest paths.'],
    ['Nothing, BFS still works','BFS counts hops. Two fast hops can beat one slow one.']]},
],
heap:[
  { h:'The next most important thing', t:'A **priority queue** always hands you the smallest (or largest) item. A **binary heap** is the usual way to build one. It is a tree stored in a plain array: the children of index `i` are at `2i + 1` and `2i + 2`. In a min-heap no child is smaller than its parent.' },
  { h:'In the min-heap `[2, 5, 3, 9, 6]`, what are the children of 5?', opts:[
    ['9 and 6','5 is at index 1, so its children are at 3 and 4. Notice that the array is not sorted. Only parent and child are ordered.'],
    ['3 and 9','Those are simply the next two items in the array.'],
    ['Only 6','Index 1 has two children, at 3 and 4.']]},
  { h:'Push 1, then 4, then 3', t:'A new value goes at the end, then **sifts up** while it is smaller than its parent. The new value is green and its parent is red.', play:'heap' },
  { h:'You already have n items in a list. What is the cheapest way to turn it into a heap?', opts:[
    ['`heapify`, in O(n)','It sifts down from the middle. Most nodes are near the bottom and move very little, so the total is linear.'],
    ['Push them one at a time, in O(n)','That can take O(n log n), because each push may climb the whole tree.'],
    ['Sort the list, in O(n)','A sorted list is a valid heap, but comparison sorting takes O(n log n).']]},
  { h:'What goes in the gap?', t:'Merge k sorted log files into one sorted stream. The heap holds the next unread entry of each file.', code:`import heapq

def merge(lists):
    heap = [(items[0], i, 0) for i, items in enumerate(lists) if items]
    heapq.heapify(heap)
    merged = []
    while heap:
        value, i, j = heapq.heappop(heap)
        merged.append(value)
        if j + 1 < len(lists[i]):
            ____
    return merged`, opts:[
    ['heapq.heappush(heap, (lists[i][j + 1], i, j + 1))','Replace what you took with the next entry from the same file. The heap never holds more than k items, so N entries take O(N log k).'],
    ['heapq.heappush(heap, (lists[i][j], i, j))','That pushes the same entry again, so the loop never ends.'],
    ['heap.append((lists[i][j + 1], i, j + 1))','`append` skips the sift, so the heap order breaks.']]},
  { h:'What is a heap bad at?', opts:[
    ['Finding an arbitrary value','Only the root is easy to find. Anything else can mean scanning all n items.'],
    ['Reading the minimum','That is O(1). It is always at index 0.'],
    ['Adding items while you remove others','That is what it is for. Both are O(log n).']]},
  { h:'You need the **median** of a stream at any moment. Which setup works?', opts:[
    ['A max-heap for the lower half and a min-heap for the upper half','Keep their sizes within one of each other, and the median is at one root or between both. That is LeetCode 295.'],
    ['One min-heap of all the values','The median sits somewhere in the middle, where a heap cannot reach it.'],
    ['One max-heap of the last k values','That looks at recent values only, and gives the largest.']]},
],
queue:[
  { h:'Why put a queue between services?', t:'A **producer** puts a message on the queue and moves on. A **consumer** takes it when it is ready. The work becomes **asynchronous**, so a slow or crashed consumer no longer makes the user wait. RabbitMQ, Amazon SQS and Kafka are common choices.' },
  { h:'Messages arrive at 50 a second, and each takes 200 ms to process. How many workers do you need just to keep up?', opts:[
    ['10','50 × 0.2 = 10 in progress at once. This is **Little’s law**: concurrency = arrival rate × time each one takes. Add headroom on top.'],
    ['50','That would be right if each message took a full second.'],
    ['4','Each worker handles 5 a second, so 4 workers would manage only 20.']]},
  { h:'You be the consumer', t:'Decide what to do at each point. The **done table** records the ids of finished messages.', play:'queue' },
  { h:'What goes in the gap?', t:'A worker loop with an idempotent consumer.', code:`for msg in queue.receive():
    if not done.contains(msg.id):
        result = process(msg.body)
        done.save(msg.id, result)
    ____`, opts:[
    ['queue.ack(msg)','Acknowledge last, for new and repeated messages alike. One gap remains: a crash between `process` and `done.save` still repeats the work, so side effects need a key or a shared transaction.'],
    ['queue.send(msg)','That puts the message back, so it would go round forever.'],
    ['done.delete(msg.id)','Then a repeat would look like new work.']]},
  { h:'A Kafka topic has 12 partitions. Events for one user must be processed in order. What do you use as the message key?', opts:[
    ['The user id','Kafka keeps order only within a partition, and equal keys go to the same partition. Different users still spread over all 12.'],
    ['A random id','One user’s events would scatter over partitions, with no order between them.'],
    ['Nothing, and use one partition','The order would hold, but only one consumer in the group could work at a time.']]},
  { h:'For 10 minutes, messages arrive at 100 a second while workers handle 80. How big is the backlog?', opts:[
    ['12,000','20 a second × 600 seconds. If arrivals then fall to 40 a second, it drains at 40 a second and takes 5 more minutes. A queue absorbs a spike, not a permanent shortage.'],
    ['1,200','That is one minute’s worth.'],
    ['60,000','That is every arrival, as if nothing were processed.']]},
  { h:'Which of these should **not** go through a queue?', opts:[
    ['Checking a password at login','The user cannot continue without the answer, so call the service directly.'],
    ['Sending a welcome email','Nobody waits on the page for it, and a retry is easy.'],
    ['Making thumbnails for uploaded videos','Slow work that can finish later is the classic case for a queue.']]},
],
bucket:[
  { h:'Why limit requests?', t:'A **rate limiter** protects a service from abuse, bugs and noisy neighbours, and it keeps costs predictable. When a client goes over, the API replies `429 Too Many Requests`, ideally with a `Retry-After` header.' },
  { h:'A **fixed window** counter allows 100 requests a minute and resets on the minute. How many can one client send within two seconds?', opts:[
    ['200','100 just before the reset and 100 just after. This boundary burst is the known weakness of fixed windows.'],
    ['100','That is the intent, but the counter forgets everything at the reset.'],
    ['Unlimited','Each window still stops at 100.']]},
  { h:'You be the token bucket', t:'Each request costs one token. Refill for the time that has passed, never above capacity, and then decide.', play:'bucket' },
  { h:'What goes in the gap?', t:'Real limiters do not run a timer for each bucket. They refill when a request arrives.', code:`def allow(bucket, now):
    elapsed = now - bucket.last
    bucket.tokens = ____
    bucket.last = now
    if bucket.tokens < 1:
        return False
    bucket.tokens -= 1
    return True`, opts:[
    ['min(CAPACITY, bucket.tokens + elapsed * RATE)','The cap limits how large a burst can be. Without it, a client that slept for a day could send a day’s worth at once.'],
    ['bucket.tokens + elapsed * RATE','That lets tokens pile up without limit while a client is idle.'],
    ['CAPACITY','That refills the bucket on every request, so nothing is ever refused.']]},
  { h:'A **sliding window log** stores the time of every request. What is its main cost?', opts:[
    ['Memory that grows with the limit','A limit of 10,000 an hour means up to 10,000 timestamps per client. It is exact, though. A sliding window **counter** estimates the same thing from two numbers.'],
    ['It allows the boundary burst','It does not, because the window moves with each request.'],
    ['It cannot run on more than one server','It can, if the log lives in a shared store.']]},
  { h:'Ten API servers share one limit in Redis. Each one runs `GET`, checks the value, then runs `SET`. What goes wrong?', opts:[
    ['Two servers read the same value, and both allow the request','That is a **race condition**. Do the check and the update in one atomic step, such as a Lua script.'],
    ['Redis rejects the second `SET`','A plain `SET` always succeeds, and silently overwrites the first.'],
    ['Nothing, because Redis runs one command at a time','Each command is atomic, but another server’s commands can run between your two.']]},
  { h:'You limit by IP address. Who might you block by mistake?', opts:[
    ['Everyone in an office or on a mobile network that shares one address','Many users can sit behind one address. Limit by API key or user id when you have one, and keep IP limits for anonymous traffic.'],
    ['Users who change their password','That has no effect on their IP address.'],
    ['Clients that use HTTPS','Encryption does not hide the address a request comes from.']]},
  { h:'1,000 clients are refused at the same moment. How should they retry?', opts:[
    ['After a growing delay with some randomness','**Exponential backoff with jitter**. Without the randomness they would all come back together and be refused again.'],
    ['Every second until it works','That keeps the overload going.'],
    ['Exactly 10 seconds later','All 1,000 would arrive together, 10 seconds later.']]},
],
once:[
  { h:'Doing it twice should be the same as once', t:'An operation is **idempotent** if repeating it has the same effect as doing it once. This matters because networks lose replies. After a timeout, the client cannot know whether the server did the work.' },
  { h:'Which of these is idempotent?', opts:[
    ['`UPDATE users SET plan = \'pro\' WHERE id = 7`','However often it runs, the plan ends up as pro.'],
    ['`UPDATE accounts SET balance = balance - 10 WHERE id = 7`','Every repeat takes another 10.'],
    ['`INSERT INTO orders (item) VALUES (\'mug\')`','Every repeat adds another order.']]},
  { h:'Which HTTP method is **not** defined as idempotent?', opts:[
    ['`POST`','That is why APIs that create payments or orders accept an idempotency key.'],
    ['`PUT`','It replaces a resource with the same content each time, so it is idempotent.'],
    ['`DELETE`','After the first call the resource is gone. A repeat may return a different status, but the effect on the server is the same.']]},
  { h:'You be the payment server', t:'Each request carries an idempotency key and an amount. The store keeps each key with its amount, status and result.', play:'once' },
  { h:'What goes in the gap?', t:'Two servers may receive the same key at the same instant. `key` has a unique constraint. This is PostgreSQL.', code:`INSERT INTO payments (key, amount, status)
VALUES ('a1', 20, 'started')
____;
-- 1 row inserted: you own this payment, so charge it
-- 0 rows inserted: someone else got there first`, opts:[
    ['ON CONFLICT (key) DO NOTHING','The database picks one winner, and the row count tells each server which one it is.'],
    ['ON CONFLICT (key) DO UPDATE SET status = \'started\'','Then both servers affect one row, and both think they won.'],
    ['RETURNING key','Without a conflict rule, the second insert fails with an error instead. You could catch that, but this clause does not handle it.']]},
  { h:'A service saves an order, then publishes an "order placed" event. It crashes between the two. How do you make sure the event is not lost?', opts:[
    ['Save the event in the same database transaction, and publish it from there','This is the **transactional outbox**. A separate process publishes the saved events and may send repeats, so consumers must be idempotent.'],
    ['Publish the event first, then save the order','A crash would then announce an order that does not exist.'],
    ['Try to publish three times','Retries do not help when the process itself has died.']]},
  { h:'How long should you keep idempotency keys?', opts:[
    ['Longer than any client could still be retrying','A day is a common choice. If a key expires while a client still retries, the repeat looks new and runs again.'],
    ['A few seconds','A phone that regains its signal after an hour may still retry.'],
    ['Until the first request finishes','The keys exist for the retries that come after that.']]},
],
shard:[
  { h:'When one database is not enough', t:'**Vertical scaling** means a bigger machine. **Replication** keeps full copies on several machines. **Sharding** splits the rows, so each machine holds only a part. It is powerful, but it makes many queries harder, so it usually comes last.' },
  { h:'A query is slow on a table of 50 million rows. What do you try first?', opts:[
    ['Read the query plan, and add an index if it scans the table','An index turns a full scan into a few page reads. It is far cheaper than any change to the architecture.'],
    ['Shard the table','That is months of work, and each shard would still scan without an index.'],
    ['Add a read replica','The same slow query would run on another machine.']]},
  { h:'Writes have outgrown the largest machine you can buy. Why do read replicas not help?', opts:[
    ['Every replica has to apply every write','Replicas multiply read capacity. Only splitting the data divides the writes.'],
    ['Replicas lag behind','They often do, but that affects how fresh reads are, not write capacity.'],
    ['Replicas cannot use indexes','They can.']]},
  { h:'You be the router', t:'Send each user to the right shard. Then a fifth shard is added.', play:'shard' },
  { h:'With `hash % N`, roughly what share of keys move when you go from 4 to 5 shards?', opts:[
    ['80%','A key stays only if both remainders match, which happens for 1 key in 5. **Consistent hashing** would move about 20%.'],
    ['20%','That is what consistent hashing achieves.'],
    ['50%','It is worse than that, and it gets worse with more shards.']]},
  { h:'What goes in the gap?', t:'In consistent hashing, shards and keys sit on a ring. A key belongs to the next shard clockwise. `points` is the sorted list of shard positions.', code:`import bisect

def owner(points, shards, key_hash):
    i = bisect.bisect_right(points, key_hash)
    return shards[____]`, opts:[
    ['i % len(points)','Past the last point you wrap round to the first. Real systems give each shard many points, called **virtual nodes**, to even out the load.'],
    ['i','A key past the last point would run off the end of the list.'],
    ['key_hash % len(points)','That is the modulo scheme again, and it moves most keys when the count changes.']]},
  { h:'A chat app mostly loads the latest messages of one conversation. What is the best shard key?', opts:[
    ['`conversation_id`','The main query then goes to one shard. Choose the key from your most common query, and check that no single value gets too big.'],
    ['`created_at`','All new messages would go to the newest shard.'],
    ['`message_id`','One conversation would be spread over every shard.']]},
  { h:'A transfer updates two accounts on different shards. What have you lost?', opts:[
    ['A simple local transaction','You now need **two-phase commit**, which blocks if the coordinator fails, or a **saga**, which undoes earlier steps when a later one fails.'],
    ['The ability to index accounts','Each shard has its own indexes.'],
    ['Replication','Each shard can still have replicas.']]},
],
fanout:[
  { h:'One event, many readers', t:'**Fan-out** is what happens when one event has to reach many places. For a social feed there are two basic choices. **Push** (fan-out on write) copies the post into every follower’s feed. **Pull** (fan-out on read) gathers posts when someone opens their feed.' },
  { h:'10,000 posts a day, and 500 followers per author on average. How many feed writes a day does pushing cost?', opts:[
    ['5 million','10⁴ × 5 × 10². Spread over 10⁵ seconds, that is only about 50 writes a second.'],
    ['500,000','That is 50 followers each.'],
    ['50 million','That is 5,000 followers each.']]},
  { h:'Push or pull?', t:'Choose for each case.', play:'fanout' },
  { h:'What goes in the gap?', t:'The read path of a hybrid feed. `pushed` holds ready-made entries, and `pulled` holds recent posts from huge accounts. Every list is sorted, newest first.', code:`def read_feed(user_id):
    pushed = feeds.newest(user_id, 100)
    pulled = [posts.newest(a, 100) for a in huge_follows(user_id)]
    return ____`, opts:[
    ['merge_newest(pushed, *pulled)[:20]','Merging k sorted lists is the heap problem from the algorithms path. The two halves of an interview often meet like this.'],
    ['pushed[:20]','Posts from huge accounts would never appear.'],
    ['(pushed + pulled)[:20]','That does not merge by time, and `pulled` is a list of lists.']]},
  { h:'You keep the newest 500 post ids for each of 50 million users. An id takes 8 bytes. How much memory is that?', opts:[
    ['200 GB','5 × 10⁷ × 500 × 8 = 2 × 10¹¹ bytes, before any overhead. That fits on a handful of cache servers, and it is why feeds store ids and not whole posts.'],
    ['20 GB','That is 50 ids each.'],
    ['2 TB','That is 5,000 ids each.']]},
  { h:'Someone posts, refreshes, and does not see their own post, because the push is still running. What is the usual fix?', opts:[
    ['Merge the author’s own recent posts in when they read','That gives them **read-your-own-writes** consistency. Everyone else can wait a moment, which is **eventual consistency**.'],
    ['Make posting wait until every follower has been updated','One slow follower feed would then hold up the author.'],
    ['Ask them to refresh again','It would work, but it looks like the post was lost.']]},
  { h:'The push job for one post crashes halfway and is retried. What keeps feeds free of duplicates?', opts:[
    ['Adding a post id to a feed that already has it does nothing','A sorted set keyed by post id does this. It is idempotency again: retries are safe when a repeat has no effect.'],
    ['Never retrying the job','Then half the followers would miss the post.'],
    ['Deleting every feed before the retry','That loses everything else in them.']]},
],
};

export const FOUNDATIONS: Record<string, { concept: string; practice: ProblemLink[] }> = {
  bigo:{concept:'Big O', practice:[[217,'Contains Duplicate'],[509,'Fibonacci Number']]},
  array:{concept:'Arrays', practice:[[167,'Two Sum II - Input Array Is Sorted'],[26,'Remove Duplicates from Sorted Array']]},
  hashmap:{concept:'Hash maps', practice:[[1,'Two Sum'],[49,'Group Anagrams']]},
};
