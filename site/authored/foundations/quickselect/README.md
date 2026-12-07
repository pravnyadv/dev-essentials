# Quickselect

Quickselect finds the k-th smallest or largest item without sorting the rest of the array. It partitions once, keeps only the side that can still hold the answer, and stops when a pivot lands on the target index. Interviewers reach for it when a problem asks for one order statistic.

## The idea

A partition takes one pivot value and rearranges a range so that every smaller item sits to its left and every larger item sits to its right. The pivot then occupies the index it would have in the fully sorted array. For 6 3 8 1 9 4, pivot 4 ends at index 2, the same position it has after a full sort.

If index 2 is the index you want, the pivot is the answer. If the target is to its right, every item at index 2 or below is smaller than the answer and can never be the k-th item, so the algorithm ignores that side and partitions only the range to the right. That is the whole difference from quicksort: quicksort partitions both sides, quickselect partitions one.

Take the second largest of six items. The largest is rank 6 and the second largest is rank 5, so it sits at index 4 when indexes count from zero.

```mermaid Quickselect follows one side per partition; quicksort would descend into both
flowchart TD
  A[Range 0 to 5, target index 4] --> B[Partition around pivot 4]
  B --> C[Pivot lands at index 2]
  C -->|target 4 is to the right| D[Range 3 to 5, target index 4]
  C -.->|left side dropped| X[Two items on the left never partitioned again]
  D --> E[Partition around pivot 8]
  E --> F[Pivot lands at index 4]
  class F good
  class X bad
```

## Step by step

Trace on 6 3 8 1 9 4 with k = 2. The pivot is the last item of the range.

| Step | Action | Array |
| --- | --- | --- |
| Start | range 0 to 5, pivot 4, target index 4 | `6 3 8 1 9 4` |
| j = 0 | 6 is larger than the pivot, leave it | `6 3 8 1 9 4` |
| j = 1 | 3 is smaller, swap it with 6 | `3 6 8 1 9 4` |
| j = 2 | 8 is larger, leave it | `3 6 8 1 9 4` |
| j = 3 | 1 is smaller, swap it with 6 | `3 1 8 6 9 4` |
| j = 4 | 9 is larger, leave it | `3 1 8 6 9 4` |
| Finish | swap the pivot into the slot after the smaller items | `3 1 4 6 9 8` |
| Check | pivot sits at index 2, target 4 is to its right | range 3 to 5 |

| Step | Action | Array |
| --- | --- | --- |
| Start | range 3 to 5, pivot 8 | `3 1 4 6 9 8` |
| j = 3 | 6 is smaller, it stays in the left zone | `3 1 4 6 9 8` |
| j = 4 | 9 is larger, leave it | `3 1 4 6 9 8` |
| Finish | swap the pivot with 9 | `3 1 4 6 8 9` |
| Check | pivot sits at index 4, the target | answer 8 |

The sorted array would be 1 3 4 6 8 9, and its index 4 holds 8. Two partitions did the work and the left side was never touched again.

## Cost

One partition scans its whole range and does constant work per item, so the first round costs O(n). On average each round keeps half the range, giving n + n/2 + n/4 and so on, about 2n steps, which is O(n) time. The worst case is a pivot that is always the smallest or largest item in the range. Sorted input with a last-item pivot does exactly that, because the pivot is the maximum and one item drops out per round, so the cost is O(n²). A random pivot makes that case very unlikely, but the guarantee is expected O(n), not a hard bound on every input.

Extra space is O(1) with a loop, or O(log n) for the call stack in a recursive version. Compare two alternatives: a full sort costs O(n log n), and a heap of size k costs O(n log k) time and O(k) space. The heap has a firm bound and works on a stream; quickselect does less work when the array is in memory, and it rearranges items, so the code copies first.

## Recognising it

- The statement asks for the k-th largest or smallest item, the median, or the top k, and does not need the rest ordered.
- n is large and the expected answer has to beat O(n log n).
- The items already sit in an array in memory, so swapping them in place is allowed.
- k is somewhere near the middle, which makes a full sort feel wasteful.

LeetCode 215 Kth Largest Element in an Array is the standard form. LeetCode 973 K Closest Points to Origin applies it with distance as the comparison key. LeetCode 347 Top K Frequent Elements is usually solved with a heap or bucket sort, and it shows the alternative shape.

## Common mistake

The off-by-one between rank and index. For k = 2 in a six-item array the target index is 4, not 2 and not 1: an item of rank k from the top has n - k items below it, so it sits at index n - k. Passing the rank straight through returns 4 in the trace above. The fix is one line, target = n - k for the k-th largest or k - 1 for the k-th smallest, plus a test with k = 1 and k = n.
