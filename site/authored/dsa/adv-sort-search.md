# algorithms/sorting/heap-sort | before Code
```mermaid The min heap after adding 5, 3, 8, 1, 9, 2: the smallest value sits at the top and every parent is smaller than its children
flowchart TD
  A[1] --> B[3]
  A --> C[2]
  B --> D[5]
  B --> E[9]
  C --> F[8]
  class A focus
```
The code on this page adds every value to a min heap, then removes the smallest value one at a time. Each removal moves the last heap value to the top and sinks it back down, so every step costs about log n.

Read the array left to right as the tree top to bottom: 1 is the top, 3 and 2 are its children, 5 and 9 are the children of 3, and 8 is the child of 2. To sink a value, swap it with its smaller child until it is no larger than both children.

| Step | Heap as an array after the step | Output so far |
| :-- | :-- | :-- |
| All six values added | 1, 3, 2, 5, 9, 8 | empty |
| Remove 1 | 2, 3, 8, 5, 9 | 1 |
| Remove 2 | 3, 5, 8, 9 | 1, 2 |
| Remove 3 | 5, 9, 8 | 1, 2, 3 |
| Remove 5 | 8, 9 | 1, 2, 3, 5 |
| Remove 8 | 9 | 1, 2, 3, 5, 8 |
| Remove 9 | empty | 1, 2, 3, 5, 8, 9 |

# algorithms/sorting/shell-sort | before Code
Shell sort on the lesson's array `35, 33, 42, 10, 14, 19, 27, 44` using the gaps the code picks (length 8, so gaps 4, 2, 1). Each row is the array after one full pass. If the gap 2 picture above disagrees with this table, trust the table, which was traced with the code.

| Gap | Array after the pass | Swaps so far |
| :-- | :-- | :-- |
| start | 35, 33, 42, 10, 14, 19, 27, 44 | 0 |
| 4 | 14, 19, 27, 10, 35, 33, 42, 44 | 3 |
| 2 | 14, 10, 27, 19, 35, 33, 42, 44 | 4 |
| 1 | 10, 14, 19, 27, 33, 35, 42, 44 | 7 |

By the time the gap reaches 1 the array is nearly sorted, so the last pass only fixes small leftovers. The chart counts swaps for a list in reverse order, where plain insertion sort is at its worst.

```mermaid Swaps needed to sort a reversed list of n numbers: shell sort stays far below insertion sort as n grows
xychart-beta
  x-axis "n" [16, 32, 64, 128, 256]
  y-axis "swaps" 0 --> 33000
  line "insertion sort" [120, 496, 2016, 8128, 32640]
  line "shell sort" [32, 80, 192, 448, 1024]
```

# algorithms/sorting/radix-sort | before Efficiency
Radix sort on `170, 45, 75, 90, 802, 24, 2, 66`. Each pass drops the numbers into ten buckets by one digit, then reads the buckets from 0 to 9. The longest number has 3 digits, so there are 3 passes. Equal digits keep their earlier order, which is what makes the result correct. In the table above k is the number of passes (3 here). The Efficiency text below calls the same thing w.

| Pass | Digit used | Buckets that got numbers (bucket: values) | Array after the pass |
| :-- | :-- | :-- | :-- |
| start | none | none | 170, 45, 75, 90, 802, 24, 2, 66 |
| 1 | ones | 0: 170, 90 / 2: 802, 2 / 4: 24 / 5: 45, 75 / 6: 66 | 170, 90, 802, 2, 24, 45, 75, 66 |
| 2 | tens | 0: 802, 2 / 2: 24 / 4: 45 / 6: 66 / 7: 170, 75 / 9: 90 | 802, 2, 24, 45, 66, 170, 75, 90 |
| 3 | hundreds | 0: 2, 24, 45, 66, 75, 90 / 1: 170 / 8: 802 | 2, 24, 45, 66, 75, 90, 170, 802 |

# algorithms/sorting/bucket-sort | before Code
Bucket sort on `29, 25, 3, 49, 9, 37, 21, 43` with 4 buckets. The code sets the bucket width to ceil((49 - 3) / 4) = 12 and sends each value to bucket floor((value - 3) / 12).

| Value | (value - 3) / 12, rounded down | Bucket |
| :-- | :-- | :-- |
| 29 | 26 / 12 = 2 | 2 |
| 25 | 22 / 12 = 1 | 1 |
| 3 | 0 / 12 = 0 | 0 |
| 49 | 46 / 12 = 3 | 3 |
| 9 | 6 / 12 = 0 | 0 |
| 37 | 34 / 12 = 2 | 2 |
| 21 | 18 / 12 = 1 | 1 |
| 43 | 40 / 12 = 3 | 3 |

```mermaid Scatter puts each value in a bucket, each bucket is sorted on its own, and gather reads the buckets in order
flowchart LR
  A[29 25 3 49 9 37 21 43] --> B0[Bucket 0: 3 9]
  A --> B1[Bucket 1: 25 21]
  A --> B2[Bucket 2: 29 37]
  A --> B3[Bucket 3: 49 43]
  B0 --> R[3 9 21 25 29 37 43 49]
  B1 --> R
  B2 --> R
  B3 --> R
  class R good
```
Bucket 1 and bucket 3 are sorted inside (to 21, 25 and 43, 49) before the gather step. Buckets are already in value order, so no final merge is needed.

# algorithms/search/jump-search | before Code
Binary search needs fewer steps (about 7 for 100 items, against 19 here), so on an array in memory you would normally pick binary search. Jump search is worth knowing for data where stepping backwards is expensive, such as a tape or a stream: it only ever moves forward, and moves back at most one block.

A note on the code below. The text above describes checking the first element of each block. The code checks the last element of each block (indexes m - 1, 2m - 1, 3m - 1, and so on) and stops at the first block whose last value is not smaller than the target. Both versions find the same block. The trace that follows matches the code.

Searching for 29 in the 16 sorted values `2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35, 38, 41, 44, 47`. The jump size is floor(sqrt(16)) = 4.

| Step | What the code checks | Result |
| :-- | :-- | :-- |
| 1 | index 3, value 11 | 29 is bigger, jump on |
| 2 | index 7, value 23 | 29 is bigger, jump on |
| 3 | index 11, value 35 | 29 is not bigger, the answer is in indexes 8 to 11 |
| 4 | linear scan, index 8, value 26 | not equal |
| 5 | linear scan, index 9, value 29 | found at index 9 |

Only 5 values are read instead of 10 for a plain left-to-right scan. The block size matters: the worst case is n / m + m - 1 comparisons, computed here for n = 100.

```mermaid Worst-case comparisons for 100 items by block size m: the lowest bar is at m = 10, the square root of 100
xychart-beta
  x-axis "block size m" [1, 2, 5, 10, 20, 50, 100]
  y-axis "worst-case comparisons" 0 --> 110
  bar "n / m + m - 1" [100, 51, 24, 19, 24, 51, 100]
```

# algorithms/search/interpolation-search | before Code
The O(log(log(n))) figure above is the average for evenly spread values. In the worst case, for example when a few huge values skew the spread, it falls to O(n), which is slower than binary search. A probe is one array position the search looks at.

The position formula can give a fraction, so the code rounds it down. For example 8 * 9 / 999 is about 0.07, which becomes index 0. (The upstream text writes `arr[Lo]` with a capital L; it means `arr[lo]`.)

Searching for 78 in 20 evenly spaced values `3, 8, 13, ..., 98` (each is 5 more than the last). The formula needs one calculation: pos = 0 + (78 - 3) * (19 - 0) / (98 - 3) = 75 * 19 / 95 = 15. Index 15 holds 78, so the search ends on the first probe. Binary search needs four probes on the same array (indexes 9, 14, 17, 15).

The speed depends on the data being evenly spread. The second case has values `1, 2, 3, 4, 5, 6, 7, 8, 9, 1000` and searches for 9.

| Array | Target | Interpolation search probes | Binary search probes |
| :-- | :-- | :-- | :-- |
| 20 evenly spaced values | 78 | 1 | 4 |
| 1 to 9, then 1000 | 9 | 9 | 3 |

The huge last value makes every interpolated guess land near the left end, so the search creeps one index at a time.

# algorithms/sorting/heap-sort | after Complexity

The Memory column of the table lists the in-place version of heap sort, which needs 1 extra slot. The code below is a simpler version. It copies every value into a separate min heap and then into a new output array, so it uses O(n) extra memory. The time stays n log(n) either way.

The intro above describes the in-place version, which uses a max heap and moves the largest value to the end of the array. The code on this page uses a min heap and takes the smallest value first. Both give a sorted result.

# algorithms/sorting/shell-sort | after Complexity

The Best and Worst columns assume a well-chosen gap sequence. The code below uses the simple halving gaps (n/2, n/4, ..., 1), and with those the worst case is O(n^2). Better gap sequences give about n (log(n))^2.

This code also does not stop early. For each position it compares all the way back along the gap chain, so even a sorted list costs about n^2 / 2 comparisons in the last pass. The n log(n) best case needs an insertion step that stops at the first value that is already in place.

# algorithms/sorting/radix-sort | after Code

This code only sorts whole numbers that are 0 or larger, or words made of the letters a to z. Negative numbers and decimals do not work. To handle negatives, sort the negatives and the non-negatives separately, or add the smallest value to every number first and subtract it afterwards.

# algorithms/sorting/bucket-sort | after Complexity

The code on this page sorts each bucket with radix sort, not insertion sort. If every value lands in one bucket, the cost is then that of radix sort, about n * k for numbers with k digits, instead of n^2. Space is O(n + number of buckets) and the sort is stable only if the inner sort is stable (radix sort is).

# algorithms/sorting/bucket-sort | after Code

Because each bucket is sorted by radix sort, this code only accepts whole numbers that are 0 or larger.

# algorithms/sorting/heap-sort | learn
```quiz
Why is heap sort O(n log n) even in the worst case? | It uses recursion ; It sorts a copy of the array ; Its log n steps do not depend on pivot luck ; It compares every pair of values | 2 | Building and draining a heap costs log n per step, and no input can make that worse, unlike quicksort with bad pivots.
How much extra memory does the code on this page use? | O(1) extra memory ; O(n) extra memory ; O(log n) extra memory ; O(n log n) extra memory | 1 | It copies every value into a separate heap and into an output array, while the in-place version needs O(1).
Why is heap sort not stable? | Equal values can be swapped across long distances ; It sorts negative numbers incorrectly ; It needs a comparison callback ; It only works on numbers | 0 | Sifting moves values past their neighbors, so two equal keys can end up in the opposite order from their input order.
```
```interview
How does heap sort work and what does it cost? | I put every value into a heap, which costs log n per insert. Then I remove the smallest value one at a time, and each removal moves the last heap value to the top and sinks it back down. Both building and draining are O(n log n) in the worst case. The heap lives in an array, so the tree needs no pointers.
Why choose heap sort over quicksort or merge sort? | Heap sort is O(n log n) even in the worst case and the in-place version needs O(1) extra memory. Merge sort is also worst case O(n log n) but needs O(n) extra memory. Quicksort is usually faster in practice but degrades to O(n^2) on bad pivots. So I pick heap sort when worst-case guarantees and low memory matter more than constant factors.
My heap sort returns values out of order after I changed the sift step. What do I check? | I check that a sift swaps with the correct child. For a min heap the parent must end no larger than both children, so I compare against the smaller child and stop when the parent is already smaller. I check the array index arithmetic for the child positions. Then I test with six values and print the heap after each removal, since a single wrong swap shows up at once.
```
```resources
video | L-3.18: Heap sort with Example - Heapify Method | https://www.youtube.com/watch?v=nJ6FdAIr_6g | Gate Smashers | Worked example of building a heap and sorting
article | Heap Sort Algorithm | https://www.programiz.com/dsa/heap-sort | Programiz | Heapify steps with code and complexity
tool | Heap Sort Visualization | https://www.cs.usfca.edu/~galles/visualization/HeapSort.html | David Galles | Step-by-step animation of heap sort
```

# algorithms/sorting/radix-sort | learn
```quiz
Why must each pass be stable? | It avoids duplicate buckets ; It keeps the largest digit for last ; It lets the sort run in place ; A later pass must not reorder equal keys | 3 | Earlier passes have already ordered the lower digits, and that order survives only if equal keys keep their relative positions.
Why is the worst case about n log n when all keys are distinct? | Distinct keys need at least log n digits ; The base has to be a prime number ; The buckets have to be sorted first ; It compares every pair of keys | 0 | With n distinct keys the digit count w is at least log n, so w times n cannot beat n log n in the general case.
What input does the code in this lesson fail on? | Strings longer than 26 letters ; Arrays with only one element ; Negative numbers and decimals ; Duplicate values | 2 | The digit and character buckets are built for non-negative whole numbers and letters a to z only.
```
```interview
How does radix sort work and what does it cost? | I sort the numbers one digit at a time, starting with the least significant, and each pass drops items into ten buckets and reads them back from 0 to 9. After k passes, where k is the number of digits, the array is sorted. Each pass touches every item once, so the time is O(n * k) and the buckets need O(n + k) space here. The sort is stable, and that is what makes the later passes correct.
Why use radix sort over a comparison sort? | Radix sort never compares two keys with each other, so when the key length w is a small constant it runs in O(w * n), which beats the n log n of comparison sorts. For short integer keys or fixed length strings that is a real win. When keys are long or of mixed length the number of passes grows and the advantage shrinks. If all n keys are distinct, w is at least log n, so in the general case radix sort is about n log n too.
The output is wrong when the numbers have different lengths. What do I check? | I check how short numbers are bucketed. A number with no digit at the current place must go to bucket 0 as a leading zero, not to some other bucket. In this code that is the element < divided branch. I also check that passes start at the units digit and move left, and that flattening the buckets keeps the order inside each bucket.
```
```resources
video | L-3.9: Radix Sort - Easiest explanation with example | https://www.youtube.com/watch?v=9QSgBO9yjKU | Gate Smashers | Digit-by-digit sort using counting sort as the subroutine
article | Radix Sort Algorithm | https://www.programiz.com/dsa/radix-sort | Programiz | Steps, code and complexity
tool | Radix Sort Visualization | https://www.cs.usfca.edu/~galles/visualization/RadixSort.html | David Galles | Step-by-step animation of radix sort
```

# algorithms/sorting/bucket-sort | learn
```quiz
With 4 buckets, a minimum of 3 and a maximum of 49, the code sets the bucket width to 12. Which bucket holds 37? | Bucket 3 ; Bucket 2 ; Bucket 1 ; Bucket 0 | 1 | The offset is 37 minus 3, which is 34. Divide by 12, round down, and the bucket is 2.
What must be true of the values for bucket sort to average O(n + k) time? | They are all distinct ; They are already nearly sorted ; They are spread evenly across the buckets ; They fit in a single machine word | 2 | A uniform spread keeps every bucket small, so the per-bucket sorts together cost about n steps.
Every value lands in one bucket and each bucket is sorted with insertion sort. What is the worst case? | O(n^2) ; O(n log n) ; O(n + k) ; O(k log n) | 0 | One bucket means the whole sort is insertion sort on all n values, which is quadratic on reversed input.
```
```interview
How does bucket sort work and what does it cost? | I find the smallest and largest value, then choose a bucket width so the values spread over a fixed number of buckets. Each value goes into the bucket for its range. I sort each bucket on its own and then read the buckets in order. With an even spread the cost is O(n + k) for k buckets, and the space is O(n + k). The worst case is when one bucket takes everything: O(n^2) with insertion sort as the inner sort, or about n times the digit count with the radix sort the lesson code uses.
When would you use bucket sort instead of quicksort? | Bucket sort wins when values are spread evenly and I only need sorted order, because it can run in linear time. Quicksort gives O(n log n) on average with no assumption about the distribution. If the data is clustered, bucket sort degrades toward the cost of its inner sort, which is O(n^2) with insertion sort. I also pay extra memory for the buckets, so for a general in-memory sort I would stay with quicksort or the library sort.
Bucket sort produced output that is not sorted in production. What do you check? | I check the mapping from value to bucket first, because the buckets only come out in order if each one covers a higher range than the one before. I check the largest value, which can land one bucket past the end and needs the edge case the code has. I check that the inner sort can handle the data, since radix sort only takes whole numbers that are zero or larger. A trace that prints each bucket before the gather shows where the order breaks.
```
```resources
video | L-3.11: Bucket Sort, easiest explanation with examples | https://www.youtube.com/watch?v=E9OccfF9mpI | Gate Smashers | Bucket sort with worked examples, pseudocode and time complexity
article | Bucket Sort Algorithm | https://www.programiz.com/dsa/bucket-sort | Programiz | Step-by-step bucket sort with code and complexity
tool | Bucket Sort Visualization | https://www.cs.usfca.edu/~galles/visualization/BucketSort.html | David Galles (USFCA) | Interactive bucket sort animation
```

# algorithms/sorting/shell-sort | learn
```quiz
The code below uses halving gaps. For an array of 8 values, which gaps does it use? | 8, 4, 2, 1 ; 7, 3, 1 ; 8, 4, 2 ; 4, 2, 1 | 3 | It starts at half the length, which is 4, then halves the gap until it reaches 1.
Why can shellsort move out-of-place values into position faster than insertion sort? | It uses extra memory to place values directly ; It sorts each half of the array recursively ; It compares each value only with its neighbour ; It compares values far apart first, so big jumps happen early | 3 | Early passes let one comparison move a value across many positions instead of one step at a time.
The code uses the halving gaps n/2, n/4 down to 1. Which bound is the worst case? | O(n log n) ; O(n^2) ; O(n (log n)^2) ; O(n) | 1 | Halving gaps leave a quadratic worst case, and well-chosen gaps are what bring it near n log squared n.
```
```interview
How does shellsort work and what does it cost? | I sort the array in passes over pairs that are a fixed gap apart, and I shrink the gap after each pass. Early passes move values a long way, so the final pass with gap 1 has little left to fix. The cost depends on the gap sequence: halving gaps give O(n^2) in the worst case, while well-chosen gaps give about n log squared n. Space is O(1) because it sorts in place.
Why use shellsort instead of insertion sort or quicksort? | Insertion sort on its own is quadratic when a value must travel far, and shellsort fixes that with the early long jumps. It stays in place and needs no extra memory, and the code is short. Quicksort is faster in practice on random data and has a better worst case with a good pivot or introsort. Shellsort is not stable, so I would not use it where equal keys must keep their order.
Shellsort is slower than insertion sort on nearly sorted data. What do I check? | I check whether the inner comparison stops once the value is in place. The lesson code keeps walking back along the gap chain even when the value no longer needs to move, so a sorted list still costs about n^2/2 comparisons. I check the gap sequence too, since halving gaps have an O(n^2) worst case. With a stopping condition and better gaps, nearly sorted data gets cheap.
```
```resources
video | 7.11 Shell Sort, full explanation with code | https://www.youtube.com/watch?v=9crZRd8GPWM | Jenny's Lectures CS IT | Shell sort with gap sequences, worked example and code
article | Shell Sort Algorithm | https://www.programiz.com/dsa/shell-sort | Programiz | Shell sort walkthrough with code and complexity
article | Shellsort | https://en.wikipedia.org/wiki/Shellsort | Wikipedia | Gap sequences and their effect on running time
```

# algorithms/search/jump-search | learn
```quiz
For 100 sorted values, what is the worst case comparison count for jump search with the best block size? | 10 ; 19 ; 100 ; 7 | 1 | With ten jumps of ten and a final scan of at most nine, the count is 10 + 10 - 1 = 19.
Why is the square root of n the best block size? | It balances the jumps against the final scan length ; It makes every block fit in one cache line ; It matches the height of a balanced tree ; It halves the remaining range on each step | 0 | The total n/m + m - 1 is smallest when the two parts are equal, at m = sqrt(n).
On which data does jump search make more sense than binary search? | An unsorted array ; A sorted array where stepping backwards is expensive ; A hash table with many collisions ; A sorted array already held in memory | 1 | It only moves forward, so it suits a tape or a stream, and it needs at most one block of backward movement.
```
```interview
How does jump search work and what does it cost? | The array must be sorted. I jump ahead in fixed blocks, checking the last value of each block until I find the block that could hold the target. Then I scan that block from the start. With a block size of sqrt n the worst case is n/m + m - 1 comparisons, which is O(sqrt n). Space is O(1).
Why pick jump search over binary search? | Binary search needs about log base 2 of n probes, so for 100 values it needs about seven against nineteen for jump search. Binary search also jumps backwards, so it needs random access in both directions. Jump search only moves forward and then back by at most one block, which matters on a tape or a stream. On an ordinary array in memory I would use binary search.
Jump search returns -1 for a value that is in the array near the end. What do you check? | I check how the last block is clamped, because the jump can run past the end of the array. The scan must stop at the array length, not at a fixed block end. I check the loop that decides to jump, since comparing against the wrong index skips the block that holds the target. An empty array is the other easy miss, and it should return -1 at once.
```
```resources
video | What is Jump Search and how does it work (with CODE) | https://www.youtube.com/watch?v=wNOoyZ45SmQ | Techdose | Jump search explained with code
article | Jump Search | https://www.geeksforgeeks.org/jump-search/ | GeeksforGeeks | Block size of sqrt n, code and complexity
article | Jump search | https://en.wikipedia.org/wiki/Jump_search | Wikipedia | Algorithm description and comparison with binary search
```

# algorithms/search/interpolation-search | learn
```quiz
What property of the data gives interpolation search its O(log log n) average time? | All values are distinct ; The array holds no negative numbers ; The values are spread evenly across their range ; The array is small enough for one cache line | 2 | The position formula assumes the value tells you where the key sits, which only holds for an even spread.
Why does interpolation search fall to O(n) on a skewed array? | The array has to be sorted again ; The estimated index keeps landing near one end ; The formula divides by zero ; The hash function starts to collide | 1 | With one huge value the guess is always near the low end, so the range shrinks by one position at a time.
Twenty evenly spaced values run from 3 to 98. Where does the formula probe for 78? | Index 15 ; Index 9 ; Index 14 ; Index 19 | 0 | The offset is 75 of 95 across 19 steps, which lands on index 15, and that index holds 78.
```
```interview
How does interpolation search work and what does it cost? | It keeps a low and a high index like binary search, but it guesses the position from the values rather than taking the middle. The guess assumes the values are evenly spaced between the ends. On evenly spread data it finds the key in O(log log n) expected probes. In the worst case, such as a few huge values, it degrades to O(n) and can be slower than binary search.
Why prefer binary search over interpolation search? | Binary search guarantees O(log n) on any sorted array and makes no assumption about how the values are spaced. Interpolation search can beat it on evenly spread data but falls to O(n) when the data is skewed. It also does a division per probe and can be hurt by rounding. For a general sorted array I take the guarantee.
Interpolation search returns a wrong index on a real table. What do you check? | I check that the array is actually sorted, because the guess assumes order. I check the guard for a zero range between the ends, which also avoids a division by zero. I check that the computed index is rounded down and stays inside the current low and high bounds. Rounding and large products in the multiplication are the usual source of an index that walks past the target.
```
```resources
video | Interpolation Search algorithm (with Example & CODE) | https://www.youtube.com/watch?v=hF9iJEPegNc | Techdose | Interpolation search with an example and code
article | Interpolation Search | https://www.geeksforgeeks.org/interpolation-search/ | GeeksforGeeks | Position formula, code and complexity
article | Interpolation search | https://en.wikipedia.org/wiki/Interpolation_search | Wikipedia | Algorithm, average and worst case running time
```
