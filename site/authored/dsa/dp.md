# algorithms/math/fibonacci | before Code
The code below is iterative. The textbook recursive definition, fib(n) = fib(n - 1) + fib(n - 2), repeats work:

```mermaid Plain recursion for fib(4) makes 9 calls: the two marked fib(2) boxes are the same work done twice
flowchart TD
  f4[fib 4] --> f3[fib 3]
  f4 --> f2b[fib 2]
  f3 --> f2a[fib 2]
  f3 --> f1a[fib 1]
  f2a --> f1b[fib 1]
  f2a --> f0a[fib 0]
  f2b --> f1c[fib 1]
  f2b --> f0b[fib 0]
  class f2a warn
  class f2b warn
```

```mermaid Calls needed for fib(n): plain recursion explodes, while remembering results stays close to 2n
xychart-beta
  x-axis "n" [5, 10, 15, 20]
  y-axis "function calls" 0 --> 22000
  line "plain recursion" [15, 177, 1973, 21891]
  line "remembering results" [9, 19, 29, 39]
```

# foundations/memoization | after When it applies
How often each question is asked when computing `fib(5)`. Plain recursion makes 15 calls. With the cache from the code below it makes 9, and each `fib(k)` from 2 up does its real work only once.

| Question | Calls, plain recursion | Calls, with cache | Times real work is done | Cache hits |
| --- | --- | --- | --- | --- |
| fib(5) | 1 | 1 | 1 | 0 |
| fib(4) | 1 | 1 | 1 | 0 |
| fib(3) | 2 | 2 | 1 | 1 |
| fib(2) | 3 | 2 | 1 | 1 |
| fib(1) | 5 | 2 | base case | 0 |
| fib(0) | 3 | 1 | base case | 0 |

# foundations/memoization | after Top-down: recursion plus a cache
Order of events for `fib(5)` with the cache. A row that says "stores" is not a new call: it is the earlier call of that name finishing. The 13 rows are 9 calls plus 4 stores.

| Step | Call | What happens |
| --- | --- | --- |
| 1 | fib(5) | not cached, compute |
| 2 | fib(4) | not cached, compute |
| 3 | fib(3) | not cached, compute |
| 4 | fib(2) | not cached, compute |
| 5 | fib(1) | base case, returns 1 |
| 6 | fib(0) | base case, returns 0 |
| 7 | fib(2) | stores 1 |
| 8 | fib(1) | base case, returns 1 |
| 9 | fib(3) | stores 2 |
| 10 | fib(2) | cache hit, returns 1 |
| 11 | fib(4) | stores 3 |
| 12 | fib(3) | cache hit, returns 2 |
| 13 | fib(5) | stores 5 |

# algorithms/sets/longest-common-subsequence | before Code
Table for `ABCDGH` (rows) and `AEDFHR` (columns), the first example above. (The code puts its first input along the columns, so its own table is this one turned on its side. The numbers and the answer are the same.) Cell (i, j) is the LCS length of the first i letters of one string and the first j of the other. When the two letters match, take the diagonal cell plus 1. Otherwise take the larger of the cell above and the cell to the left.

|  | (empty) | A | E | D | F | H | R |
| --- | --- | --- | --- | --- | --- | --- | --- |
| (empty) | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| **A** | 0 | **1** | 1 | 1 | 1 | 1 | 1 |
| **B** | 0 | 1 | 1 | 1 | 1 | 1 | 1 |
| **C** | 0 | 1 | 1 | 1 | 1 | 1 | 1 |
| **D** | 0 | 1 | 1 | **2** | 2 | 2 | 2 |
| **G** | 0 | 1 | 1 | 2 | 2 | 2 | 2 |
| **H** | 0 | 1 | 1 | 2 | 2 | **3** | 3 |

The bottom right cell is 3. The bold cells mark the matches found when walking back from it, and they spell ADH, as the lesson says.

Complexity: the table has (m + 1) * (n + 1) cells and each takes constant work, so time and space are both O(m * n), where m and n are the string lengths. The second code block below is the same idea written top-down. If the first letters match, they belong in the LCS, so keep that letter and solve the rest. If not, try dropping the first letter of each string in turn and keep the longer answer. The memo stores answers for pairs it has already solved, so each pair of suffixes is solved once.

# algorithms/sets/longest-increasing-subsequence | before Code
The O(n * n) dynamic programming in the code gives each element a length: the longest increasing subsequence that ends at it. It is 1 plus the best length among earlier smaller elements. On the 16-term example:

| Position | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Value | 0 | 8 | 4 | 12 | 2 | 10 | 6 | 14 | 1 | 9 | 5 | 13 | 3 | 11 | 7 | 15 |
| Length ending here | 1 | 2 | 2 | 3 | 2 | 3 | 3 | 4 | 2 | 4 | 3 | 5 | 3 | 5 | 4 | 6 |

The largest length is 6, matching the lesson. The O(n log n) method keeps a list `tails` where entry k is the smallest value that can end an increasing subsequence of length k + 1. Each new value replaces the first entry that is not smaller than it, or is appended. First 8 values:

| Step | Next value | Action | tails afterwards |
| --- | --- | --- | --- |
| 1 | 0 | append | 0 |
| 2 | 8 | append | 0, 8 |
| 3 | 4 | replace 8 | 0, 4 |
| 4 | 12 | append | 0, 4, 12 |
| 5 | 2 | replace 4 | 0, 2, 12 |
| 6 | 10 | replace 12 | 0, 2, 10 |
| 7 | 6 | replace 10 | 0, 2, 6 |
| 8 | 14 | append | 0, 2, 6, 14 |

After all 16 values `tails` has 6 entries, so the length is 6 again. The list is a length counter: its contents need not be a real subsequence.

# algorithms/string/levenshtein-distance | before Applications
The full table for `kitten` (rows) and `sitting` (columns). Cell (i, j) is the distance between the first i letters of one word and the first j of the other. The first row and column count pure deletions or insertions.

|  | (empty) | s | i | t | t | i | n | g |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| (empty) | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
| **k** | 1 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
| **i** | 2 | 2 | 1 | 2 | 3 | 4 | 5 | 6 |
| **t** | 3 | 3 | 2 | 1 | 2 | 3 | 4 | 5 |
| **t** | 4 | 4 | 3 | 2 | 1 | 2 | 3 | 4 |
| **e** | 5 | 5 | 4 | 3 | 2 | 2 | 3 | 4 |
| **n** | 6 | 6 | 5 | 4 | 3 | 3 | 2 | 3 |

Last cell, step by step: letters n and g differ. The three options are: take the cell above and add 1 (4 + 1 = 5, drop the extra letter from kitten), take the cell to the left and add 1 (2 + 1 = 3, add the missing g), or take the diagonal cell and add 1 for the swap (3 + 1 = 4, substitution). The smallest is 3, the distance given in the Example section. In the code below the word `a` runs along the columns, so there the left cell is the one called deletion. The names depend on which word is the rows, the arithmetic does not.

# algorithms/uncategorized/unique-paths | before Algorithms
Filled grid for the second example, m = 7 and n = 3 (the grid has 7 columns and 3 rows here, and swapping m and n gives the same answer; the LeetCode page uses m for rows). Each cell is the cell above plus the cell to the left, and the first row and column are all 1. The bottom right cell is 28, matching the example.

|  | col 0 | col 1 | col 2 | col 3 | col 4 | col 5 | col 6 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **row 0** | 1 | 1 | 1 | 1 | 1 | 1 | 1 |
| **row 1** | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
| **row 2** | 1 | 3 | 6 | 10 | 15 | 21 | 28 |

# algorithms/uncategorized/unique-paths | after Algorithms
Correction: the 3 x 2 table above has a typo. The column labels should be 0, 1, 2 and the top-left cell is 1, not 0. The 3 x 2 board is:

|     | 0 | 1 | 2 |
| --- | --- | --- | --- |
| **0** | 1 | 1 | 1 |
| **1** | 1 | 2 | 3 |

Correction on time: the backtracking call tree has one leaf per path, and the number of paths on an n by n board is 2, 6, 20, 70, 252, 924, 3432 for n = 2 to 8. That is much more than 2^n (256 at n = 8). A path has m + n - 2 moves with two choices each, so the safe bound is O(2^(m + n)).

Pascal's triangle starts with the row 1, then 1 1, then 1 2 1, then 1 3 3 1. Each entry is the two entries above it added, which is the same rule as our grid. Rows and positions both count from 0. For m = 7, n = 3: row 8 is 1 8 28 56 70 56 28 8 1, position 2 is 28, the answer. Why: every route has 6 rights and 2 downs, 8 moves in all, so you are choosing which 2 of the 8 moves go down: 8 choose 2 = 28.

# algorithms/uncategorized/unique-paths | before Code
```mermaid Unique paths on a square k by k grid: each extra row and column multiplies the count by 3.7 at k = 8, and the factor keeps creeping toward 4
xychart-beta
  x-axis "grid side k" [2, 3, 4, 5, 6, 7, 8]
  y-axis "unique paths" 0 --> 3432
  bar "paths" [2, 6, 20, 70, 252, 924, 3432]
```

Dividing neighbours gives the factor: 3432 / 924 = 3.7.

# algorithms/math/fibonacci | after Code
Both iterative functions above expect n of 1 or more. Called with 0 they never return, because the loop counts down from -1 and -1 is never 0. If you need fib(0) = 0, add a line at the top: if (n <= 0) return 0.

The code counts positions from 1: fibonacciNth(1) = 1, fibonacciNth(2) = 1, fibonacciNth(5) = 5, and fibonacci(5) returns [1, 1, 2, 3, 5]. The leading 0 of the sequence above is left out.

The third function uses Binet's formula: fib(n) is the nearest whole number to phi^n / sqrt(5), where phi = (1 + sqrt(5)) / 2, about 1.618. Worked example for n = 10: phi^10 is about 122.992, divided by 2.236 is about 55.004, which rounds to 55, the tenth Fibonacci number. It runs in constant time, but it uses floating point numbers, which lose exactness past 16 digits. From position 71 the answer is off by one, which is why the code refuses positions above 70.

The loop keeps only the last two values, so fibonacciNth takes O(n) time and O(1) space. It is the bottom-up version from the Memoization lesson with the table cut down to two variables. fibonacci(n) keeps the whole list, so it needs O(n) space.

# algorithms/sets/longest-increasing-subsequence | after Code
Why the tails list works: tails[k] is the smallest value that can end an increasing subsequence of length k + 1. A smaller ending is never worse, because anything that can extend a larger ending can also extend a smaller one. So a new value replaces the first entry that is not smaller than it (that entry stays the best ending for its length), and it is appended only when it beats every entry, which makes the longest length one bigger. tails is always sorted, so each step can find that entry with binary search, which gives O(n log n). The 16-term example is just a convenient test input: a sequence built by reversing the binary digits of 0 to 15 (the Van der Corput sequence).

# algorithms/string/levenshtein-distance | after Code
Cost: the table has (len(a) + 1) * (len(b) + 1) cells and each takes constant work, so time and space are both O(len(a) * len(b)). Tabulation means filling this table from the smallest sub-problems up, instead of recursing down with a cache as in the memoization lesson.

# foundations/memoization | learn
```quiz
Plain recursion for fib(5) makes 15 calls, with a cache it makes 9. Why does the work fall? | Each state from 2 to 5 is computed once ; The base cases are left out of the count ; The cache halves the recursion depth ; The cache sorts the calls before running | 0 | The cache turns repeats of fib(3), fib(2) and so on into lookups. Each distinct state does its real work once.
What makes a function unsafe to memoize? | It takes more than one argument ; It returns a number rather than a string ; It reads state outside its arguments ; It calls itself recursively | 2 | A saved answer is only valid when the same arguments always give the same result. A function that reads outside state can return a stale value.
Top-down fib on 100,000 throws a RangeError. Which change fixes the cause? | Use a Map instead of a plain array for the cache ; Switch to bottom-up and keep the last two values ; Store the cache key as a string instead of a number ; Add the missing base case for fib(0) | 1 | Each recursive call keeps a frame and the stack is limited. Bottom-up removes the recursion, and two variables are all the state needs.
```
```interview
What is memoization and what does it cost? | I save the answer for each distinct input and return the saved value when the input repeats. Time becomes the number of distinct states times the work for one state, instead of the number of calls in the plain recursion. Space is the number of states stored, plus the recursion depth for the top-down form. Fibonacci drops from O(2 to the n) to O(n) time.
Why use bottom-up filling instead of top-down with a cache? | Bottom-up fills the table from the smallest state up, so there is no recursion and no stack limit to hit. It also lets me drop the table when each cell needs only the last one or two, which takes fib down to O(1) space. Top-down wins when only a few states are reachable, because it never computes the rest. For fib both visit every state, so I pick bottom-up.
A memoized function returns wrong answers for some inputs. What do I check? | First I check the cache key. If it leaves out a parameter that changes the answer, two different inputs share one saved value. Then I check that the function is pure, meaning it reads nothing outside its arguments, because a saved answer goes stale when outside state changes. Last I check the base cases, since a wrong base case gets cached and reused everywhere.
```
```resources
video | Fibonacci Sequence - Recursion with memoization | https://www.youtube.com/watch?v=UxICsjrdlJA | mycodeschool | Shows repeated calls in plain recursion and how a cache removes them
article | Memoization | https://en.wikipedia.org/wiki/Memoization | Wikipedia | Definition of memoization and how it differs from tabulation
```

# algorithms/math/fibonacci | learn
```quiz
What does fibonacciNth(5) return, and how much space does the loop use? | 5, in O(1) space ; 8, in O(1) space ; 5, in O(n) space ; 8, in O(n) space | 0 | Counting from position 1 the sequence is 1, 1, 2, 3, 5. The loop keeps only the last two values.
Why does the lesson's closed form refuse positions above 70? | The loop counter overflows past 70 ; Binet's formula is only defined for small n ; Floating point loses exactness and results go off by one ; The result array is sized to 70 entries | 2 | Binet's formula uses a square root and powers of phi, which lose exactness past 16 digits. From position 71 the rounded answer is off by one.
Calling the iterative fibonacci with n of 0 never returns. Why? | The array index goes out of bounds at the start ; The value of currentValue stays at zero ; The while condition is false from the start ; The loop counts down from minus one and never reaches zero | 3 | The counter starts at n minus 1, which is minus one, and the loop only stops at zero. A guard returning 0 for inputs of 0 or less fixes it.
```
```interview
How do you compute the nth Fibonacci number and what does it cost? | I keep two variables for the last two values and add them in a loop that runs n times, which is O(n) time and O(1) space. The textbook recursion is O(2 to the n) because it recomputes the same values. Binet's formula gives a constant-time answer, but it uses floating point, so it loses exactness past 16 digits. The lesson's code refuses positions above 70 for that reason.
Why keep two variables instead of the whole array? | Each value depends only on the two before it, so older values are never read again. Two variables give the same sequence with O(1) space instead of O(n). I build the whole list only when the caller wants every value, which is what the fibonacci function does.
My Fibonacci endpoint hangs when the input is 0. What do I check? | I check the position convention. This code counts from 1 and sets the loop counter to n minus 1, which is minus one for zero, so the loop never reaches zero. I add a guard that returns 0 for inputs of 0 or less. I also agree with the caller on whether position 0 means 0 or 1 before shipping.
```
```resources
video | Leetcode 509 - Fibonacci Series, Recursion, Memoization, Tabulation | https://www.youtube.com/watch?v=1xaxczRs66w | Jenny's Lectures CS IT | Three ways to compute Fibonacci numbers
article | Fibonacci Numbers | https://cp-algorithms.com/algebra/fibonacci-numbers.html | cp-algorithms | Properties and fast ways to compute Fibonacci numbers
```

# algorithms/uncategorized/unique-paths | learn
```quiz
How many unique paths cross a 3 by 3 grid moving only right and down? | 3 ; 9 ; 6 ; 12 | 2 | Every route is four moves, two of them down, so four choose two is six. The table's bottom right cell agrees.
In the DP version, how is each cell computed? | The larger of the cell above and the cell left ; The sum of the cell above and the cell to the left ; The product of the row and column indices ; The number of moves made so far | 1 | Every path into a cell arrives from above or from the left, and those two sets never overlap. So the counts add.
Why is O(2 to the n) the wrong bound for the backtracking version? | A path has m + n - 2 moves, so the bound is O(2 to the m + n) ; Backtracking is polynomial because it memoizes ; The recursion depth is m times n, so it is O(m * n) ; Every move halves the board, so it is O(log n) | 0 | Each of the m + n - 2 moves has two choices, and the tree has one leaf per path. On an 8 by 8 board the count 3432 is already far above 2 to the 8.
```
```interview
How do you count unique paths on a grid and what does it cost? | I fill a table where each cell is the sum of the cell above and the cell to the left, with the first row and column all ones. The bottom right cell is the answer, and filling the grid takes O(m * n) time and space. Keeping just one row, updated left to right, brings the space down to O(cols). The count matches a binomial coefficient, since a route picks which of the m + n - 2 moves go down.
Why not just use the backtracking version? | Backtracking explores every route, and the call tree has one leaf per path, so it grows like 2 to the power of m + n. That is fine on a small board and hopeless on a large one. The table gets the same answer in O(m * n) because each subproblem is solved once.
My path count returns 0 for a 1 by 1 grid. What do I check? | I check the base cases. In the recursive version, reaching the last row or the last column returns 1, so a 1 by 1 grid must return 1 at once. In the table version, the first row and first column must be filled with ones before the loop starts. A loop that starts at row 1 and column 1 leaves that single cell at 0.
```
```resources
video | Unique Paths - Dynamic Programming - Leetcode 62 | https://www.youtube.com/watch?v=IlEsdxuD4lY | NeetCode | Grid DP counting paths from corner to corner
article | Dynamic Programming | https://www.programiz.com/dsa/dynamic-programming | Programiz | Introduces DP with overlapping subproblems
```

# algorithms/sets/longest-increasing-subsequence | learn
```quiz
In the 16-term example, what answer and best known time do we get? | 6, and the best known method is O(n log n) ; 6, and the best known method is O(n) ; 5, and the best known method is O(n log n) ; 8, and the best known method is O(n squared) | 0 | The longest run has six terms, such as 0, 2, 6, 9, 11, 15. The tails method with binary search reaches O(n log n).
What does entry k of the tails list hold? | The kth value of the longest subsequence ; The index where the kth value sits ; The longest run ending at position k ; The smallest value that can end a run of length k + 1 | 3 | A smaller ending is never worse, because anything that extends a larger ending also extends it. That is why each new value replaces the first entry not smaller than it.
Why does the dynamic programming version take O(n squared) time? | It sorts the sequence before it fills the table ; For each position it scans all earlier positions ; It stores a copy of each subsequence in its cell ; It recomputes each length by recursion | 1 | Each position compares against every earlier position to find the best smaller value. With n positions that is n squared comparisons.
```
```interview
How does the O(n log n) LIS method work and what does it cost? | I keep a list where entry k is the smallest value that can end an increasing run of length k plus 1. For each new value I replace the first entry that is not smaller than it, or append when it beats every entry. The list stays sorted, so binary search finds that spot, and each of the n values costs O(log n). The final length is the answer.
Why is the tails list not an actual subsequence? | The list records only the best ending value for each length, so later replacements overwrite values that came from different positions. For 0, 8, 4, 12, 2 the list becomes 0, 2, 12, but 12 comes before 2 in the input, so that is not a subsequence. The length is still correct, because a smaller ending can always be extended by anything that extends a larger one.
My LIS length is too large when the input has repeated values. What do I check? | I check the comparison that decides a replacement. For a strictly increasing subsequence I look for the first entry that is greater than or equal to the new value. Using a strictly greater comparison lets an equal value extend a run, which answers a different problem. The O(n squared) version has the same issue, so I check its less-than test too.
```
```resources
video | Longest Increasing Subsequence - Dynamic Programming - Leetcode 300 | https://www.youtube.com/watch?v=cjWnW0hdF1Y | NeetCode | DP walkthrough of the O(n^2) solution
article | Longest increasing subsequence | https://en.wikipedia.org/wiki/Longest_increasing_subsequence | Wikipedia | Problem statement and DP and O(n log n) algorithms
```

# algorithms/sets/longest-common-subsequence | learn
```quiz
What is the longest common subsequence of ABCDGH and AEDFHR? | ABH, of length 3 ; ADH, of length 3 ; ADGH, of length 4 ; AEF, of length 3 | 1 | A, D and H appear in both strings in that order. No common subsequence is longer.
When the two letters in a cell differ, what does the table take? | The diagonal cell plus one ; The smaller of the two neighbouring cells ; The larger of the cell above and the cell to the left ; It resets the cell to zero | 2 | A mismatch means one of the two letters is dropped, and which one costs less depends on the table. So the cell takes the better of the two neighbours.
The strings AGGTAB and GXTXAYB have lengths 6 and 7. What table does the DP fill? | 6 by 7 cells, so O(m + n) space ; 36 cells only, so constant space ; 2 to the 6 cells, so exponential space ; 7 by 8 cells, so O(m * n) space | 3 | The table has one row and one column per prefix length plus the empty prefix. Time and space are both O(m * n).
```
```interview
How does the LCS table work and what does it cost? | The cell at row i and column j holds the LCS length of the first i letters of one string and the first j of the other. On a match I take the diagonal cell plus one, otherwise the larger of the cell above and the cell to the left. The table has m plus one rows and n plus one columns, so time and space are O(m * n). To return the string I walk back from the last cell and collect the matches.
Why is LCS different from the longest common substring? | A substring must occupy consecutive positions, while a subsequence may skip letters. In ABCDGH and AEDFHR the common substring is a single letter, but the subsequence ADH has length 3. So the substring version needs a different recurrence, one that resets on a mismatch.
My diff loses letters near the start of the strings. What do I check? | I check the backtracking loop and its bounds. The loop runs while either index is above zero, but it reads the letter at index minus one, so a side that reached zero must be walked down without indexing past the start. I also check that each step matches the rule used to fill the cell, moving left when the left cell equals the current one and up otherwise.
```
```resources
video | Longest Common Subsequence - Dynamic Programming - Leetcode 1143 | https://www.youtube.com/watch?v=Ua0GhsJSlWM | NeetCode | Fills the 2D DP table for two strings
article | Longest Common Subsequence | https://www.programiz.com/dsa/longest-common-subsequence | Programiz | Table-filling method with code
```

# algorithms/string/levenshtein-distance | learn
```quiz
How many edits turn kitten into sitting? | 2 ; 4 ; 3 ; 5 | 2 | Two substitutions (k to s, e to i) and one insertion (g) do it. The table shows no route with two edits.
What does the first row 0, 1, 2, 3 and so on represent? | The cost of one insertion per prefix letter ; It counts matches between the two words ; It is the length of the longer word ; It is the number of rows left to fill | 0 | The row is one word against the empty string, and each extra letter is one insertion. The first column works the same way for the other word.
When does a substitution cost nothing? | On matching letters, the cell above adds zero ; Never, a substitution always costs one ; On matching letters, the diagonal cell adds zero ; When both words have the same length | 2 | The diagonal step is the substitution. Its indicator is zero when the two letters are equal, so the cost is just the earlier diagonal value.
```
```interview
How does Levenshtein distance work and what does it cost? | I fill a table where each cell is the cheapest of three moves: delete a letter, insert a letter, or substitute one, with the substitution free when the letters match. The first row and column count insertions and deletions from the empty string. The table has one row per prefix of one word and one column per prefix of the other, so time and space are O(len a times len b). Two rows are enough when I only need the number.
Why not use LCS or Hamming distance for spelling suggestions? | Hamming distance only counts substitutions and needs two strings of equal length. LCS measures what the strings share, not how many edits separate them, so it treats a block insert as cheap. Levenshtein allows insert, delete and substitute, which matches what a typo actually looks like.
My edit distance is too high on words with repeated letters. What do I check? | I check the first row and first column. They must count one edit per letter from the empty string, not start from the first letters of the words. Then I check the index arithmetic, because the cell at row j and column i reads letters at i minus one and j minus one, and mixing those up adds edits that are not needed. A small pair like kitten and sitting, whose answer is 3, catches both mistakes.
```
```resources
video | Minimum Edit Distance Dynamic Programming | https://www.youtube.com/watch?v=We3YDTzNXEk | Tushar Roy - Coding Made Simple | Fills the edit distance table by hand
article | Levenshtein distance | https://en.wikipedia.org/wiki/Levenshtein_distance | Wikipedia | Definition, recursive formula and iterative matrix method
```

# algorithms/sets/knapsack-problem | replace
The knapsack problem picks items to fit a weight limit while getting the most value, and the 0/1 version takes each item whole or not at all. It is the standard entry to dynamic programming. Interviews use it for subset sum, partition and coin change.

## The idea

You have n items, each with a weight and a value, and a bag that holds at most W in total weight. Greedy fails on whole items: the best value per unit of weight can block a better combination. With capacity 10, item P weighs 6 and is worth 10, and item Q weighs 5 and is worth 8, greedy takes P for 10 while two items like Q (weight 5 and value 8 each) would give 16; only the fractional version, where items can be cut, is solved by greedy.

So try both choices per item and keep the better. With `best(i, w)` meaning the best value from the first i items with room w: skipping item i gives `best(i - 1, w)`; taking it, when it fits, gives `value[i] + best(i - 1, w - weight[i])`; the answer is the larger, and no items gives 0.

## Step by step

Three invented items with capacity 6: item 1 weighs 2 and is worth 3, item 2 weighs 3 and is worth 4, item 3 weighs 4 and is worth 5.

| Items allowed | w=0 | w=1 | w=2 | w=3 | w=4 | w=5 | w=6 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| none | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| item 1 | 0 | 0 | 3 | 3 | 3 | 3 | 3 |
| items 1 to 2 | 0 | 0 | 3 | 4 | 4 | 7 | 7 |
| items 1 to 3 | 0 | 0 | 3 | 4 | 5 | 7 | 8 |

One cell by hand: items 1 to 2 at w = 6 either skip item 2 for 3, or take it for 4 plus the best from item 1 at room 3, which is 3. Reading back from the 8: item 3 is in, 2 units of room remain, row 2 at w = 2 matches the row above so item 2 is out, and row 1 wins at w = 2 so item 1 is in.

Only the previous row is ever read, so one array of W + 1 cells replaces the table. The capacity loop must run downward, from W to the item's weight, so that `dp[w - weight]` still holds the value from the item before.

| After | dp of 0 to 6 |
| --- | --- |
| nothing | 0 0 0 0 0 0 0 |
| item 1 | 0 0 3 3 3 3 3 |
| item 2 | 0 0 3 4 4 7 7 |
| item 3 | 0 0 3 4 5 7 8 |

At item 2 and w = 6 the code reads `dp[3]`, which still holds 3 from item 1, because the pass runs downward and has not written below index 6 yet. Upward on item 1 (weight 2) would write `dp[2] = 3` first, read it at w = 4 for 6, then at w = 6 for 9: the same item counted three times, which is the unbounded problem.

```mermaid The best value for capacity 0 to 6: flat stretches where extra room changes nothing, steps where a better set of items fits
xychart-beta
  x-axis "capacity" [0, 1, 2, 3, 4, 5, 6]
  y-axis "best value" 0 --> 9
  line "best value" [0, 0, 3, 4, 5, 7, 8]
```

## Cost

Time is O(n * W), one step per item per capacity. Space is O(n * W) for the table and O(W) for one row. Both are pseudo-polynomial: the cost follows W, not the number of digits used to write it. 100 items with W = 1,000,000 (invented) means 100,000,000 cells, and W = 1,000,000,000 means 100 billion, with the same input size.

## In interviews

Variants: partition equal subset sum (the capacity is half the total and each value equals its weight), target sum (count ways, the same table with sums), last stone weight II (the subset closest to half), and coin change (unbounded, so the capacity loop runs upward). The unbounded version fills the same row upward so an item can repeat.

Edge cases: W = 0, an item heavier than W, repeated items, and a question that wants the chosen items, which needs the table. With a huge W and few items, meet in the middle over two halves instead.

## Common mistake

Looping the capacity upward in the one-row version. With item 1 alone (weight 2, value 3) and W = 6, the upward loop writes `dp[2] = 3`, reads it at w = 4 for 6, then reads that at w = 6 for 9, so one item is taken three times; the downward loop never reads a cell written in the same pass and gives 3, 3, 3. Also guard the read: when the item does not fit, `dp[w - weight]` is a negative index, which JavaScript turns into undefined and then NaN.

# algorithms/sets/knapsack-problem | learn
```quiz
What does the one-row knapsack table do if the capacity loop runs upward? | It takes each item at most once, but slower ; It skips items that are too heavy ; It returns the fractional optimum ; It may take the same item more than once | 3 | An upward loop reads cells this item already wrote, so the item can be added again and again.
With 3 items and capacity 6, how many table cells does the 0/1 recurrence fill? | About 18, one per item and capacity ; About 9, one per item plus capacity ; About 216, three choices per capacity ; About 2, one per item pair | 0 | The table has one cell per item and capacity pair, and each cell takes one step.
The weights are given in grams instead of kilograms, so W gets 1,000 times larger. What happens? | It stays the same, since the items did not change ; It grows 1,000 times, since the work follows W ; It grows by a factor of about 20 ; It shrinks, since fewer items fit | 1 | The cost is n times W, so scaling the unit of weight scales the run time.
```
```interview
What is the 0/1 knapsack recurrence, and what does each part mean? | best of i and w is the best value from the first i items with room w. The skip choice is the same table one row up at the same room. The take choice is the item's value plus the table one row up at room w minus its weight, and only when the item fits. The answer is the larger of the two, and a row of no items gives zeros. I write this recurrence first and only then pick the loop order.
Why is the one-row version filled downward, and when would you fill it upward? | Downward keeps the cell at w minus the weight pointing at the previous item, because smaller indices are written later in the pass. Upward would read a cell already updated with the current item, which allows the item to be used again. The upward loop is exactly right for the unbounded version, where repeat use is the point. So the direction of the loop decides which problem I am solving.
A checkout endpoint that solves knapsack with a capacity from a form field times out. What do you check? | I would log the capacity and the item count first, because the work is their product and a large capacity from a form field can explode it. If the capacity is huge but the values are small, I would index the table by value and track the smallest weight for each total value instead. If the item count is small, meet in the middle over two halves beats the table. As a last resort I would cap the capacity, return an approximate answer, and say in the response that it is approximate.
```
```resources
video | 0/1 Knapsack - Two Methods - Dynamic Programming | https://www.youtube.com/watch?v=nLmhmB6NzcM | Abdul Bari | Builds the 0/1 knapsack table and traces back the chosen items
article | Knapsack problem | https://en.wikipedia.org/wiki/Knapsack_problem | Wikipedia | Defines the variants and the dynamic programming solution
```

# foundations/bitmask-dp | learn
```quiz
How many distinct masks does a bitmask DP over n items have? | n squared ; 2 times n ; 2 to the n ; n times 2 | 2 | Every item is either in or out, so the count doubles with each item added.
A table of mask and last pairs for n = 20 holds about how many cells? | About 21 million ; About 2 million ; About 1 million ; About 100 thousand | 0 | There are 1,048,576 masks and 20 possible last items, so about 21 million cells.
The best route visits every city and stops at city 2. What is missing from the answer? | The trip back to the starting city ; The cost of the first edge taken ; The index of the last city ; The number of cities visited | 0 | The state means you are standing at city 2, so the return leg has to be added before comparing.
```
```interview
What is the state in bitmask DP | The state is a mask together with a last item. The mask records which items I have used, one bit each, and last records where I am standing, because the cost of the next move depends on it. From a state I try every unused item, add the cost of the move and write the result into the larger mask. The table is manageable because there are only 2 to the n masks, which is why the technique stops at about twenty items.
When would you use a heap or sorting instead of bitmask DP | If I only need the k best or k nearest items, a size k heap costs O of n log k and never has to remember a subset, so it wins easily over 2 to the n. I reach for bitmask DP only when the order of the items matters and I need a total over all of them, as in travelling salesman. With twenty items the table is about 21 million cells and that is fine, while twenty five gives 838 million and that is not. So the constraint on n printed in the problem is what decides it for me.
My travelling salesman answer is 5 but the real tour costs 6, why | The state only says I am standing at a city with every city visited, so the table stops before the trip home. Taking the minimum over the last city returns a tour that ends wherever it is cheapest and never returns to the start. I fix it by adding the distance from that last city back to city 0 before I compare. In my trace the cheapest cell is 5 at city 2, and the leg home costs 1, which is exactly the missing 6.
```
```resources
video | The Travelling Salesman Problem: Dynamic Programming | https://www.youtube.com/watch?v=QukpHtZMAtM | Kartik Arora | Bitmask dynamic programming applied to the travelling salesman problem
video | Traveling Salesperson Problem and the Held-Karp Dynamic Programming Algorithm | https://www.youtube.com/watch?v=GIF6f0XMIbk | Algorithms Lab | Subset DP state, recurrence and O(2^n n^2) analysis
article | Held-Karp algorithm | https://en.wikipedia.org/wiki/Held%E2%80%93Karp_algorithm | Wikipedia | Subset-based dynamic program for TSP
```

# foundations/interval-dp | learn
```quiz
Why choose the last balloon to burst instead of the first? | The first balloon is always the smallest ; The ends are fixed, so the halves split ; Bursting last always costs fewer coins ; The bursting order does not matter | 1 | With k last, its neighbours are the stretch ends, and the two sides solve independently.
A cell for a stretch of length 3 reads cells of length 2. In what order do you fill the table? | By decreasing stretch length ; By increasing start index ; By increasing stretch length ; By increasing end index alone | 2 | Every cell must read shorter stretches that are already final, so length is the outer loop.
For balloons 3, 1 and 5, what does the finished table report? | 35 coins ; 30 coins ; 33 coins ; 15 coins | 0 | Burst the 1 for 15, the 3 for 15 and the 5 for 5, which totals 35.
```
```interview
Why does bursting the last balloon split the problem | If I pick k as the last balloon in a stretch, then when it finally bursts its neighbours are the two ends i and j, because nothing else is left standing. That fixes the coins from that burst as the product of the three values. The balloons left of k were only ever affected by i and k, and the ones right of k only by k and j, so the two halves never interact and I add their answers. That independence is what makes the interval recurrence valid, and it is why the first-balloon direction does not work.
Interval DP costs n cubed, when is that too slow | With a few hundred elements it is fine, since 500 elements give about 125 million split checks, but I would not write it for a few thousand. The tradeoff is against a greedy or a differently shaped DP, and I compare the stated constraint to the cube before choosing. If the problem really needs every split point then the cube is the price, and the only saving comes from tighter loop bounds and a flat array, not from a different order.
My burst balloons table gives an answer that is too small, what do I check first | I check the fill order, because a cell for a stretch of length L reads cells for shorter stretches. If the loops run over the left index and then the right index, one of those reads lands on a longer stretch that is still at its starting value. The symptom is a plausible but too small answer, and inputs with three balloons often still pass. I print the table and look for a cell that is smaller than a cell inside it, which cannot happen when the order is right.
```
```resources
video | 4.3 Matrix Chain Multiplication - Dynamic Programming | https://www.youtube.com/watch?v=prx1psByp7U | Abdul Bari | Table-filling over intervals with the matrix chain recurrence
video | DP 51. Burst Balloons - Partition DP | https://www.youtube.com/watch?v=Yz4LlDSlkns | take U forward | Interval DP on burst balloons, choosing the last balloon in a range
article | Matrix chain multiplication | https://en.wikipedia.org/wiki/Matrix_chain_multiplication | Wikipedia | Dynamic programming solution over subchains
```
