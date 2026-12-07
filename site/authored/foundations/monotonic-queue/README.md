# Monotonic queue

A monotonic queue is a deque (a double-ended queue, a list you push and pop at both ends) of indexes whose values only decrease from front to back. The front always holds the largest value inside the current window, so a sliding window maximum over n items costs O(n). Interviewers expect it when a window of fixed size moves one step at a time.

## The idea

Rescanning each window costs O(nk). The window moves by one position, so almost every candidate from the previous step is still useful. The deque keeps only the indexes that could still win the maximum: they appear in window order, and their values decrease from front to back.

When a new value arrives at the back, every value at the back that is smaller or equal can be thrown away. It has no future, because the new value is at least as large and leaves the window at least as late, so the old value can never be the maximum of a window that still contains both. When the front index falls out of the window, remove it from the front.

For [5, 1, 6], the deque after reading 6 holds only its index: 6 is larger than both and stays in the window longer.

```mermaid Each index is pushed once: smaller backs are popped before the push, and the front is dropped after it expires
flowchart TD
  A[Read value x at index i] --> B{Back value at most x?}
  B -->|yes, pop it| B
  B -->|no| C[Push index i]
  C --> D{Front index too old?}
  D -->|yes| E[Pop the front]
  D -->|no| F[Front is the maximum]
  E --> F
  class F good
```

## Step by step

Trace on 4 2 5 1 6 3 3 2 with k = 3. Values in the deque are written after the back pops. A front index expires when it is equal to i - k, one position before the window.

| i | Value | Deque (index: value) | Front popped | Window | Output |
| --- | --- | --- | --- | --- | --- |
| 0 | 4 | 0: 4 | no | not full | |
| 1 | 2 | 0: 4, 1: 2 | no | not full | |
| 2 | 5 | 2: 5 | no | 4 2 5 | 5 |
| 3 | 1 | 2: 5, 3: 1 | no | 2 5 1 | 5 |
| 4 | 6 | 4: 6 | no | 5 1 6 | 6 |
| 5 | 3 | 4: 6, 5: 3 | no | 1 6 3 | 6 |
| 6 | 3 | 4: 6, 6: 3 | no | 6 3 3 | 6 |
| 7 | 2 | 6: 3, 7: 2 | yes, index 4 | 3 3 2 | 3 |

At i = 4 the new value 6 pops both 5 and 1, so the deque falls back to a single index. At i = 7 the deque holds indexes 4, 6 and 7, which is exactly k entries, yet index 4 is already out of the window and has to go.

## Cost

Each index is pushed once and popped at most once, either from the back when a larger value arrives or from the front when it expires. Those inner loops therefore do O(n) work in total across the whole pass, not per element, so the time is O(n) and the output has n - k + 1 entries. The live part holds at most k indexes, so the working space is O(k). The code skips expired front entries instead of shifting them, so the array can keep up to n stale entries, which is still O(n) memory.

| Method | Time | Works when |
| --- | --- | --- |
| Monotonic deque | O(n) | fixed window, moving one step, min or max |
| Heap of the window | O(n log k) | the window size changes, or you need any order statistic |
| Rescan each window | O(nk) | k is tiny and clarity matters more |

A monotonic stack solves a related problem, next greater element, in one pass without expiry: its candidates never leave from the front, so it needs no rule for old indexes. The queue adds the front eviction.

## Recognising it

- A fixed window of size k slides one position at a time and each window needs its minimum or maximum.
- A statement asks for the longest subarray where maximum minus minimum stays within a limit, which needs two deques.
- Candidates enter at the back and leave at the front, and old ones never come back.
- The brute force is O(nk) and the interviewer wants O(n).

LeetCode 239 Sliding Window Maximum is the canonical version. LeetCode 1438 Longest Continuous Subarray With Absolute Diff Less Than or Equal to Limit uses one decreasing and one increasing deque. LeetCode 1696 Jump Game VI keeps the best score of the last k positions in a deque.

## Common mistake

Checking whether the front expired by comparing the deque length with k. Back pops remove old entries, so the deque can be shorter than k while its front is already outside the window. In the trace at i = 7 the deque holds three indexes, which equals k, so no length check fires, and the code would report 6 instead of 3. The fix is to compare the front index itself with i - k, the last index before the window. Expiry depends on the index, never on how many entries happen to be stored.
