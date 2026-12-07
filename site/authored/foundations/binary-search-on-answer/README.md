# Binary search on the answer

Some problems give an array and ask for the smallest speed, capacity or time that meets a limit. The array is not sorted, so there is nothing in it to search. You search the range of possible answers instead, driven by a yes or no test that flips once. Interviewers expect this whenever the statement says "minimum X such that".

## The idea

A monotone test flips at most once as the candidate answer grows: false, false, false, true, true, true. If the test costs O(n), then the smallest passing candidate can be found in about log(range) tests instead of range tests.

Koko eats bananas: piles 3, 6, 7 and 11, and 8 hours. At speed 4 the hours are 1 + 2 + 2 + 3 = 8, so 4 works. At speed 3 they are 1 + 2 + 3 + 4 = 10, so 3 fails. Trying every speed would be slow once piles reach a billion.

Define canDo(x) as "the hours needed at speed x are at most h". The test is monotone because a higher speed never needs more hours.

## Step by step

The bounds are the smallest and largest candidate answers. Here lo = 1 and hi = 11, the largest pile, because eating a pile in one hour is the fastest useful speed.

| Round | lo | hi | mid | Hours at mid | canDo | New bounds |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 1 | 11 | 6 | 1 + 1 + 2 + 2 = 6 | yes | hi = 6 |
| 2 | 1 | 6 | 3 | 1 + 2 + 3 + 4 = 10 | no | lo = 4 |
| 3 | 4 | 6 | 5 | 1 + 2 + 2 + 3 = 8 | yes | hi = 5 |
| 4 | 4 | 5 | 4 | 1 + 2 + 2 + 3 = 8 | yes | hi = 4 |
| done | 4 | 4 | | | | answer 4 |

The template is always the same shape: a lower bound, an upper bound, half the range each step, and the test decides which half survives.

```js
let lo = 1, hi = max(piles);
while (lo < hi) {
  const mid = Math.floor((lo + hi) / 2);
  if (canDo(mid)) hi = mid;   // mid may be the answer, keep it
  else lo = mid + 1;          // mid fails, so it cannot be the answer
}
return lo;
```

When the test passes, mid stays in play as the new upper bound, since it might be the smallest passing value. When it fails, mid and everything below it are impossible, so the lower bound moves one past it. The loop ends when both bounds meet on the smallest value that passes.

```mermaid Hours needed at each speed: the first speed at or under the 8 hour line is the answer
xychart-beta
  x-axis "speed" [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
  y-axis "hours" 0 --> 30
  line "hours needed" [27, 15, 10, 8, 8, 6, 5, 5, 5, 5, 4]
  line "8 hour limit" [8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8]
```

## Cost

One test scans every item, so it costs O(n), and the number of tests is the number of halvings of the answer range, about log2 of the upper bound. With piles up to a billion that is 30 tests, not a billion. The total is O(n log range) time and O(1) extra space. Simulating hour by hour instead costs O(h), which is better only when h is tiny.

The bounds decide the constant. For shipping problems the lower bound must be the heaviest single package, because a ship that cannot hold one package can never work, and the upper bound is the sum of all weights, because one shipment a day always finishes. A loose lower bound such as 1 is still correct, but a tight one removes whole rounds.

## Recognising it

- The statement asks for the smallest or largest value that satisfies a condition, and the value is a number such as speed, capacity or time.
- A check is easy to write in one pass, and it only gets easier as the candidate grows.
- A limit appears in the statement: hours, days, workers, or a budget.
- The answer range is large but the input is small enough that one scan is cheap.

LeetCode 875 Koko Eating Bananas is the plain version. LeetCode 1011 Capacity To Ship Packages Within D Days swaps the test for a greedy ship count. LeetCode 410 Split Array Largest Sum asks for the smallest largest chunk, which is the same template with a different canDo.

## Common mistake

Setting lo = mid after a failed test. In the Koko trace round 2 would set lo = 3 instead of 4, and later the bounds reach lo = 3 and hi = 4, the midpoint 3 fails, and lo = mid leaves the range at 3 to 4 with the same midpoint, so the loop never ends. The fix is lo = mid + 1, since a failing mid can never be the answer and one step past it is safe. The pass branch keeps mid with hi = mid, so no possible answer is skipped. With different bounds the same rule holds: exclude what the test proves wrong.
