# algorithms/string/palindrome | before Code
Two pointers start at the ends and move toward the middle, so only half the string is compared. A trace on `racecar`, a palindrome:

| left | right | Characters | Result |
| --- | --- | --- | --- |
| 0 | 6 | `r` and `r` | Equal, move both inward |
| 1 | 5 | `a` and `a` | Equal, move both inward |
| 2 | 4 | `c` and `c` | Equal, move both inward |
| 3 | 3 | Pointers met or crossed | Return true |

And on `polo`, which fails at the first comparison:

| left | right | Characters | Result |
| --- | --- | --- | --- |
| 0 | 3 | `p` and `o` | Different, return false |

# algorithms/string/palindrome | after Code
The reference below is about checking whether a number reads the same backwards, which is a related but different problem. For strings, the two-pointer code above is the standard approach: Wikipedia's [Palindrome](https://en.wikipedia.org/wiki/Palindrome) page covers the definition.

This version compares characters exactly. `"Madam"` returns `false` because `M` and `m` differ, and a phrase with spaces or commas such as `"never odd or even"` returns `false` too. To check phrases, lowercase the string and remove everything that is not a letter or digit first, then run the same loop.

# algorithms/sets/maximum-subarray | after Solutions
A note on the Divide and Conquer solution: despite its name, it does not cut the array in half. At each element it chooses to start or extend a subarray here, or skip the element, and it returns only the best sum (not the subarray). The textbook divide and conquer, which splits at the middle and combines the best left, right and crossing sums, takes O(n log n). The Dynamic Programming solution is the one known as Kadane's algorithm, a name worth searching for.

# algorithms/sets/maximum-subarray | after Example
A trace of `dpMaximumSubarray` on the example array. The running sum is reset to 0 whenever it goes negative, because a negative prefix can only hurt any subarray that continues after it. One pass finds the answer, `4, -1, 2, 1` with sum 6, while the brute force looks at all 45 subarrays of these 9 numbers.

| i | Number | Running sum after (reset included) | Best sum so far | Best window (indexes) | Note |
| --- | --- | --- | --- | --- | --- |
| 0 | -2 | 0 | -2 | 0 to 0 | New best, then sum below 0 so reset |
| 1 | 1 | 1 | 1 | 1 to 1 | New best |
| 2 | -3 | 0 | 1 | 1 to 1 | Sum below 0, reset |
| 3 | 4 | 4 | 4 | 3 to 3 | New best |
| 4 | -1 | 3 | 4 | 3 to 3 | - |
| 5 | 2 | 5 | 5 | 3 to 5 | New best |
| 6 | 1 | 6 | 6 | 3 to 6 | New best |
| 7 | -5 | 1 | 6 | 3 to 6 | - |
| 8 | 4 | 5 | 6 | 3 to 6 | - |

If every number is negative, such as `-2, -1`, the answer is the single largest number, `-1`. The code still finds it because it records a new best before it resets the running sum.

# algorithms/uncategorized/best-time-to-buy-sell-stocks | after Task Description
This is the version where you may trade as many times as you like. The well-known variant that allows only one buy and one sell gives 5 on the first example (buy at 1, sell at 6), not 7. Check which version a problem asks for before reusing a solution.

# algorithms/uncategorized/best-time-to-buy-sell-stocks | before Peak Valley Approach `O(n)`
One detail the shortened formulas above hide: the rest of the days is not the same problem each time. After you buy, the next action must be a sell, and after you sell, the next must be a buy. The code tracks this with a `buy` flag that flips whenever you act, and the formula is really `profit(days left, buy or sell)`.

The divide and conquer approach branches twice per day, so the number of calls doubles with every extra price. Calls counted by running that code (the 20-price row matches the lesson's figure of about 2 million):

| Number of prices | Recursive calls | Steps for the one-pass approaches (peak valley, accumulator) |
| --- | --- | --- |
| 5 | 63 | 5 |
| 10 | 2,047 | 10 |
| 15 | 65,535 | 15 |
| 20 | 2,097,151 | 20 |

# algorithms/uncategorized/best-time-to-buy-sell-stocks | before Code
A trace of the accumulator approach on `[7, 1, 5, 3, 6, 4]`, the first example, one step per pair of neighbouring days. Every day-to-day rise is added to the profit and every fall adds nothing, so the total is 4 + 3 = 7, the same as buying at each valley and selling at each peak.

| Step | Price change | Gain added | Profit so far |
| --- | --- | --- | --- |
| 1 | 7 to 1 | 0 | 0 |
| 2 | 1 to 5 | 4 | 4 |
| 3 | 5 to 3 | 0 | 4 |
| 4 | 3 to 6 | 3 | 7 |
| 5 | 6 to 4 | 0 | 7 |

The dynamic programming code (`dpBestTimeToBuySellStocks.js`) keeps two numbers after each day. `lastBuy` is the most money you can have while holding a share (so it starts negative, the price you paid). `lastSold` is the most money you can have while holding nothing. Each new price updates both: to hold, either keep holding or buy with the money you had (`lastSold - price`); to be empty, either stay empty or sell the share you held (`lastBuy + price`). Trace on `[7, 1, 5, 3, 6, 4]`:

| Day | Price | lastBuy | lastSold |
| --- | --- | --- | --- |
| 0 | 7 | -7 | 0 |
| 1 | 1 | -1 | 0 |
| 2 | 5 | -1 | 4 |
| 3 | 3 | 1 | 4 |
| 4 | 6 | 1 | 7 |
| 5 | 4 | 3 | 7 |

The answer is the final `lastSold`, 7, the same as the other approaches.

# algorithms/uncategorized/jump-game | after Code
A small note on `dpTopDownJumpGame.js`: the line that is meant to mark the last cell good uses `cellsGoodness.length - 1`, which is -1 at that point because the table is still empty. It does not mark the last cell. The function is still correct because reaching the last index returns `true` before the table is read. In your own version, write `currentCellsGoodness[numbers.length - 1] = true`.

# algorithms/uncategorized/jump-game | before Code
Why `[3, 2, 1, 0, 4]` fails: every path from index 0 lands on index 3, whose jump length is 0.

```mermaid Jump Game for [3, 2, 1, 0, 4]: every route ends at index 3 and nothing reaches the last index
flowchart TD
  I0[index 0 jump 3] --> I1[index 1 jump 2]
  I0 --> I2[index 2 jump 1]
  I0 --> I3[index 3 jump 0]
  I1 --> I2
  I1 --> I3
  I2 --> I3
  I3 -.->|no move| I4[index 4 last]
  class I3 bad
  class I4 warn
```

The greedy code scans from the right and tracks the leftmost good index, the one that can reach the last index. An index becomes the new leftmost good one when `index + jump` reaches the current one. Trace for `[2, 3, 1, 1, 4]`, which succeeds because index 0 ends up good:

| Index | Jump | Farthest reach | Reaches the leftmost good index? | Leftmost good index after |
| --- | --- | --- | --- | --- |
| start | - | - | - | 4 |
| 3 | 1 | 4 | Yes, reach 4 is at least 4 | 3 |
| 2 | 1 | 3 | Yes, reach 3 is at least 3 | 2 |
| 1 | 3 | 4 | Yes, reach 4 is at least 2 | 1 |
| 0 | 2 | 2 | Yes, reach 2 is at least 1 | 0 |

Trace for `[3, 2, 1, 0, 4]`, which fails because the leftmost good index stays at 4:

| Index | Jump | Farthest reach | Reaches the leftmost good index? | Leftmost good index after |
| --- | --- | --- | --- | --- |
| start | - | - | - | 4 |
| 3 | 0 | 3 | No, 3 falls short of 4 | 4 |
| 2 | 1 | 3 | No, 3 falls short of 4 | 4 |
| 1 | 2 | 3 | No, 3 falls short of 4 | 4 |
| 0 | 3 | 3 | No, 3 falls short of 4 | 4 |

# algorithms/uncategorized/rain-terraces | before Examples
The picture for this problem, drawn as text. Each `#` is a bar and each `~` is water. For `[3, 0, 0, 2, 0, 4]`, rain fills every gap up to level 3, the lower of the tallest bars on either side, and the bar of height 4 on the right keeps it in:

```
level 4:  . . . . . #
level 3:  # ~ ~ ~ ~ #
level 2:  # ~ ~ # ~ #
level 1:  # ~ ~ # ~ #
index:    0 1 2 3 4 5
```

Counting the `~` cells gives 4 + 3 + 3 = 10 units of water.

# algorithms/uncategorized/rain-terraces | before Code
The dynamic programming approach on `[3, 0, 0, 2, 0, 4]`. Water above a bar rises to the lower of the tallest bars on its two sides (the boundary) and is that boundary minus the bar's own height. Precomputing both maximum arrays turns the two inner loops of the brute force into table lookups.

| Index | Height | Tallest from left (itself included) | Tallest from right (itself included) | Boundary (the lower one) | Water held |
| --- | --- | --- | --- | --- | --- |
| 0 | 3 | 3 | 4 | 3 | 0 |
| 1 | 0 | 3 | 4 | 3 | 3 |
| 2 | 0 | 3 | 4 | 3 | 3 |
| 3 | 2 | 3 | 4 | 3 | 1 |
| 4 | 0 | 3 | 4 | 3 | 3 |
| 5 | 4 | 4 | 4 | 4 | 0 |
| Total |  |  |  |  | 10 |

The total of 10 matches the lesson's second example.

In the code, `leftMaxLevels[i]` is the `left_max` array and `rightMaxLevels[i]` is the `right_max` array. The formula above writes the same two arrays as `max_left[i]` and `max_right[i]`, and the table calls them the tallest bar from the left and from the right.

# algorithms/uncategorized/square-matrix-rotation | after Algorithm
The picture above is a transpose, not a top-right/bottom-left reflection. A transpose swaps each cell with its mirror across the diagonal that runs from the top-left corner to the bottom-right corner, so the top row `A B C` becomes the left column, with A at the top. A true top-right/bottom-left reflection would put the row in the right column in reverse order (C on top), which is not what the picture shows. The code does the same thing as the picture: transpose, then reverse each row (flip it left to right), which sends the left column to the right column, A still on top. That is a clockwise quarter turn. The comment in the code below calls the first step a "top-right/bottom-left" reflection, but its swaps are across the top-left to bottom-right diagonal. Trust the swaps, not the comment.

There are two recipes, and both use the same "flip each row left to right" move (reverse every row). Recipe A: transpose, then flip each row left to right. Recipe B: flip each row left to right, then reflect across the anti-diagonal (the line from the top-right corner to the bottom-left corner). Flipping top to bottom instead gives a counter-clockwise turn, so the direction of the flip matters. In the list above, read "vertically" and "horizontally" as this left-to-right flip.

# algorithms/uncategorized/square-matrix-rotation | before Code
The code rotates by two in-place steps, the second option the lesson names (diagonal top-left to bottom-right, then horizontal): swap each cell with its mirror across the main diagonal (a transpose), then reverse every row. Applied to the first example, the result is the rotated matrix from the lesson.

| Stage | Row 0 | Row 1 | Row 2 |
| --- | --- | --- | --- |
| Start | `1 2 3` | `4 5 6` | `7 8 9` |
| After the diagonal swaps | `1 4 7` | `2 5 8` | `3 6 9` |
| After reversing each row | `7 4 1` | `8 5 2` | `9 6 3` |

Follow the value 1: it starts at row 0, column 0, stays there through the transpose, and the row reversal moves it to row 0, column 2, the top-right corner, which is where a clockwise turn sends the top-left corner.

# algorithms/math/pascal-triangle | before Code
The O(n) method builds row 5 from left to right, each entry from the one before it using `C(n, i) = C(n, i - 1) times (n - i + 1) / i`. The row starts with 1, and the result is the row 1, 5, 10, 10, 5, 1.

| i | Previous entry | Multiplier (n - i + 1) / i | Previous times the top part | Entry C(5, i) |
| --- | --- | --- | --- | --- |
| 1 | 1 | 5 / 1 | 5 | 5 |
| 2 | 5 | 4 / 2 | 20 | 10 |
| 3 | 10 | 3 / 3 | 30 | 10 |
| 4 | 10 | 2 / 4 | 20 | 5 |
| 5 | 5 | 1 / 5 | 5 | 1 |

Row 5 is the sixth row of the triangle. Adding neighbours of row 4 (`1 4 6 4 1`) gives the same numbers, which is what the recursive version in the code tab does.

Each function returns just one row: `pascalTriangle(5)` gives `[1, 5, 10, 10, 5, 1]`. The O(n) method needs no earlier rows, while the recursive method builds every row above it, so it costs about `n * n / 2` additions for row `n`.

# algorithms/uncategorized/rain-terraces | after Examples
In Example #2 the water does not stop at height 2. The tallest bar on the left is 3 and the tallest on the right is 4, so every gap fills to level 3, the lower of the two. That gives 3 units over each of the two zero bars at indexes 1 and 2 (6 in all), 1 unit above the bar of height 2 (it is 2 tall and the water is 3 high), and 3 units over the zero bar at index 4. The bar of height 4 is what holds the water in on the right. So read "3*2 units" below as depth 3 times width 2.

# algorithms/uncategorized/rain-terraces | after Code
### Approach 3: two pointers, O(1) extra space
Put one pointer at each end and track the tallest bar seen so far from each side. Always move the pointer on the shorter end: that side's water level is fixed by its own tallest bar, because the other side is guaranteed to have something at least as tall. For `[3, 0, 0, 2, 0, 4]` the left pointer walks index 0 to 4 against a left max of 3 and adds 0 + 3 + 3 + 1 + 3 = 10 while the right pointer stays on the 4. Time is `O(n)` and extra space is `O(1)`. A stack version walks left to right and pops a bar whenever a taller one arrives, adding the water above the popped bar.

# algorithms/uncategorized/square-matrix-rotation | after Code
Both loops visit each cell once, so the time is `O(n^2)` for an `n x n` matrix, and only a couple of temporary values are used, so the extra space is `O(1)`. The `slice()` at the top copies just the list of rows, not the rows themselves, so the input matrix's rows really are rotated in place.

# algorithms/math/pascal-triangle | after Formula
In words: `C(n, k)` is the entry in row `n` at position `k` (both counted from 0), and it counts the ways to pick `k` items out of `n`. The formula is `C(n, k) = n! / (k! * (n - k)!)`, where `n!` ("n factorial") means `n * (n - 1) * ... * 1`. For example `C(4, 2) = 4! / (2! * 2!) = 24 / 4 = 6`, the middle entry of the row `1 4 6 4 1`. Below, `lineNumber` is the row number `n` and `i` is the position `k`.

# algorithms/math/pascal-triangle | after Code
In the recursive version, ignore the comment that says the first and last entries are skipped. The loop does compute them: the first entry is `0 + previous[0]` and the last is `previous[last] + 0`, which is the "blank entries count as 0" rule from the top of the page.

# algorithms/string/palindrome | learn
```quiz
Why is the middle character left out of the loop that runs while left < right? | It would compare the same index with itself ; It never exists in an odd string ; It is always a space character ; It was checked before the loop started | 0 | Once the pointers meet there is no second character to compare against, so the check cannot fail.
What does the exact comparison version return for "never odd or even"? | true, since the letters read the same ; false, because of the spaces ; false, because of the capitals ; true, once spaces are stripped | 1 | The loop compares raw characters, so a space breaks the match before the letters are considered.
What is the time cost of the two pointer check on a string of n characters? | O(1), one comparison ; O(log n), from halving each step ; O(n), from walking half the string ; O(n^2), from comparing every pair | 2 | Both pointers move inward, so about n/2 comparisons happen, which is still O(n). Nested loops would be needed for quadratic time.
```
```interview
How does the two pointer check decide that a string is a palindrome, and what does it cost? | I put one pointer at each end and compare the characters they hold. If they differ, the answer is false straight away, so many non-palindromes stop at the first step. Otherwise I move both pointers inward until they meet or cross. Each character is read at most once, so the time is O(n) and the extra space is O(1).
Why compare from the outside in instead of reversing the string and comparing the two strings? | Reversing builds a second string of n characters, which is O(n) extra memory. The two pointer walk needs no copy and still reads the input once. It can also stop at the first mismatch instead of building anything. For a large input the copy is the part that hurts.
A palindrome check passes its unit tests but rejects real user phrases. What do I check? | I check normalization first, because the loop compares exact characters. A phrase like never odd or even fails on the spaces, so I lowercase it and drop everything that is not a letter or digit. A capital at the start fails too, as Madam shows. Then I keep fixtures with the raw user strings so the rule stays visible.
```
```resources
video | Valid Palindrome - Leetcode 125 - Python | https://www.youtube.com/watch?v=jJXJ16kPFWg | NeetCode | Two-pointer palindrome check
article | Palindrome | https://en.wikipedia.org/wiki/Palindrome | Wikipedia | Definition and examples of palindromes
```

# algorithms/sets/maximum-subarray | learn
```quiz
Why is the running sum reset to 0 once it drops below zero? | To keep the sum inside the integer range ; To skip the element that caused it ; To mark the index as invalid ; A negative prefix only lowers any sum that continues | 3 | Any subarray that starts after a negative prefix does better without it, so dropping the prefix never loses the best answer.
For the array -2, -1, what does the single pass return? | 0, since there is no positive sum ; -1, the largest single number ; -2, the first element ; -3, the sum of both numbers | 1 | A new best is recorded before the reset, so the largest negative number survives as the answer.
Why is the one pass scan O(n) while brute force is O(n^2)? | It sorts the array before the scan ; It caches every subarray sum ; It reads each element once and keeps two numbers ; It splits the array in half each step | 2 | Brute force tries every start and end pair. The scan adds each element once and drops a negative prefix, so it does constant work per element.
```
```interview
How does the one pass maximum subarray scan work, and what does it cost? | I keep a running sum and a best sum. I add each number to the running sum, record it if it beats the best, and reset it to 0 when it goes below zero. The reset is safe because a negative prefix can only hurt a subarray that continues after it. One pass means O(n) time and O(1) extra space.
Why use the one pass scan rather than the textbook divide and conquer split? | The split version takes O(n log n) time because it has to combine the best answer across the middle at every level. The one pass scan is O(n) and keeps only two numbers. The split version has one real advantage, since its two halves can run in parallel on separate cores. For a single thread the one pass is simpler and faster.
An endpoint returns 0 for an array where every number is negative. What do I check? | I check the starting value of the best sum. If it starts at 0, then 0 wins over every negative number and the answer is wrong. It has to start at negative infinity or at the first element. I also check that a new best is recorded before the reset, which is what keeps -1 for the array -2, -1.
```
```resources
video | Maximum Subarray - Amazon Coding Interview Question - Leetcode 53 - Python | https://www.youtube.com/watch?v=5WZl3MMT0Eg | NeetCode | Kadane style linear solution
article | Maximum subarray problem | https://en.wikipedia.org/wiki/Maximum_subarray_problem | Wikipedia | Problem statement and Kadane's algorithm
```

# algorithms/uncategorized/best-time-to-buy-sell-stocks | learn
```quiz
For prices 7, 1, 5, 3, 6, 4 with unlimited trades, what is the best profit? | 7, by banking each rise ; 5, from one buy and one sell ; 4, from the biggest single jump ; 8, by holding through every day | 0 | Buying at 1 and selling at 5 gives 4, then buying at 3 and selling at 6 gives 3, for 7 in total.
Why does adding every rise give the same total as buying each valley and selling each peak? | Because falls cancel out the rises exactly ; Because you may hold several shares at once ; Because each rise is profit you can bank on the way up ; Because the prices are first sorted | 2 | A peak to valley gap is the sum of the daily rises inside it. Falls contribute nothing, so the sum of all rises is the best total.
If only one trade were allowed, what would the first example give instead of 7? | 3, from buying at 3 and selling at 6 ; 5, from buying at 1 and selling at 6 ; 4, from buying at 1 and selling at 5 ; 7, since the answer cannot change | 1 | One trade must buy once and sell later. Buying at 1 and selling at 6 is the largest single gap in that array.
```
```interview
How does the accumulator approach find the best profit when any number of trades is allowed, and what does it cost? | I walk the prices once and add the rise from yesterday to today whenever the price went up. A fall adds nothing, so this is the same as buying at each valley and selling at each peak. The sum of the rises is the best possible profit. It is one pass, so O(n) time and O(1) extra space.
Why keep the two number dynamic programming version when the accumulator is shorter? | The accumulator only works when trades are unlimited. The dynamic programming version tracks the best money held as a share and the best money held as cash after each day. Adding a fee, a cooldown, or a limit of one trade is then one extra line. Both cost O(n) time and O(1) space, so the choice is about which version I may need to change later.
A report shows more profit than any single buy and sell in the price series. What do I check? | I check which version of the problem the code solves. The accumulator allows many trades, so 7, 1, 5, 3, 6, 4 gives 7 while one trade gives 5. I also check that no sell happens before its buy and that the same rise is not counted twice. Reading the example array against the trace table settles which version I have.
```
```resources
video | Sliding Window: Best Time to Buy and Sell Stock - Leetcode 121 - Python | https://www.youtube.com/watch?v=1pkOgXD63yU | NeetCode | One pass solution tracking the lowest price
article | Stock Buy and Sell - Max one Transaction Allowed | https://www.geeksforgeeks.org/best-time-to-buy-and-sell-stock/ | GeeksforGeeks | Brute force and one pass approaches with code
```

# algorithms/uncategorized/jump-game | learn
```quiz
Why does the greedy pass walk from the right and keep only the leftmost good index? | Because the array is sorted from left to right ; Because jumps only go right, so one good index is enough ; Because the longest jump is always at the end ; Because it must count the fewest jumps | 1 | Only one good position to the right is needed, and the nearest one is the easiest to reach, so the others can be ignored.
What makes the backtracking version exponential? | It sorts the array once per jump ; It copies the array at every call ; It stores a table of size 2 to the n ; There are up to 2 to the n jump patterns to try | 3 | Each position can jump to several others, so the number of paths grows like 2 to the n before any memo table exists.
For 3, 2, 1, 0, 4, why is the answer false? | Every path lands on index 3, whose jump is 0 ; The array contains a zero somewhere ; The last value 4 is out of range ; The first jump of 3 overshoots the end | 0 | Index 3 is the only place a jump from 0, 1 or 2 can end, and its jump length is 0, so nothing reaches the last index.
```
```interview
How does the greedy jump game check work, and what does it cost? | I start with the last index marked as good. I walk the array from right to left and ask whether the current index can reach that good index. If it can, it becomes the new leftmost good index. At the end I only need to know whether index 0 is good. That is one pass, so O(n) time and O(1) extra space.
Why is the greedy pass enough when the dynamic programming version keeps a whole table? | From any position there can be several good indexes to its right. The greedy pass only needs the leftmost one, since it is the easiest to reach. Keeping that single index removes the table and the inner search for a good neighbour. The answer is the same with O(1) memory instead of O(n).
A jump game check says false for an array that can clearly be crossed. What do I check? | I check the comparison that decides whether an index is good, because an off by one error there flips the answer. It should be index plus jump is at least the leftmost good index, not strictly greater. I also check that the loop runs from right to left and ends at index 0. A test with a single element and with 1, 0 catches both.
```
```resources
video | Jump Game - Greedy - Leetcode 55 | https://www.youtube.com/watch?v=Yan0cv2cLy8 | NeetCode | Greedy solution walking back from the goal
article | LeetCode 55 Jump Game Solution and Explanation | https://neetcode.io/solutions/jump-game | NeetCode | Written solution with approaches
```

# algorithms/uncategorized/rain-terraces | learn
```quiz
A bar of height 2 has a tallest left bar of 3 and a tallest right bar of 4. How much water sits above it? | 0 units ; 2 units ; 1 unit ; 3 units | 2 | Water rises to the lower of the two side maxima, which is 3, and the bar itself is 2 tall, leaving 1 unit.
What does the dynamic programming version precompute? | The prefix sums of the heights ; The indexes of the tallest bars ; The water above each bar twice ; The tallest bar on each side of every index | 3 | Two passes build the tallest bar to the left and to the right of each index, so the per bar answer becomes a table lookup.
Why does the two pointer version need only constant extra space? | It stores one array of prefix maxima ; It keeps a stack of pending bars ; It moves the shorter side and keeps two maxima ; It reuses the input array as a table | 2 | The pointer on the shorter side has its water level fixed by its own tallest bar, so two running values are enough.
```
```interview
How does the dynamic programming solution work, and what does it cost? | For each index I need the tallest bar to its left and the tallest bar to its right. Two passes build those two arrays, one from each side. Then the water above a bar is the lower of the two maxima minus the bar height. That is O(n) time and O(n) extra space for the two arrays.
Why use the two pointer version instead of the two arrays? | The arrays hold n numbers each, which is O(n) memory on top of the input. The two pointer version keeps two maxima and moves the pointer on the shorter side, so its extra space is O(1). The time stays O(n). The array version is easier to explain, so I would still keep it as the reference in tests.
A trapped water total is too high on a real elevation array. What do I check? | I check the formula, since a bar can never hold a negative amount. Water is the lower side maximum minus the bar height, and a bar taller than both sides holds none. I also check the ends of the array, where there is no wall on one side. A test on 3, 0, 0, 2, 0, 4 with an expected 10 catches most of these.
```
```resources
video | Trapping Rain Water - Google Interview Question - Leetcode 42 | https://www.youtube.com/watch?v=ZI2z5pq0TqA | NeetCode | Two-pointer solution to trapping rain water
article | Trapping Rain Water | https://www.geeksforgeeks.org/trapping-rain-water/ | GeeksforGeeks | Several approaches with code and complexity
```

# algorithms/uncategorized/square-matrix-rotation | learn
```quiz
Which two steps rotate an n by n matrix 90 degrees clockwise in place? | Transpose, then reverse each row ; Reverse each row, then transpose ; Reverse the column order, then transpose ; Sort each row, then reverse each row | 0 | The diagonal swap moves rows into columns, and reversing each row then puts the first column on the right, which is clockwise.
Why does the transpose loop start its inner index at rowIndex + 1? | To skip the last column of every row ; To skip the diagonal and swap each pair once ; To walk only the first row of the matrix ; To avoid the first and last rows | 1 | Swapping above and below the diagonal would undo the work, so the loop stays on one side and leaves the diagonal alone.
What extra space does the in place rotation use for an n by n matrix? | O(n^2), one copied matrix ; O(n), one row at a time ; O(1), a few temporary values ; O(log n), from the loop counters | 2 | The swaps need one temporary cell each, so the extra space does not grow with the matrix size.
```
```interview
How do you rotate a square matrix 90 degrees in place, and what does it cost? | I do it in two moves. First I swap each cell with its mirror across the main diagonal, which is a transpose. Then I reverse each row from left to right. Every cell is touched a constant number of times, so the time is O(n^2) for an n by n matrix and the extra space is O(1).
Why rotate in place instead of writing into a new matrix? | Writing into a new matrix is simpler to get right, but it needs another n^2 cells. The in place version needs only a few temporary values, which matters for a large image. It also keeps the same buffers, so a caller holding a reference sees the rotation. The price is that the two step recipe is easier to get wrong.
The rotated image comes out as a counter-clockwise turn. What do I check? | I check the order and direction of the two steps. Transpose then reverse each row gives clockwise, while transposing then reversing the row order gives the other direction. I also check that the second loop reverses each row rather than the list of rows. A 3 by 3 test with the values 1 to 9 shows the direction at a glance.
```
```resources
video | Rotate Image - Matrix - Leetcode 48 | https://www.youtube.com/watch?v=fMSJSS7eO1w | NeetCode | In place rotation of a square matrix
article | Rotate a matrix by 90 degree in clockwise direction without using any extra space | https://www.geeksforgeeks.org/rotate-a-matrix-by-90-degree-in-clockwise-direction-without-using-any-extra-space/ | GeeksforGeeks | In place rotation approaches with code
```

# algorithms/math/pascal-triangle | learn
```quiz
What is C(5, 2), the entry in row 5 at position 2? | 10 ; 5 ; 20 ; 15 | 0 | C(5, 2) is 120 over 2 times 6, which is 10, and it is the middle entry of the row 1, 5, 10, 10, 5, 1.
Why does the row builder multiply by (n - i + 1) / i instead of using factorials? | It sorts the row before multiplying ; It needs only even values of n ; It avoids huge factorials and keeps one value ; It uses floats instead of integers | 2 | Each entry is built from the one before it, so no factorial is ever formed and every intermediate number stays the size of the answer.
How many entries does row n of the triangle hold? | n entries ; n + 1 entries ; 2n entries ; n squared entries | 1 | Row 0 holds one entry, 1, and each row adds one more, so row n has n + 1 entries.
```
```interview
How do you build one row of Pascal's triangle in O(n), and what does the recurrence do? | Every row starts with 1. Each next entry comes from the one before it, multiplied by n minus i plus 1 and divided by i. So I never compute a factorial, I just carry the last value forward. For row 5 that gives 1, 5, 10, 10, 5, 1 in one pass.
Why build each row from the previous row instead of using the closed formula? | The closed formula needs n factorial divided by two other factorials, and those numbers get huge fast. Carrying one value forward keeps every intermediate number at the size of the final answer. It also costs one pass instead of one pass per entry. The recursive builder that adds neighbours costs about n squared over 2 additions for row n.
Row values come out wrong for large n in JavaScript. What do I check? | I check the size of the numbers. JavaScript numbers hold integers exactly only up to 2 to the 53, so large binomial coefficients lose precision. I would switch to BigInt and keep the division whole at each step. A test that compares a middle entry of a large row against a BigInt value shows where it breaks.
```
```resources
video | Pascal's Triangle - Leetcode 118 - Python | https://www.youtube.com/watch?v=nPVEaB3AjUM | NeetCode | Builds each row from the previous row
article | Pascal's triangle | https://en.wikipedia.org/wiki/Pascal%27s_triangle | Wikipedia | Construction rule and properties of the triangle
```
