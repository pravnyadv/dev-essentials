# Interval Dynamic Programming

Interval DP answers a question about a stretch of the input by combining answers about the smaller stretches inside it, with a table indexed `dp[i][j]`. Burst Balloons is the standard interview case, and the same table solves stone merging, stick cutting, polygon triangulation and matrix chain multiplication.

## The idea

Start with the obvious approach to Burst Balloons and watch it fail. You pick a balloon to burst first. Bursting it brings its two neighbours together, so every later burst depends on that first choice and the input changes under you. There is no clean split.

Turn the order around. Pick the balloon that bursts last inside a stretch `i` to `j`. At that moment its only neighbours are the two ends of the stretch, because everything between them is already gone. Those ends are fixed, so this balloon earns `a[i] * a[k] * a[j]` coins. The balloons left of `k` were burst before it with `i` and `k` standing, and the balloons right of `k` with `k` and `j` standing. The two halves never touch, so they solve independently and you add the results.

That is the last-element trick, and it turns a problem with a changing input into an interval recurrence. Put a virtual balloon of value 1 at each end so the real end balloons have neighbours too, and the answer is the cell spanning the two virtual balloons.

```mermaid Choosing the last balloon splits the stretch into two smaller stretches that no longer interact
flowchart LR
  S["stretch i to j"] --> K["balloon k bursts last"]
  K --> L["left part, i to k"]
  K --> R["right part, k to j"]
  class K focus
```

## Step by step

Fill by increasing length, never by a plain row scan, because each cell reads two shorter cells. For balloons 3, 1, 5 the padded array is 1, 3, 1, 5, 1 at indexes 0 to 4. A stretch of length 2 has one candidate for the last balloon, and longer stretches have more.

| Stretch | Ends standing | Last k | Left | Right | Coins | Best |
|---|---|---|---|---|---|---|
| 0 to 2 | 1 and 1 | 3 at index 1 | 0 | 0 | 1 × 3 × 1 = 3 | 3 |
| 1 to 3 | 3 and 5 | 1 at index 2 | 0 | 0 | 3 × 1 × 5 = 15 | 15 |
| 2 to 4 | 5 and 1 | 5 at index 3 | 0 | 0 | 1 × 5 × 1 = 5 | 5 |
| 0 to 3 | 1 and 5 | 3 at index 1 | 0 | 15 | 1 × 3 × 5 = 15, total 30 | 30 |
| 0 to 3 | 1 and 5 | 1 at index 2 | 3 | 0 | 1 × 1 × 5 = 5, total 8 | 30 |
| 1 to 4 | 3 and 1 | 1 at index 2 | 0 | 5 | 3 × 1 × 1 = 3, total 8 | 30 |
| 1 to 4 | 3 and 1 | 5 at index 3 | 15 | 0 | 3 × 5 × 1 = 15, total 30 | 30 |
| 0 to 4 | 1 and 1 | 3 at index 1 | 0 | 30 | 1 × 3 × 1 = 3, total 33 | 35 |
| 0 to 4 | 1 and 1 | 1 at index 2 | 3 | 5 | 1 × 1 × 1 = 1, total 9 | 35 |
| 0 to 4 | 1 and 1 | 5 at index 3 | 30 | 0 | 1 × 5 × 1 = 5, total 35 | 35 |

The answer is 35. The burst order behind it: the 1 first, with 3 and 5 as neighbours, for 15 coins. Then the 3, with 1 and 5 as neighbours, for another 15. Then the 5 alone between the two virtual 1s, for 5. That is 35, and no other order does better.

## Cost

There are n² stretches and up to n choices for the last element in each, so time is O(n³). Space is O(n²) for the table. With n = 100 that is 10,000 cells and about 170 thousand split checks, which is instant. At n = 500 the cells hold up fine and the checks reach about 21 million, which still runs in a second or so in JavaScript; the cube only hurts at a few thousand.

## Recognising it

Signals in the problem statement:

- An action removes, merges or cuts an element, and that changes what its neighbours are.
- The question is about a contiguous stretch: a substring, a subarray, a segment of a polygon.
- The answer over a stretch is built from the answer on two shorter stretches inside it.
- A brute force would try every order of removals, and the order is what you cannot decide greedily.
- The input is small to medium, around 100 to 500, which fits a cubic table.

Problems with this shape: LeetCode 312 (burst-balloons), LeetCode 1000 (minimum-cost-to-merge-stones), LeetCode 1547 (minimum-cost-to-cut-a-stick). Palindrome partitioning and matrix chain multiplication are the same recurrence with different combine rules.

## Common mistake

Filling the table with two nested loops over `i` then `j`. A cell reads `dp[k][j]` where `k` is greater than `i`, and that cell is a shorter stretch but sits in a row the outer loop has not reached yet, so it still holds the starting value and the result comes out wrong.

```js
for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) { /* reads cells that are still empty */ }
for (let len = 2; len < n; len++) for (let i = 0; i + len < n; i++) { /* right order */ }
```

The fix is the second loop: outer loop over the length of the stretch, inner loop over where it starts. Then every cell a computation reads is already final.
