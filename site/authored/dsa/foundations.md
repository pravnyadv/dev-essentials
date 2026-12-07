# foundations/big-o | after Common growth rates
The chart shows steps for small n. Exponential growth does not fit on it: at n = 30, 2ⁿ is already 1,073,741,824 steps while n squared is 900.

```mermaid Steps for n items (rounded to whole steps): log n barely moves, n squared climbs fast
xychart-beta
  x-axis "n" [10, 20, 30, 40, 50]
  y-axis "steps" 0 --> 2500
  line "log2 n" [3, 4, 5, 5, 6]
  line "n" [10, 20, 30, 40, 50]
  line "n log2 n" [33, 86, 147, 213, 282]
  line "n squared" [100, 400, 900, 1600, 2500]
```

# foundations/big-o | after How to calculate it
A worked count for a function that loops over `a` (n = 1000 items), then runs a loop over `a` with a loop over `b` (m = 50 items) inside it, then does one constant step. Dropping constants and keeping the dominant term leaves O(n × m).

| Part of the function | Steps | Kept? |
| --- | --- | --- |
| Loop over a | 1000 | No, smaller than the nested part |
| Loop over a with a loop over b inside | 1000 × 50 = 50,000 | Yes, dominant term |
| One constant step | 1 | No, constants drop |
| Total | 51,001 | O(n × m) |

# foundations/array | before JavaScript specifics
This trace pushes nine items into the `DynamicArray` from the code tab, which starts with capacity 2. Only 3 of the 9 pushes trigger a copy, and the copies add up to 14, about 1.6 per push. With doubling that average stays under 2 however many pushes follow.

| Push number | Capacity before | Block full, so grow? | Capacity after | Total items copied |
| --- | --- | --- | --- | --- |
| 1 | 2 | No | 2 | 0 |
| 2 | 2 | No | 2 | 0 |
| 3 | 2 | Yes, copy 2 | 4 | 2 |
| 4 | 4 | No | 4 | 2 |
| 5 | 4 | Yes, copy 4 | 8 | 6 |
| 6 | 8 | No | 8 | 6 |
| 7 | 8 | No | 8 | 6 |
| 8 | 8 | No | 8 | 6 |
| 9 | 8 | Yes, copy 8 | 16 | 14 |

Inserting in the middle is the costly case. Inserting `X` at index 1 of `A B C D` moves every later item one slot right, one move per row below, and a longer array means more moves. The trace assumes the block has spare room; a full block grows first, as in the push trace.

| Step | Slots 0 to 4 |
| --- | --- |
| Start | `A B C D _` |
| Move index 3 to 4 | `A B C D D` |
| Move index 2 to 3 | `A B C C D` |
| Move index 1 to 2 | `A B B C D` |
| Write X at index 1 | `A X B C D` |

# foundations/string | after Characters as numbers
This trace runs `isAnagram("listen", "silent")` from the code tab. This version assumes the words contain only lowercase letters a to z: any other character lands outside the 26 slots and goes uncounted, so `isAnagram("A", "B")` wrongly returns true. For general text, count in a `Map` instead. Each step adds one for a letter of the first word and subtracts one for the letter of the second word at the same index. Only letters with a non-zero count are listed. The words are anagrams because every count ends at zero.

| i | Letter of first word (+1) | Letter of second word (-1) | Non-zero counts after this step |
| --- | --- | --- | --- |
| 0 | `l` | `s` | `l:1 s:-1` |
| 1 | `i` | `i` | `l:1 s:-1` |
| 2 | `s` | `l` | all zero |
| 3 | `t` | `e` | `t:1 e:-1` |
| 4 | `e` | `n` | `t:1 n:-1` |
| 5 | `n` | `t` | all zero |

# foundations/string | after Building strings
The chart counts characters copied while building a string of n one-character pieces. It uses the lesson's cost model, where every `+=` makes a fresh string. Real engines can optimise `+=`, so measured times are often lower, but the `join` version never depends on that.

```mermaid Characters copied for n pieces: repeated += copies n(n+1)/2 characters, join copies n
xychart-beta
  x-axis "n pieces" [1000, 2000, 3000, 4000, 5000]
  y-axis "characters copied" 0 --> 13000000
  line "+= in a loop" [500500, 2001000, 4501500, 8002000, 12502500]
  line "push then join" [1000, 2000, 3000, 4000, 5000]
```

# foundations/matrix-2d | after Handy facts
A 3 by 4 grid shown three ways. Left to right in each table is the column and top to bottom is the row. In the flat index table the number is `r * cols + c`. In the second table every cell holds `r - c` and in the third `r + c`, so equal numbers sit on the same diagonal or anti-diagonal.

Flat index `r * 4 + c`:

|  | col 0 | col 1 | col 2 | col 3 |
| --- | --- | --- | --- | --- |
| **row 0** | 0 | 1 | 2 | 3 |
| **row 1** | 4 | 5 | 6 | 7 |
| **row 2** | 8 | 9 | 10 | 11 |

Diagonal id `r - c`:

|  | col 0 | col 1 | col 2 | col 3 |
| --- | --- | --- | --- | --- |
| **row 0** | 0 | -1 | -2 | -3 |
| **row 1** | 1 | 0 | -1 | -2 |
| **row 2** | 2 | 1 | 0 | -1 |

Anti-diagonal id `r + c`:

|  | col 0 | col 1 | col 2 | col 3 |
| --- | --- | --- | --- | --- |
| **row 0** | 0 | 1 | 2 | 3 |
| **row 1** | 1 | 2 | 3 | 4 |
| **row 2** | 2 | 3 | 4 | 5 |

# foundations/matrix-2d | after Moving around
Checking the four neighbours of the cell at row 0, column 2 in a grid with 3 rows and 4 columns (rows 0 to 2, columns 0 to 3). The top row has no cell above it, so that direction is skipped.

| Direction | Neighbour (row, col) | Inside the grid? |
| --- | --- | --- |
| `[1, 0]` | (1, 2) | Yes, use it |
| `[-1, 0]` | (-1, 2) | No, skipped (row is less than 0) |
| `[0, 1]` | (0, 3) | Yes, use it |
| `[0, -1]` | (0, 1) | Yes, use it |

# foundations/matrix-2d | before Common patterns
A trace of the `spiral` function from the code tab on the grid with values 1 to 12 (3 rows, 4 columns). After each side the matching boundary moves inward, and the loop stops once the boundaries cross. On the second lap the right column and left column have nothing left to walk and the bottom row is skipped by its guard, so those steps are not listed, but the right and left boundaries still move, which the last row shows.

| Step | top / bottom / left / right after | Output so far |
| --- | --- | --- |
| Walk the top row left to right | 1 / 2 / 0 / 3 | `1 2 3 4` |
| Walk the right column down | 1 / 2 / 0 / 2 | `1 2 3 4 8 12` |
| Walk the bottom row right to left | 1 / 1 / 0 / 2 | `1 2 3 4 8 12 11 10 9` |
| Walk the left column up | 1 / 1 / 1 / 2 | `1 2 3 4 8 12 11 10 9 5` |
| Walk the top row left to right | 2 / 1 / 1 / 2 | `1 2 3 4 8 12 11 10 9 5 6 7` |
| Loop check | 2 / 1 / 2 / 1 | top is past bottom, so the loop ends |

# foundations/map-set | after Patterns it unlocks
Two Sum from the code tab on `[11, 2, 15, 7]` with target 9. The map stores value to index, so each step asks one O(1) question: has the number I need already been seen? The map is shown as value:index.

| i | Number | Need (9 minus number) | In map? | Map after, or result |
| --- | --- | --- | --- | --- |
| 0 | 11 | -2 | No | {11:0} |
| 1 | 2 | 7 | No | {11:0, 2:1} |
| 2 | 15 | -6 | No | {11:0, 2:1, 15:2} |
| 3 | 7 | 2 | Yes, at index 1 | Return [1, 3] |

Group anagrams uses the sorted letters of each word as the key, so all anagrams land on the same key.

| Word | Key (sorted letters) | Groups after this word |
| --- | --- | --- |
| eat | `aet` | aet: eat |
| tea | `aet` | aet: eat tea |
| tan | `ant` | aet: eat tea; ant: tan |
| ate | `aet` | aet: eat tea ate; ant: tan |
| nat | `ant` | aet: eat tea ate; ant: tan nat |
| bat | `abt` | aet: eat tea ate; ant: tan nat; abt: bat |

# foundations/recursion | after The call stack
The same `factorial(3)` run as a sequence. The calls go down until the base case answers, then each waiting call finishes on the way back up and returns its result to the one above.

```mermaid factorial(3): three calls stack up, then return 1, 2 and 6 in turn
sequenceDiagram
  participant A as factorial(3)
  participant B as factorial(2)
  participant C as factorial(1)
  A->>B: call with 2
  B->>C: call with 1
  C-->>B: base case returns 1
  B-->>A: returns 2 times 1 = 2
  Note over A: returns 3 times 2 = 6
```

# foundations/recursion | after Common shapes
Overlapping calls are easy to see in the call tree of `fibSlow(4)`. The two highlighted boxes are the same subproblem solved twice, and the gap grows quickly as n rises.

```mermaid fibSlow(4) makes 9 calls and computes fib(2) twice
flowchart TD
  F4[fib 4] --> F3[fib 3]
  F4 --> F2a[fib 2]
  F3 --> F2b[fib 2]
  F3 --> F1a[fib 1]
  F2a --> F1b[fib 1]
  F2a --> F0a[fib 0]
  F2b --> F1c[fib 1]
  F2b --> F0b[fib 0]
  class F2a bad
  class F2b bad
```

Number of calls, counted by running `fibSlow` against a version that stores each result in a Map (every call counted, including the ones answered from the Map):

| n | Calls without caching | Calls with a cache |
| --- | --- | --- |
| 5 | 15 | 9 |
| 10 | 177 | 19 |
| 20 | 21,891 | 39 |
| 30 | 2,692,537 | 59 |

# foundations/big-o | learn
```quiz
Two loops run one after the other, the first over n items and the second over m items. What is the total cost? | O(n + m) ; O(n x m) ; O(n squared) ; O(n log n) | 0 | Sequential steps add, so the two loops add and the work is not multiplied.
Calling arr.shift() once per item over n items costs what in total? | O(n) ; O(1) amortised ; O(n squared) ; O(n log n) | 2 | Each shift moves every later item, so n calls do n times n work.
Why is push on a dynamic array called O(1) amortised? | Every push copies at most two items ; The total copy work stays proportional to the push count ; The array never grows after the first push ; Only the final push costs more than a step | 1 | Doubling makes the copies add up to under two per push over any sequence of pushes.
```
```interview
How do you work out the Big O of a function you wrote? | I count how often the expensive step runs as the input grows. Nested loops multiply, loops one after another add, and any step that halves the input gives a log factor. Then I drop constants and keep the dominant term. The result is the shape of the growth, not a stopwatch reading.
Why does Big O ignore constants and the smaller terms? | Big O compares algorithms as the input gets large, and there the fastest growing term decides. Doubling a constant changes the machine time, not the shape. That is why 3n and n plus 100 are both O(n), and n squared plus n is O(n squared). I still care about constants when two choices have the same shape.
A query over 50,000 rows takes four seconds and gets slower every month. How do you reason about it? | I first ask what the target complexity should be for that many rows. The rule of thumb is about a hundred million simple steps a second, so 50,000 rows at O(n squared) is already billions of steps. When the time grows faster than the row count, I look for a nested scan or a missing index. Then I check whether an O(n log n) or O(n) path exists before optimising anything.
```
```resources
video | Big-O Notation - Everything you Need for Coding Interviews | https://www.youtube.com/watch?v=rv_ZacJYRFA | NeetCode | Covers the common complexity classes with interview examples
article | Asymptotic Analysis: Big-O Notation and More | https://www.programiz.com/dsa/asymptotic-notations | Programiz | Defines Big-O, Omega and Theta with graphs
article | Big O notation | https://en.wikipedia.org/wiki/Big_O_notation | Wikipedia | Formal definition and the table of common orders of growth
```

# foundations/array | learn
```quiz
Why is reading arr[i] a constant-time operation? | The engine caches the last few reads ; The address is one calculation from the base address ; The array keeps a hash index of its values ; The value is copied into a register on load | 1 | Contiguous storage means the address is computed directly from the base, the index and the element size.
Removing the first item with shift costs O(n). Why? | Every later item moves one slot left ; The engine rebuilds the array from scratch ; The remaining items are sorted again ; The length counter is recalculated | 0 | The items sit in one block, so a gap at the front must be closed by moving all the others.
You need rows of columns that can be written independently. Which creation is correct? | Array(rows).fill([]) ; new Array(rows).fill(Array(cols)) ; Array(rows).fill(null).fill([]) ; Array.from({ length: rows }, () => []) | 3 | fill reuses the same inner array, while the factory function builds a fresh one for every row.
```
```interview
What does an array give you that other structures do not, and what does it cost? | An array keeps its items in one contiguous block, so any slot is found with one address calculation. That makes reading and writing a position O(1) and keeps the data close together for the CPU. The price is that growing or shrinking in the middle moves every later item. Appending is fine because doubling the block makes the copy cost average out to constant time.
Why would you reach for an array instead of a linked list? | An array wins on reads, iteration and memory density, because the items sit next to each other. A linked list wins when you insert or remove at the ends and you already hold the node. Most workloads read far more than they write in the middle, so the array is the safer default. I move to a list only when the pointer cost is paid back by many middle inserts.
Your worker drains a queue built on an array with shift and slows down as it fills. What do you check? | I check the type of that queue first. shift is O(n) because every later item moves, so a loop of n dequeues is O(n squared). Replacing it with an index that moves forward, or a real queue on a linked list, makes each step O(1). I confirm with a timing run on a large input, not just by reading the code.
```
```resources
video | Design a Dynamic Array (Resizable Array) | https://www.youtube.com/watch?v=xT70mHdAM74 | NeetCodeIO | Builds a resizable array and shows why appends are amortized constant time
article | Array cheatsheet for coding interviews | https://www.techinterviewhandbook.org/algorithms/array/ | Tech Interview Handbook | Array operations, time complexity and common interview techniques
tool | VisuAlgo: Linked List, Stack, Queue, Deque | https://visualgo.net/en/list | VisuAlgo | Animated list structures to compare against array behavior
```

# foundations/string | learn
```quiz
Why is building a large string with plus equals in a loop slow in the simple cost model? | Each plus scans the existing string for duplicates ; The engine revalidates every character ; Each plus copies the characters built so far ; The string is converted to an array every step | 2 | A new string is allocated and the old characters are copied again on each step, so n pieces copy about n times n over two characters.
What does subtracting 97 from a lower case letter code give you? | An index from 0 to 25 for a 26 slot array ; The number of times that letter appears ; A hash value usable as a map key ; The position of the letter in the word | 0 | Lower case a is 97, so the subtraction maps each letter onto a slot in a fixed array.
An anagram check that counts into a 26 slot array returns true for A and B. Why? | The letters are upper case so the counts cancel ; Both land outside 0 to 25 and go uncounted ; The array is reused between the two words ; The length check passes before counting | 1 | Upper case codes are below 97, so the index is negative and no slot in the 26 entries changes.
```
```interview
What does it mean that JavaScript strings are immutable, and why does it matter? | It means I never change a string in place. Every operation builds a new one, and the old characters may be copied. That makes appending in a loop expensive in the simple cost model, because each step copies the text built so far. The fix is to collect pieces in an array and join once.
Why prefer an array and join over building a string with plus equals? | Each plus equals creates a new string and copies the text built so far, so n pieces copy about n times n over two characters. Pushing to an array and joining once copies each character a small constant number of times. Engines often optimise the simple loop, but join never depends on that. I write the join version when the input is large.
A log formatter is slow on large payloads. What do you check? | I check for string concatenation inside a loop over the payload fields. I also check whether the formatter runs includes or indexOf on a large pattern, since that is O(n times m) in the worst case. Slicing a big string repeatedly also copies, so I collect parts instead. Then I time it on a payload the size of production data.
```
```resources
video | Valid Palindrome - Leetcode 125 - Python | https://www.youtube.com/watch?v=jJXJ16kPFWg | NeetCode | Two-pointer walkthrough of a string interview problem
article | String cheatsheet for coding interviews | https://www.techinterviewhandbook.org/algorithms/string/ | Tech Interview Handbook | String operations, complexity and common techniques
```

# foundations/matrix-2d | learn
```quiz
Cells on the same diagonal of a grid share which value? | row minus col ; row plus col ; row times col ; row divided by col | 0 | Moving down one row and right one column keeps the difference the same, so r minus c identifies the diagonal.
A matrix has every row sorted and every column sorted. What does the staircase search cost? | log of rows times log of cols ; rows times cols ; log of rows plus cols ; rows plus cols | 3 | Each step removes a whole row or column, and there are rows plus cols steps at worst.
Rotating a square grid 90 degrees clockwise is which two steps? | Reverse each row, then transpose ; Transpose, then reverse each row ; Reverse the row order, then reverse each column ; Flatten, sort, then reshape | 1 | The transpose swaps row and column, and reversing each new row turns that into a clockwise quarter turn.
```
```interview
How does the staircase search on a sorted matrix work, and what does it cost? | I start at the top right cell. If the value is bigger than the target, everything below it in that column is also bigger, so I move left. If it is smaller, everything to its left is smaller, so I move down. Each step removes a row or a column, which makes the search O(rows plus cols) time and O(1) space.
Why store the four directions in an array instead of writing four checks? | A single loop over directions removes four near identical blocks and the copy mistakes that come with them. Adding the diagonal moves means adding four more entries, not rewriting the body. The guard before reading stays in one place. I keep the row and column deltas together so the move is one line.
Your flood fill marks visited cells inside the original grid and a later step needs those values. What do you do? | I stop mutating the grid for bookkeeping. I keep a separate visited set keyed by a string of row and column, or a second grid of booleans. That costs O(rows times cols) extra memory but keeps the input intact. If memory is the constraint, I restore each cell as I leave it.
```
```resources
video | Rotate Image - Matrix - Leetcode 48 | https://www.youtube.com/watch?v=fMSJSS7eO1w | NeetCode | Walkthrough of indexing a 2D grid and rotating it in place
article | Matrix cheatsheet for coding interviews | https://www.techinterviewhandbook.org/algorithms/matrix/ | Tech Interview Handbook | Matrix traversal techniques and corner cases to check
```

# foundations/map-set | learn
```quiz
Which key comparison do Map and Set use? | Deep structural equality on objects ; Loose equality with type conversion ; Always string conversion of the key ; Same value comparison with NaN equal to NaN | 3 | Primitives compare by value, objects by reference, and NaN is treated as equal to itself here.
Two Sum turns a nested loop into one pass. What does the map store? | The target minus each number ; Each number seen and its index ; The sorted order of the numbers ; The running sum of the numbers | 1 | Each step asks whether the needed partner was already seen, which is one O(1) lookup.
Why is a Set faster than array.includes inside a loop? | Set lookup is O(1) average so the loop stays O(n) ; Set keeps its values sorted for faster search ; Set stores fewer copies of each value ; Set skips the comparison by hashing only once | 0 | includes scans the array each time, which makes the loop O(n squared), while hashing gives constant average lookup.
```
```interview
How does a Map find a value by key in constant time on average? | The key goes through a hash function, which gives a bucket, and the entry is stored there. A lookup hashes the key again and compares the keys in that bucket. When the entries are spread evenly, each bucket holds a few entries, so the work is constant on average. It degrades when many keys land in the same bucket.
Why use a Map instead of a plain object? | A Map accepts any type as a key, including objects and numbers. It always keeps insertion order, and its size is a field rather than a key count. It also has no inherited keys, so a user supplied name like toString cannot collide with built in behaviour. I use an object when the shape of the record is fixed and known.
A loop over a Map never ends after you add entries inside it. What is happening? | The iterator also visits entries added during the loop, so growing the map extends the loop. That is why it can run far longer than expected or never stop. I collect new keys and add them after the iteration, or delete only the entry I am on, which is safe. The same rule applies to a Set.
```
```resources
video | Design Hashmap - Leetcode 706 - Python | https://www.youtube.com/watch?v=cNWsgbKwwoU | NeetCodeIO | Builds a hash map from scratch to show how keys map to buckets
article | Map | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map | MDN | Reference for the JavaScript Map API
article | Set | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set | MDN | Reference for the JavaScript Set API
```

# foundations/recursion | learn
```quiz
Which three things must a recursive function have? | A loop, an accumulator and a return ; A base case, a smaller call and progress toward it ; A cache, a counter and a depth limit ; Two branches, a merge step and a sort | 1 | A base case stops the calls, the recursive case does the work, and progress guarantees the base case is reached.
What is the space cost of factorial(n) written recursively? | O(1) because it returns one number ; O(log n) because the calls halve ; O(n) for the call stack ; O(n log n) for the combined results | 2 | Each call waits on the stack until the call it made returns, so the depth is n.
fibSlow(30) makes millions of calls. What causes that? | The same subproblems are solved again and again ; The base case is missing for odd numbers ; Each call allocates a new array ; The recursion never reaches a value below 2 | 0 | Every call splits into two smaller calls that overlap, so the call tree grows exponentially.
```
```interview
How do you work out the cost of a recursive function? | I write the recurrence: the work of one call plus the work of the calls it makes. Then I solve it. One call on n minus one plus a constant is linear, one call on half the input plus a constant is logarithmic, and two halves with a linear merge give n log n. Space is the depth of the stack, not the number of calls.
Why avoid deep recursion in JavaScript? | Each call takes a frame on the stack and the frame stays until the call returns. About ten thousand frames is enough to throw a maximum call stack error. Most engines do not reuse the frame for a call in tail position, so writing the recursion last does not save you. I convert a deep walk into a loop or an explicit stack.
A recursive tree walk overflows on a large tree. What do you change? | I check the depth before I change anything, because depth is what fills the stack. A skewed tree can be n deep while a balanced one is log n deep. I rewrite the walk with an explicit stack or a loop over a queue. If I keep the recursion, I add a depth limit and fail loudly instead of crashing.
```
```resources
video | Recursion - CS50 Shorts | https://www.youtube.com/watch?v=mz6tAJMVmfM | CS50 | Short introduction to base case and recursive case
article | Recursion (computer science) | https://en.wikipedia.org/wiki/Recursion_(computer_science) | Wikipedia | Overview of recursive functions, base cases and call stack use
```
