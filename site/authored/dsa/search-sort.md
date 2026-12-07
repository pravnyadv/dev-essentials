# algorithms/search/linear-search | after Code
Note the difference from the textbook version above. This code does not stop at the first match: it walks the whole array and returns a list of every index that matches, so `[1, 3]` for the 9s in `[4, 9, 2, 9, 5]`. If nothing matches it returns an empty list `[]`, which is how you tell "not found". A version that stops at the first match returns as soon as it sees it, so its best case is 1 comparison (the target is first) and its worst case is n (the target is last or missing).

# algorithms/search/linear-search | before Code
A trace of the `linearSearch` code on `[4, 9, 2, 9, 5]` looking for 9. This version checks every element, with no early stop, and returns every index that matches, so it always does n comparisons.

| Index | Element | Equals 9? | foundIndices after |
| --- | --- | --- | --- |
| 0 | 4 | No | `[]` |
| 1 | 9 | Yes | `[1]` |
| 2 | 2 | No | `[1]` |
| 3 | 9 | Yes | `[1, 3]` |
| 4 | 5 | No | `[1, 3]` |

# algorithms/search/binary-search | after Code
If the sorted array has repeated values, this code returns whichever matching index the middle probes land on first. In `[1, 2, 2, 2, 3]` searching for 2 returns index 2, not index 1. If you need the first or last match, keep searching the left or right half after a hit instead of returning at once.

# algorithms/search/binary-search | before Code
A trace of `binarySearch` on the sorted array of odd numbers from 1 to 29 (15 items) looking for 21. Each step throws away half of what is left, so 4 steps are enough for 15 items. The code's middle check can compare twice per step (equal, then less than), so the counts below are steps, not comparator calls.

| Step | startIndex | endIndex | middleIndex | Value there | What happens |
| --- | --- | --- | --- | --- | --- |
| 1 | 0 | 14 | 7 | 15 | 15 is too small, start becomes 8 |
| 2 | 8 | 14 | 11 | 23 | 23 is too big, end becomes 10 |
| 3 | 8 | 10 | 9 | 19 | 19 is too small, start becomes 10 |
| 4 | 10 | 10 | 10 | 21 | Found, return 10 |

```mermaid Worst-case items checked for n items: linear search grows with n, binary search barely moves
xychart-beta
  x-axis "n items" [1, 2, 4, 8, 16, 32, 64]
  y-axis "items checked" 0 --> 70
  line "linear search" [1, 2, 4, 8, 16, 32, 64]
  line "binary search" [1, 2, 3, 4, 5, 6, 7]
```

Binary search worst case, counted by running the code on every target for n up to 1,000,000 (1,000,000,000 uses the same rule, floor of log2 n, plus 1). Larger sizes:

| n items | Linear search, items checked | Binary search, steps |
| --- | --- | --- |
| 1,000 | 1,000 | 10 |
| 1,000,000 | 1,000,000 | 20 |
| 1,000,000,000 | 1,000,000,000 | 30 |

# algorithms/sorting/bubble-sort | top
How to read the table. Best, Average and Worst count comparisons for n items: n means about as many steps as items, n squared means every item is compared with about every other. Memory is the extra space used besides the input: 1 means a fixed handful of variables. Stable means equal values keep their original order: sorting `3a 3b` can never produce `3b 3a`. Bubble sort only swaps neighbours that are strictly out of order, so equal values never pass each other.

# algorithms/sorting/bubble-sort | before Code
A pass-by-pass trace of the code on `[5, 1, 4, 2, 8]`. After pass 1 the biggest value has bubbled to the end, after pass 2 the next one is in place, and a pass with no swaps stops the loop early.

| Pass | Comparisons | Swaps | Array after the pass |
| --- | --- | --- | --- |
| 1 | 4 | 3 | `1 4 2 5 8` |
| 2 | 3 | 1 | `1 2 4 5 8` |
| 3 | 2 | 0 | `1 2 4 5 8` |

The early stop is where the best case of n comes from. Comparisons counted by running the code on 10 items:

| Input | Comparisons |
| --- | --- |
| Already sorted | 9 |
| Reverse order | 45 |

# algorithms/sorting/selection-sort | after Complexity
Two words in the intro: in-place means it sorts inside the same array using only a few extra variables, and auxiliary memory means extra space beyond the input. Insertion sort, the next lesson, is another simple sort. Stable means equal values keep their original order; the example below shows selection sort breaking that.

# algorithms/sorting/selection-sort | before Code
A trace of the code on `[64, 25, 12, 22, 11]`. Each pass scans the unsorted part for the smallest value, then swaps it into the next slot. The sorted part grows from the left.

| Pass | Smallest found at | Action | Array after the pass |
| --- | --- | --- | --- |
| 1 | index 4 | Swap with index 0 | `11 25 12 22 64` |
| 2 | index 2 | Swap with index 1 | `11 12 25 22 64` |
| 3 | index 3 | Swap with index 2 | `11 12 22 25 64` |
| 4 | index 3 | Already in place | `11 12 22 25 64` |

Selection sort is not stable because it swaps the smallest value across the array, which can jump over an equal value. With two equal 3s, written `3a` and `3b` to tell them apart, the first pass moves `3a` behind `3b`:

| Step | Array |
| --- | --- |
| Start | `3a 3b 2c` |
| After pass 1 (swap index 0 with index 2) | `2c 3b 3a` |

# algorithms/sorting/insertion-sort | before Code
A trace of the code on `[5, 2, 4, 6, 1, 3]`. Each round takes the next item and swaps it left past every larger neighbour. Everything to its left is already sorted, so the item stops at the first neighbour that is not larger.

| Round i | Item inserted | Swaps | Array after the round |
| --- | --- | --- | --- |
| 1 | 2 | 1 | `2 5 4 6 1 3` |
| 2 | 4 | 1 | `2 4 5 6 1 3` |
| 3 | 6 | 0 | `2 4 5 6 1 3` |
| 4 | 1 | 4 | `1 2 4 5 6 3` |
| 5 | 3 | 3 | `1 2 3 4 5 6` |

Every round makes at least one comparison, so any input costs at least n - 1 comparisons. That is the best case of n. The extra work is the swaps: one per pair of items that are out of order. Sorted input has none, while reversed input of 8 items has all 28 pairs out of order (8 x 7 / 2), which is the n squared worst case.

Each swap fixes exactly one out-of-order pair. In the chart, the mixed input is `3 7 1 8 2 6 4 5`. It has 13 such pairs (3 with 1 and 2, 7 with 1, 2, 6, 4 and 5, 8 with 2, 6, 4 and 5, 6 with 4 and 5), so insertion sort makes 13 swaps.

```mermaid Swaps insertion sort makes on 8 items: none when sorted, 28 when reversed
xychart-beta
  x-axis [Sorted, Mixed, Reversed]
  y-axis "swaps" 0 --> 30
  bar [0, 13, 28]
```

# algorithms/sorting/merge-sort | before Code
The heart of merge sort is the merge of two sorted halves. This trace runs `mergeSortedArrays` on `[3, 27, 38]` and `[9, 10, 43, 82]`. Each step compares only the two front items and takes the smaller, so the merge never looks back. The table shows the left and right positions before each step.

| Left, right position | Compare | Action | Output so far |
| --- | --- | --- | --- |
| 0, 0 | 3 vs 9 | Take 3 from the left | `3` |
| 1, 0 | 27 vs 9 | Take 9 from the right | `3 9` |
| 1, 1 | 27 vs 10 | Take 10 from the right | `3 9 10` |
| 1, 2 | 27 vs 43 | Take 27 from the left | `3 9 10 27` |
| 2, 2 | 38 vs 43 | Take 38 from the left | `3 9 10 27 38` |
| 3, 2 | Left is used up | Append the rest of the right: 43, 82 | `3 9 10 27 38 43 82` |

When the two front items are equal, the code takes the left one first (the `lessThanOrEqual` check). That tie rule is what keeps merge sort stable.

Compare the two lines in the chart below: bubble sort (from the earlier lesson) needs n x (n - 1) / 2 comparisons, so doubling n roughly quadruples the work. Merge sort needs about (n x log2 n) / 2 comparisons on this input, so doubling n slightly more than doubles it. On other inputs merge sort needs up to n x log2 n, which is still the figure in the Complexity table.

```mermaid Comparisons to sort n items in reverse order, counted by running both algorithms
xychart-beta
  x-axis "n items" [8, 16, 32, 64, 128]
  y-axis "comparisons" 0 --> 8500
  line "bubble sort" [28, 120, 496, 2016, 8128]
  line "merge sort" [12, 32, 80, 192, 448]
```

# algorithms/sorting/quick-sort | after Complexity
The table describes the in-place version (the second code block). The simple version at the top is easier to read but builds new arrays at every level, so it uses about n extra memory, and it happens to be stable. The in-place version is not stable: equal items can swap past each other. Its memory is the recursion stack, which is about log(n) deep for typical input but can reach n deep when every partition is lopsided, as in the worst case below.

# algorithms/sorting/quick-sort | before Code
The partition step of `QuickSortInPlace` on `[6, 3, 8, 2, 9, 1, 5]`. The pivot is the last item (5). Items smaller than the pivot are swapped into a growing left zone, and at the end the pivot is swapped in right after that zone, where it stays for good.

| Index | Item | Smaller than 5? | Left zone size after | Array after |
| --- | --- | --- | --- | --- |
| 0 | 6 | No | 0 | `6 3 8 2 9 1 5` |
| 1 | 3 | Yes, swap with index 0 | 1 | `3 6 8 2 9 1 5` |
| 2 | 8 | No | 1 | `3 6 8 2 9 1 5` |
| 3 | 2 | Yes, swap with index 1 | 2 | `3 2 8 6 9 1 5` |
| 4 | 9 | No | 2 | `3 2 8 6 9 1 5` |
| 5 | 1 | Yes, swap with index 2 | 3 | `3 2 1 6 9 8 5` |
| end | - | Swap pivot 5 into index 3 | 3 | `3 2 1 5 9 8 6` |

The simple version at the top of the code uses the first item as the pivot. On already-sorted input that pivot splits off nothing, which is the n squared worst case from the Complexity table. Choosing the last item does not help: on sorted input it is the biggest item, so the in-place version also splits off nothing. Real implementations pick a random item or the median of three to avoid this. Items compared against a pivot, counted by running that version on sorted input, and the exact average over every possible order for the shuffled line (computed from the recurrence, so it is not a sample):

```mermaid Items compared against a pivot, first-item pivot: sorted input grows as n squared, shuffled input as n log n
xychart-beta
  x-axis "n items" [16, 32, 64, 128]
  y-axis "comparisons" 0 --> 8500
  line "already sorted" [120, 496, 2016, 8128]
  line "shuffled, average" [51, 140, 361, 890]
```

# algorithms/sorting/counting-sort | after Complexity
In this code r is the size of the count array: from 0 (or the smallest value if it is negative) up to the biggest value. Sorting `[1000, 1001]` still allocates 1002 counters, so counting sort suits small values, not just a small spread.

# algorithms/sorting/counting-sort | after Algorithm
The pictures above fill the result from the last input item backward, using running totals as end positions. The code below does the equivalent from the other side: it shifts the totals right by one so each value holds the position where its first copy goes, then walks the input from the front and moves that position up by one after each placement. Both give the same sorted, stable result.

# algorithms/sorting/counting-sort | before Code
The three steps on `[4, 2, 2, 8, 3, 3, 1]`, following the code, which sizes the count array from 0 to the largest value (8). Row by row: count each value, turn the counts into running totals, then shift the totals right by one so each entry becomes the first output position for that value.

| Stage | value 0 | value 1 | value 2 | value 3 | value 4 | value 5 | value 6 | value 7 | value 8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Counts | 0 | 1 | 2 | 2 | 1 | 0 | 0 | 0 | 1 |
| Running totals | 0 | 1 | 3 | 5 | 6 | 6 | 6 | 6 | 7 |
| First output position | 0 | 0 | 1 | 3 | 5 | 6 | 6 | 6 | 6 |

Placing each input item in order. Each placement uses the position for its value, then moves that value's position up by one, so equal items keep their input order.

| Item | Placed at index | Output so far |
| --- | --- | --- |
| 4 | 5 | `_ _ _ _ _ 4 _` |
| 2 | 1 | `_ 2 _ _ _ 4 _` |
| 2 | 2 | `_ 2 2 _ _ 4 _` |
| 8 | 6 | `_ 2 2 _ _ 4 8` |
| 3 | 3 | `_ 2 2 3 _ 4 8` |
| 3 | 4 | `_ 2 2 3 3 4 8` |
| 1 | 0 | `1 2 2 3 3 4 8` |

# algorithms/search/binary-search | learn
```quiz
A sorted array has 1,000,000 items. About how many comparisons does binary search need at most? | About 20 ; About 1,000 ; About 500,000 ; About 1,000,000 | 0 | Each step halves the range. 2^20 is about 1,048,576, so 20 halvings are enough.
What must be true of the input for binary search to work? | It has no duplicates ; It holds only integers ; It is sorted, or the yes/no test flips only once ; It fits in memory as an array | 2 | The search discards half the range by asking one question, which only works when the answer changes at a single point.
In a loop `while (lo <= hi)`, which update to `lo` and `hi` avoids an infinite loop? | lo = mid and hi = mid ; lo = mid + 1 and hi = mid - 1 ; lo = mid + 1 and hi = mid ; lo = mid and hi = mid - 1 | 1 | With an inclusive range, mid was already checked, so both sides must move past it. Keeping mid can leave the range unchanged.
```
```resources
video | Binary Search | https://www.youtube.com/watch?v=s4DPM8ct1pI | NeetCode | The core loop and the common off-by-one mistakes.
tool | Binary search visualiser | https://www.cs.usfca.edu/~galles/visualization/Search.html | David Galles | Step through a search on a sorted array.
```
```interview
How does binary search work and what does it cost? | I keep a range of positions that could hold the target. I look at the middle item and compare it to the target. That tells me which half cannot contain it, so I drop that half. The range halves each step, so it takes O(log n) time and O(1) extra space.
Why not just use a hash map for lookups? | A hash map gives O(1) average lookup but needs extra memory and does not keep order. Binary search needs no extra memory on an already sorted array. It also answers questions a hash map cannot, like the first item at or above a value.
My binary search loops forever on some inputs. What do I check? | I check the range update first. If the loop is lo <= hi and I set lo = mid or hi = mid, the range can stay the same size. I move both past mid. I also check the midpoint calculation, and test with one and two elements.
```

# algorithms/search/linear-search | learn
```quiz
In the worst case, how many comparisons does linear search make on n items? | 1 comparison ; log n comparisons ; n comparisons ; n squared comparisons | 2 | The target can be last or missing, so every item is checked once.
What is the best case for a version that stops at the first match? | 1 comparison when the target is missing ; 1 comparison when the target is first ; n comparisons in every case ; log n comparisons | 1 | The loop returns as soon as it sees the target, so the first slot is the cheapest.
This linear search returns two indexes for the repeated target. What is different about it? | It does not stop at the first match ; It sorts the array first ; It uses a hash set internally ; It skips duplicate values | 0 | It walks the whole array to collect every index, so it always makes n comparisons.
```
```interview
How does linear search work, and what does it cost? | I look at each item in turn and compare it with the target. If the version stops at the first match, the best case is one comparison and the worst is n, when the target is last or missing. Time is O(n) and extra space is O(1). It needs no sorted input, which is its advantage.
Why not always sort and use binary search? | Sorting costs O(n log n) once, which only pays off if I search many times. For a single lookup, scanning is cheaper. Sorting also needs a copy or reorders the data in place. I sort when the data is stable and queried often, and I scan when it changes with every query.
Searching a column of ten million rows by scanning takes seconds. What do you check? | I check whether an index exists on that column before touching the code. A scan over ten million rows is the expected cost of O(n), so the fix is a structure that skips rows. If the search repeats, a hash index gives O(1) average lookups. If the data is sorted, a binary search gives log n.
```
```resources
video | 7.1 Linear Search Algorithm - Linear Search in C | https://www.youtube.com/watch?v=C46QfTjVCNU | Jenny's Lectures CS IT | Step by step linear search with code
article | Linear Search | https://www.programiz.com/dsa/linear-search | Programiz | Algorithm, complexity and code
```

# algorithms/sorting/bubble-sort | learn
```quiz
Why is the best case n comparisons for bubble sort? | A pass with no swaps ends the loop after one scan ; Odd and even passes are compared separately ; The array is already sorted so no pass runs ; Each pass halves the remaining range | 0 | Sorted input makes no swaps, so the first pass finishes and the loop stops.
Why is bubble sort stable? | It sorts equal values into a separate list ; It swaps only neighbours that are strictly out of order ; It compares each pair exactly once ; It copies equal values last | 1 | Equal neighbours are never swapped, so they cannot pass each other.
After one pass of bubble sort, what is guaranteed? | The smallest item is at the front ; The array is sorted ; The largest remaining item is at the end ; Half the array is sorted | 2 | Each pass carries the biggest value it meets to the end of the unsorted part.
```
```interview
How does bubble sort work, and what does it cost? | Each pass compares neighbouring pairs and swaps them when they are out of order. After one pass the largest remaining item is at the end. A pass with no swaps means the array is sorted, so the loop stops. Average and worst are O(n squared), and the best case with the early exit is O(n).
Why does the early exit matter, and when does it not help? | Without it, every input takes about n times n minus one over two comparisons. With it, sorted input finishes after one pass of n minus one comparisons. It does not help reversed input, because every pass still makes swaps. So the best case improves and the worst case does not.
Your bubble sort takes ten passes on an array that was already sorted. What do you check? | I check that the swap flag is reset at the start of every pass. If it is set once and never cleared, the loop never sees a clean pass. I also check the loop bounds, since the sorted tail should shrink each pass. A sorted input should stop after the first pass.
```
```resources
video | Bubble sort in 2 minutes | https://www.youtube.com/watch?v=xli_FI7CuzA | Michael Sambol | Short animated walkthrough
article | Bubble Sort | https://www.programiz.com/dsa/bubble-sort | Programiz | Algorithm, complexity and code
tool | VisuAlgo: Sorting | https://visualgo.net/en/sorting | VisuAlgo | Animated bubble sort and other sorts
```

# algorithms/sorting/selection-sort | learn
```quiz
How many comparisons does selection sort make on already sorted input? | n, because it stops early ; About n squared, it scans the rest each pass ; log n, because the range halves ; n log n, matching merge sort | 1 | It never stops early, so the cost is the same for sorted and reversed input.
Why is selection sort not stable? | It compares values with loose equality ; It copies the array before sorting ; A swap can jump the smallest item over an equal one ; It sorts from the right end | 2 | The long range swap moves the item past values it should have stayed behind.
When is selection sort a reasonable choice? | When writes are expensive and memory is tight ; When the input is nearly sorted ; When the data must stay stable ; When the array is very large | 0 | It makes at most n minus one swaps and needs only a few variables, though the comparisons stay quadratic.
```
```interview
How does selection sort work, and what does it cost? | Each pass scans the unsorted part for the smallest value and swaps it into the next slot on the left. The sorted part grows by one each pass. The scan covers the rest of the array every time, so comparisons are about n squared over two in every case. Memory is O(1) and the sort is not stable.
Why choose insertion sort over selection sort? | Insertion sort costs O(n) on nearly sorted input, because each item is already close to its place. Selection sort always scans the whole remainder, so its comparisons stay n squared whatever the input. Insertion sort is stable too. I only pick selection sort when the number of writes matters more than comparisons.
Your selection sort changes the order of two records that compare equal. Why? | Selection sort swaps the smallest value across the array, and that swap can jump it over an equal value. It only ever compares values, so the pair looks interchangeable. With labels on the two records the change is visible. A stable sort keeps the input order for equal keys.
```
```resources
video | Selection sort in 3 minutes | https://www.youtube.com/watch?v=g-PGLbMth_g | Michael Sambol | Short animated walkthrough
article | Selection Sort | https://www.programiz.com/dsa/selection-sort | Programiz | Algorithm, complexity and code
tool | VisuAlgo: Sorting | https://visualgo.net/en/sorting | VisuAlgo | Animated selection sort and other sorts
```

# algorithms/sorting/insertion-sort | learn
```quiz
Why is the best case for insertion sort n and not n squared? | It checks only every other item ; It halves the range on each round ; Each new item needs one comparison and no swaps ; It detects sorted input before the loop | 2 | On sorted input every item is already in place, so each round stops after the first comparison.
What does each swap in insertion sort fix? | Exactly one pair that is out of order ; Exactly one item's final position ; The whole sorted part at once ; Half of the remaining pairs | 0 | Each swap fixes exactly one inverted pair, so the swap count equals the number of inversions.
Insertion sort on 8 items in reverse order makes how many swaps? | 8, one per item ; 28, because every pair is out of order ; 44, one per comparison made ; 64, one per pair of passes | 1 | Every pair of items is inverted, and 8 times 7 over 2 is 28.
```
```interview
How does insertion sort work, and what does it cost? | I take the next item and move it left past every larger neighbour until it meets one that is not larger. Everything to its left is already sorted, so it stops there. On random input the moves average about n squared over four. On sorted input each item makes one comparison, so the best case is O(n).
Why is insertion sort a good choice for small or nearly sorted input? | Each swap fixes exactly one pair that is out of order. If there are few such pairs, there are few swaps. That is why nearly sorted data costs close to O(n) even though the worst case is n squared. The constants are small and it sorts in place, which makes it the usual choice for tiny arrays inside a bigger sort.
A batch of 30 records sorts instantly but 30,000 takes minutes. What does that tell you? | The growth is quadratic. 30,000 is a thousand times 30, so n squared work is about a million times larger. Every extra record is compared with the ones before it. That is the n squared term showing up. I would move to a merge or quick sort above a few hundred items.
```
```resources
video | Insertion sort in 2 minutes | https://www.youtube.com/watch?v=JU767SDMDvA | Michael Sambol | Short animated walkthrough
article | Insertion Sort | https://www.programiz.com/dsa/insertion-sort | Programiz | Algorithm, complexity and code
tool | VisuAlgo: Sorting | https://visualgo.net/en/sorting | VisuAlgo | Animated insertion sort and other sorts
```

# algorithms/sorting/merge-sort | learn
```quiz
Why is merge sort O(n log n) in every case? | The split is always in half and each level merges n items ; It picks a good pivot every time ; It skips work on runs already sorted ; It sorts only half the array each call | 0 | Halving gives log n levels and the merge touches every item once per level.
Why does merge sort need O(n) extra memory? | The recursion stack holds n frames ; The merge writes into a new array of the combined size ; Each node keeps a pointer to the next ; The halves are stored as linked lists | 1 | The merged output is built in a separate array before it replaces the input.
What keeps merge sort stable when the two front items are equal? | Equal items are skipped ; The right half is merged first ; The left item is taken first on a tie ; Equal items are compared by index | 2 | Taking from the left on a tie preserves the original order of equal items.
```
```interview
How does merge sort work, and what does it cost? | I split the array in half, sort each half the same way, then merge the two sorted halves. The merge compares only the two front items and takes the smaller each time. The splitting stops at single items. There are log n levels and each level merges n items, so the time is O(n log n) in every case.
Why choose merge sort over quicksort for a sort that must be stable? | Quicksort swaps items across the array, so equal keys can change order. The in-place version is not stable. Merge sort takes the left item on a tie, which keeps equal keys in their input order. The price is O(n) extra memory for the merge.
Your merge sort runs out of memory on an array of 200 million items. What do you do? | I check how many arrays the merge allocates, since the extra memory should be O(n), not n per level. Reusing one buffer removes most of it. If the data no longer fits at all, I switch to an external merge over sorted chunks on disk. The algorithm stays the same and the merge becomes streaming.
```
```resources
video | 2.7.2. Merge Sort Algorithm | https://www.youtube.com/watch?v=mB5HXBb_HY8 | Abdul Bari | Divide and conquer merge sort with analysis
article | Merge Sort | https://www.programiz.com/dsa/merge-sort | Programiz | Algorithm, complexity and code
tool | VisuAlgo: Sorting | https://visualgo.net/en/sorting | VisuAlgo | Animated merge sort and other sorts
```

# algorithms/sorting/quick-sort | learn
```quiz
What is the worst case for quicksort, and what causes it? | O(n log n) when the pivot is random ; O(n squared) when the pivot splits off nothing ; O(n) when the array is sorted ; O(n log n) when the array is reversed | 1 | A pivot that is always the smallest or largest leaves one side empty, so the depth becomes n.
How does the in-place partition place the pivot? | Smaller items go to a left zone, then the pivot follows ; The pivot is copied to the end of the array ; The array is split into two new arrays ; The pivot is compared with every item twice | 0 | The zone grows from the left, and one final swap puts the pivot right after it.
What is the memory cost of the in-place version, and why? | O(n), for the new arrays at each level ; O(1), because it swaps in place ; O(n log n), for the merged halves ; O(log n) stack, up to O(n) when lopsided | 3 | Only the recursion stack is extra, and a bad split makes it as deep as the array.
```
```interview
How does quicksort work, and what does it cost? | I pick a pivot and partition the array so smaller items sit before it and larger items after. The pivot is then in its final place. I recurse on the two sides. With balanced partitions the depth is log n and the work is O(n log n), while a lopsided split costs O(n squared).
Why is quicksort usually preferred over merge sort in practice? | The in-place version sorts inside the array with only a stack of recursion. It also walks memory in order, which the CPU likes. That makes its constant factor small even though both are O(n log n) on average. I accept the O(n squared) worst case and protect against it with a random or median pivot.
Your quicksort is fast on random data and very slow on sorted data. Why? | On sorted input a first or last item pivot is always the smallest or the largest. That means the partition splits off nothing and the depth becomes n. The cost turns into O(n squared). I switch to a random or median of three pivot so the split does not follow the input order.
```
```resources
video | 2.8.1 QuickSort Algorithm | https://www.youtube.com/watch?v=7h1s2SojIRw | Abdul Bari | Partitioning and recursion in quicksort
article | Quicksort | https://www.programiz.com/dsa/quick-sort | Programiz | Algorithm, complexity and code
tool | VisuAlgo: Sorting | https://visualgo.net/en/sorting | VisuAlgo | Animated quicksort and other sorts
```

# algorithms/sorting/counting-sort | learn
```quiz
Why is counting sort n plus r instead of n log n? | It compares each pair once ; It sorts the keys first ; It indexes by value, so no comparisons are made ; It recurses on halves of the range | 2 | The counts and positions are computed arithmetically, and r is the size of the value range.
Why is counting sort a bad fit for an array holding only 1000 and 1001? | The values are too large for a counter ; Duplicate values break the counting step ; The output cannot stay stable ; It allocates 1002 counters for 2 items | 3 | The count array runs from zero to the largest value, so the range decides the memory.
What makes this version of counting sort stable? | Each placement moves that value's position up by one ; Equal items are grouped in a set first ; The count array is sorted before use ; Items are placed in random order | 0 | Walking the input forward and advancing each position keeps equal items in their original order.
```
```interview
How does counting sort work, and what does it cost? | I count how many times each value appears in an array sized by the value range. Then I turn the counts into positions and place each item at its spot. Since values are used as indexes, no items are compared. The time and space are O(n plus r), where r is the size of the value range.
Why not use counting sort for arbitrary integers? | The counters go from zero to the largest value, so the range decides the memory. Sorting two items with values near a million allocates a million counters. It suits small keys, or a spread that is close to the number of items. For wide keys I would use radix sort or a comparison sort.
Your counting sort crashes on an array holding a negative value. What do you check? | The value is used as an index, so a negative value points outside the array. I check whether the count array starts at the minimum value instead of zero. Then I size it by the difference between the maximum and the minimum. Subtracting the minimum before indexing gives every value a valid slot.
```
```resources
video | Learn Counting Sort Algorithm in LESS THAN 6 MINUTES! | https://www.youtube.com/watch?v=OKd534EWcdk | CS Dojo | Short walkthrough of counting occurrences
article | Counting Sort | https://www.programiz.com/dsa/counting-sort | Programiz | Algorithm, complexity and code
tool | Counting Sort visualization | https://www.cs.usfca.edu/~galles/visualization/CountingSort.html | David Galles | Interactive counting sort
```

# foundations/quickselect | learn
```quiz
What does one Lomuto partition of a range give you? | The median of the range ; The position of the smallest item ; The average of the two middle items ; The pivot's final sorted index | 3 | Every item left of the pivot is smaller and every item right is larger, so its index is fixed.
For a k-th largest query on a large in-memory array, which costs the least on average? | A full sort followed by an index ; Quickselect over the array ; An insertion sort built from the back ; A binary search on the array | 1 | Quickselect averages O(n) and only orders the slice it needs.
Numbers stream in and the service needs the k-th largest after each insert. Why is quickselect a poor choice? | It needs the array to stay sorted ; Every query may rescan the growing array ; It cannot handle duplicate values ; It only works for negative numbers | 1 | Each call can cost O(n) on a longer array, while a size k heap inserts in O(log k).
```
```interview
What is quickselect and how does it avoid sorting the whole array? | Quickselect partitions around a pivot so every smaller item lands on the left and the pivot reaches its final sorted index. If that index is my target I stop. Otherwise I recurse only into the side that can contain the k-th item. That is why the average cost is linear, about 2n, instead of the n log n a full sort needs.
When would you pick a size k heap over quickselect? | I pick the heap when the data arrives over time, because a heap handles inserts and keeps the top k without rescanning. I also pick it when I need a firm O(n log k) bound and cannot accept a bad pivot. Quickselect wins when all data is in memory and one answer is enough, since it averages O(n) and touches less. For k close to n I would usually just sort.
You run quickselect on a sorted 10 million item array and it takes seconds. What do you check? | I would check the pivot rule first, since a last-item pivot on sorted input makes one partition strip a single item per round, which is quadratic. The second check is whether the recursion visits both sides like quicksort, which throws away the linear average. I would switch to a random or median-of-three pivot and confirm we descend into one side only. A timing run on reversed input should show the same problem, and a random pivot should flatten both.
```
```resources
video | Find the k'th Largest or Smallest Element of an Array: From Sorting To Heaps To Partitioning | https://www.youtube.com/watch?v=hGK_5n81drs | Back To Back SWE | Walks from sorting and heaps to partition-based selection, the idea behind quickselect
article | Quickselect | https://en.wikipedia.org/wiki/Quickselect | Wikipedia | Algorithm, pivot choice and average versus worst-case cost
```

# foundations/binary-search-on-answer | learn
```quiz
What property must canDo have for the search to work? | It must be monotone over the answer range ; It must run in constant time ; It must return the exact answer ; It must work on unsorted input | 0 | The test must flip once, so half the range can be discarded each step.
Koko has piles 3, 6, 7, 11 and 8 hours. How many hours does speed 4 need? | 7 ; 8 ; 10 ; 11 | 1 | The hours are 1 + 2 + 2 + 3, one ceiling per pile.
Why does the search cope with answers up to a billion? | It tests about 30 candidates ; It skips the summation step ; It starts from a known answer ; It sorts the piles first | 0 | Each round halves the range, and halving a billion about 30 times reaches one.
```
```interview
How do you know a problem can be solved by binary searching the answer? | I look for a question that asks for the smallest or largest value meeting a limit, such as speed, capacity or days. Then I write the checker and ask whether passing stays passing as the candidate grows. If it does, the answer range is a line of false then true and I can halve it. The array itself does not need to be sorted, only the test has to be monotone.
When is a different approach better than binary search on the answer? | If the answer range is tiny, a direct scan or simulation is simpler and fast enough. If the checker is expensive, for example quadratic, the log factor can still hurt and a greedy or formula solution may exist. I also check whether the problem has a closed form, such as splitting into equal sums, before adding the search. Binary search on the answer is my default when the range is huge and one check is a linear scan.
Your version returns a value one too high on some inputs. What would you look at? | I would first test the checker against a brute force count on small inputs. Then I would check the pass branch, because hi = mid - 1 discards a midpoint that may be the answer. I would also check the starting lower bound, since a value below the true minimum can never pass and shifts the result. Finally I would confirm the loop ends on lo equal to hi and returns lo.
```
```resources
video | Koko Eating Bananas - Binary Search - Leetcode 875 - Python | https://www.youtube.com/watch?v=U2SozAs9RzA | NeetCode | Moves from brute force over the answer range to binary search with a feasibility check
article | Binary search (Binary search on the answer section) | https://cp-algorithms.com/num_methods/binary_search.html | cp-algorithms | Section on binary searching a monotonic yes or no predicate over answers
```
