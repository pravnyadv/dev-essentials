# Bitmask Dynamic Programming

A bitmask stores a set of items in one integer, so "which items have I used so far" becomes a state you can index a table by. DP over subsets works when the set is small, up to about 20 items, and it is the standard way to answer travelling salesman and "use every item once" questions.

## The idea

Number the items 0 to n-1. Bit i of a mask is 1 when item i is in the set. With three items, mask `101` is items 0 and 2, and mask `111` is all three.

Bit arithmetic replaces set operations. `mask & (1 << i)` is nonzero when item i is already in the set. `mask | (1 << i)` adds it. `mask ^ (1 << i)` removes it. Each test is one machine instruction, which is why a mask makes a fast cache key.

Travelling salesman is the canonical use. The state `dp[mask][last]` is the cheapest route that starts at city 0, visits exactly the cities in `mask`, and stops at `last`. To extend it, pick a city not yet in `mask`, add the distance from `last` to it, and write the result into the mask with that city added. Filling masks in increasing order works because every extension moves to a larger number. The final answer is the cheapest finished route plus the trip home, because the route is not over until you are back at city 0.

```mermaid Each extra item doubles the table, so the cost is fine for ten items and hopeless for twenty five
xychart-beta
  x-axis "items, n" ["10", "15", "20", "25"]
  y-axis "cells stored, n times 2 to the n" 0 --> 900000000
  line "cells" [10240, 491520, 20971520, 838860800]
```

## Step by step

An invented three-city matrix, read row to column. The diagonal is 0.

| From / To | 0 | 1 | 2 |
|---|---|---|---|
| 0 | 0 | 2 | 5 |
| 1 | 4 | 0 | 3 |
| 2 | 1 | 6 | 0 |

The table fills smallest mask first. One row per state reached.

| Mask | Cities | Last | Cost | Route |
|---|---|---|---|---|
| 001 | 0 | 0 | 0 | 0 |
| 011 | 0, 1 | 1 | 2 | 0-1 |
| 101 | 0, 2 | 2 | 5 | 0-2 |
| 111 | 0, 1, 2 | 1 | 11 | 0-2-1 |
| 111 | 0, 1, 2 | 2 | 5 | 0-1-2 |

The last mask has two entries because the route can stop at either city. The entry for `last` 1 comes from route 0-2-1, which costs 5 to reach city 2 and 6 to move to city 1. The entry for `last` 2 comes from 0-1-2, which costs 2 then 3. Close the tour: 0-1-2 then home costs 5 + 1 = 6, and 0-2-1 then home costs 11 + 4 = 15. The answer is 6.

## Cost

There are 2ⁿ masks and n possible last cities, so the table holds n × 2ⁿ numbers. Each entry tries n next cities, which gives O(n² × 2ⁿ) time and O(n × 2ⁿ) space. At n = 15 that is 491,520 cells. At n = 20 it is about 21 million cells and roughly 420 million transitions, which is past most interview time limits and past what an array of arrays comfortably holds. At 25 items the table alone would hold 838 million cells. JavaScript bit operations are 32 bits wide: `1 << 31` is negative and `1 << 32` wraps back to 1, which keeps n under 31 anyway.

## Recognising it

Signals in the problem statement:

- The constraints say n is at most about 20, which is the giveaway for subset DP.
- Every item must be used exactly once, in some order: visit, assign, pair, or group.
- The state has to remember which items are gone, not just how many.
- You are minimising or maximising a total over orderings of a small set.
- The problem asks whether a set can be split into groups with a property, which is a subset check.

Problems with this shape: LeetCode 698 (partition-to-k-equal-sum-subsets), LeetCode 847 (shortest-path-visiting-all-nodes), LeetCode 1125 (smallest-sufficient-team).

## Common mistake

Reporting the cost of the best route without the trip home. The state says you are standing at `last` with every city visited, not that you finished, so the minimum over `last` of `dp[full][last]` is 5 in the trace above while the real tour costs 6.

```js
let best = Infinity;
for (let last = 1; last < n; last++) best = Math.min(best, dp[full][last] + dist[last][0]);
```

The fix is the added return leg. Skip it and the answer is too small, because the tour is missing its last leg.
