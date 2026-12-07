# algorithms/math/factorial | after Overview
Why is `0!` equal to `1`? Multiplying no numbers at all gives `1`, the same way adding no numbers gives `0`. It also keeps the pattern `n! = n * (n - 1)!` working: `1! = 1 * 0!` only holds if `0! = 1`. The code below returns `1` for `0` for the same reason.

```mermaid Factorial against doubling: n! passes 2^n at n = 4 and is more than 150 times larger by n = 8
xychart-beta
  x-axis "n" [1, 2, 3, 4, 5, 6, 7, 8]
  y-axis "value" 0 --> 40320
  line "n!" [1, 2, 6, 24, 120, 720, 5040, 40320]
  line "2^n" [2, 4, 8, 16, 32, 64, 128, 256]
```

# algorithms/math/factorial | before Code
The recursive version waits on a chain of calls, then multiplies on the way back. Trace of `factorialRecursive(4)`:

| Step | Call | What happens |
| --- | --- | --- |
| 1 | factorialRecursive(4) | 4 > 1, so it must compute 4 * factorialRecursive(3) and waits |
| 2 | factorialRecursive(3) | 3 > 1, so it must compute 3 * factorialRecursive(2) and waits |
| 3 | factorialRecursive(2) | 2 > 1, so it must compute 2 * factorialRecursive(1) and waits |
| 4 | factorialRecursive(1) | n is not above 1, so it returns 1 (base case) |
| 5 | factorialRecursive(2) | gets 1 back and returns 2 * 1 = 2 |
| 6 | factorialRecursive(3) | gets 2 back and returns 3 * 2 = 6 |
| 7 | factorialRecursive(4) | gets 6 back and returns 4 * 6 = 24 |

# algorithms/uncategorized/recursive-staircase | after The Problem
The last step is either a 1-step or a 2-step, so the ways to reach stair n are the ways to reach n - 1 plus the ways to reach n - 2.

| Stairs n | Ways | How it is built |
| --- | --- | --- |
| 1 | 1 | base case |
| 2 | 2 | base case |
| 3 | 3 | ways(2) + ways(1) = 2 + 1 |
| 4 | 5 | ways(3) + ways(2) = 3 + 2 |
| 5 | 8 | ways(4) + ways(3) = 5 + 3 |
| 6 | 13 | ways(5) + ways(4) = 8 + 5 |

These are the Fibonacci numbers, shifted by one.

Two terms come up in the list of solutions below. Memoization means saving each answer the first time you compute it, so the next request for the same stair count is a lookup instead of a repeat calculation. Dynamic programming here means filling a table from the small cases upward, so nothing is ever asked twice. The Memoization and Recursion lessons cover the full idea.

# algorithms/uncategorized/recursive-staircase | after The Solution
A note on the brute-force space figure above: it does not store a table, but every call that is still waiting for its two sub-answers stays on the call stack. The longest chain is about n calls deep, so its extra space is O(n), not O(1). Only the iterative version really uses O(1) space.

```mermaid Brute force for 5 stairs makes 9 calls, and the marked boxes repeat questions already asked (3 appears twice, 2 appears three times)
flowchart TD
  a5[5] --> a4[4]
  a5 --> a3[3]
  a4 --> b3[3]
  a4 --> b2[2]
  b3 --> c2[2]
  b3 --> c1[1]
  a3 --> d2[2]
  a3 --> d1[1]
  class a3 warn
  class b3 warn
  class b2 bad
  class c2 bad
  class d2 bad
```

```mermaid Calls made: brute force multiplies its calls by about 1.6 per extra stair, while memoization adds 2 calls per stair
xychart-beta
  x-axis "stairs n" [5, 10, 15, 20]
  y-axis "calls" 0 --> 22000
  line "brute force" [9, 109, 1219, 13529]
  line "with memo" [7, 17, 27, 37]
```

# algorithms/uncategorized/hanoi-tower | before Code
The idea: to move a stack of `n` discs from pole A to pole C, first move the top `n - 1` discs to pole B (the spare), then move the biggest disc from A to C, then move the `n - 1` discs from B onto C. Moving `n - 1` discs is the same problem, just smaller, which is why it is a recursion. If `M(n)` is the number of moves, `M(n) = M(n - 1) + 1 + M(n - 1) = 2 * M(n - 1) + 1`. Starting from `M(1) = 1` this gives 1, 3, 7, 15, and so on, which is `2^n - 1`.

Pole A holds discs 3 (largest), 2 and 1 (smallest). The big disc moves only once the two smaller ones are parked on pole B. Discs on each pole are listed bottom to top.

| Move | Disc | Route | Pole A | Pole B | Pole C |
| --- | --- | --- | --- | --- | --- |
| 1 | disc 1 | A to C | 3 2 | - | 1 |
| 2 | disc 2 | A to B | 3 | 2 | 1 |
| 3 | disc 1 | C to B | 3 | 2 1 | - |
| 4 | disc 3 | A to C | - | 2 1 | 3 |
| 5 | disc 1 | B to A | 1 | 2 | 3 |
| 6 | disc 2 | B to C | 1 | - | 3 2 |
| 7 | disc 1 | A to C | - | - | 3 2 1 |

Moves needed as discs are added, from the 2^n - 1 rule:

| Discs n | Moves 2^n - 1 |
| --- | --- |
| 1 | 1 |
| 2 | 3 |
| 3 | 7 |
| 4 | 15 |
| 5 | 31 |
| 10 | 1,023 |
| 20 | 1,048,575 |

# algorithms/sets/power-set | before Code
A note on the Bitwise Solution table above: it writes the bits as `abc` with `a` on the left, so the lowest bit (the right-hand one) picks `c`. The code in `bwPowerSet.js` reads the bits the other way: the lowest bit picks the first element, because it tests `1 << setElementIndex`. So for the set {1, 2, 3} the code produces the subsets in this order: {}, {1}, {2}, {1, 2}, {3}, {1, 3}, {2, 3}, {1, 2, 3}. It is the same eight subsets, just listed in a different order. The numbers run from `0` up to `2^n - 1` (for three elements, 0 to 7), which is exactly `2^n` numbers.

# algorithms/sets/power-set | before Code
```mermaid Backtracking power set of {1, 2, 3}: every box is one recorded subset, and each edge is one element added
flowchart TD
  n0[empty] -->|1| n1[1]
  n0 -->|2| n2[2]
  n0 -->|3| n3[3]
  n1 -->|2| n12[1 2]
  n1 -->|3| n13[1 3]
  n12 -->|3| n123[1 2 3]
  n2 -->|3| n23[2 3]
```

Only larger elements are tried after the current one (`startAt` in the code), so each subset appears once. Trace of `btPowerSet([1, 2, 3])`:

| Step | Action | Current subset | Note |
| --- | --- | --- | --- |
| 0 | start | {} | record the empty set |
| 1 | add 1 | {1} | record it |
| 2 | add 2 | {1, 2} | record it |
| 3 | add 3 | {1, 2, 3} | record it |
| 4 | undo 3 | {1, 2} | back up one level |
| 5 | undo 2 | {1} | back up one level |
| 6 | add 3 | {1, 3} | record it |
| 7 | undo 3 | {1} | back up one level |
| 8 | undo 1 | {} | back up one level |
| 9 | add 2 | {2} | record it |
| 10 | add 3 | {2, 3} | record it |
| 11 | undo 3 | {2} | back up one level |
| 12 | undo 2 | {} | back up one level |
| 13 | add 3 | {3} | record it |
| 14 | undo 3 | {} | back up one level |

```mermaid Every extra element doubles the number of subsets
xychart-beta
  x-axis "elements n" [1, 2, 3, 4, 5, 6, 7, 8]
  y-axis "subsets" 0 --> 256
  bar "2^n" [2, 4, 8, 16, 32, 64, 128, 256]
```

# algorithms/sets/combinations | before Cheatsheet
Choosing 2 of 4 letters A, B, C, D. Each combination is one group, but it can be ordered 2 different ways, so there are 6 combinations and 12 permutations (4 * 3). Dividing by the orderings, 12 / 2 = 6, is the `n! / (r! (n - r)!)` formula at work.

| Combination (order ignored) | Orderings it hides (permutations) |
| --- | --- |
| {A, B} | AB, BA |
| {A, C} | AC, CA |
| {A, D} | AD, DA |
| {B, C} | BC, CB |
| {B, D} | BD, DB |
| {C, D} | CD, DC |

Ice-cream check with repetition allowed: 5 flavours, 3 scoops. The count is (n + r - 1)! / (r! (n - 1)!) = 7! / (3! * 4!) = 35 different cones, against 5 * 4 * 3 = 60 ordered picks without repetition or 5^3 = 125 ordered picks with it.

# algorithms/sets/permutations | before Cheatsheet
```mermaid Filling 3 slots from A, B, C: the choices shrink at each slot, giving 3 * 2 * 1 = 6 permutations
flowchart TD
  s1[Slot 1: 3 letters left] --> s2[Slot 2: 2 letters left]
  s2 --> s3[Slot 3: 1 letter left]
  s3 --> r[3 * 2 * 1 = 6 orders]
  class r focus
```

Arranging all n items (r = n) without repetition gives n!. With repetition every slot has all n options, so n^n. Computed values:

| n | Without repetition (n!) | With repetition (n^n) |
| --- | --- | --- |
| 1 | 1 | 1 |
| 2 | 2 | 4 |
| 3 | 6 | 27 |
| 4 | 24 | 256 |
| 5 | 120 | 3,125 |
| 6 | 720 | 46,656 |

A 3-digit lock with digits 0 to 9 (r = 3, n = 10) has 10 * 9 * 8 = 720 orders when digits cannot repeat and 10^3 = 1,000 when they can.

# algorithms/sets/combination-sum | before Code
Trace for `candidates = [2, 3, 5]`, `target = 8`: each row is a call that ends right away, in the order the code reaches them. Calls that still have a positive remainder keep adding candidates, so they are not listed. The same call order gives all 3 answers shown in the Examples section.

| Path so far | Remaining | Outcome |
| --- | --- | --- |
| [2, 2, 2, 2] | 0 | save as answer |
| [2, 2, 2, 3] | -1 | too far, undo last |
| [2, 2, 2, 5] | -3 | too far, undo last |
| [2, 2, 3, 3] | -2 | too far, undo last |
| [2, 2, 3, 5] | -4 | too far, undo last |
| [2, 2, 5] | -1 | too far, undo last |
| [2, 3, 3] | 0 | save as answer |
| [2, 3, 5] | -2 | too far, undo last |
| [2, 5, 5] | -4 | too far, undo last |
| [3, 3, 3] | -1 | too far, undo last |
| [3, 3, 5] | -3 | too far, undo last |
| [3, 5] | 0 | save as answer |
| [5, 5] | -2 | too far, undo last |

# algorithms/sets/combination-sum | after Explanations
The tree above is a rough sketch and does not match the code. This is the exact tree the code walks for `candidates = [2, 3]` and `target = 6`. Each line shows the numbers chosen so far and how much is left.

```
[]
+2 (4 left)
  +2 (2 left)
    +2 = [2,2,2], 0 left: answer
    +3 = [2,2,3], -1 left: too far, stop
  +3 (1 left)
    +3 = [2,3,3], -2 left: too far, stop
+3 (3 left)
  +3 = [3,3], 0 left: answer
```

Answers: [2,2,2] and [3,3]. A call that reaches exactly 0 saves the answer and adds nothing more. After choosing 3, only 3 is tried again, never 2, because the code never goes back to an earlier candidate.

If the question asked only how many ways there are, or the fewest numbers needed, dynamic programming would be the usual tool. Here we must list every combination, so we walk through them one by one with backtracking.

# algorithms/sets/combinations | after Combinations with repetitions
The two formulas in words. `n!` (n factorial) means n * (n - 1) * ... * 1, so 4! = 24.

Without repetition: n! / (r! * (n - r)!). Choosing 2 of 4 gives 24 / (2 * 2) = 6.

With repetition: (n + r - 1)! / (r! * (n - 1)!). Choosing 3 scoops from 5 flavours gives 7! / (3! * 4!) = 5040 / (6 * 24) = 35.

# algorithms/sets/combinations | before Code
How the code works for A, B, C, D and length 2. Take A, then combine A with every 1-letter combination from the letters after it (B, C, D): AB, AC, AD. Take B and the letters after it (C, D): BC, BD. Take C and D: CD. D has nothing after it, so it adds nothing. Total 6. Passing only the letters after the current one (`slice(optionIndex + 1)`) is what stops repeats and mirrored pairs such as BA. The with-repetitions version passes `slice(optionIndex)`, so a letter can be picked again: AA is allowed too.

# algorithms/sets/permutations | after Permutations without repetitions
When you fill only r slots out of n items, you stop multiplying after r factors: n * (n - 1) * ... * (n - r + 1) = n! / (n - r)!. The first three places in a race of 8 runners: 8 * 7 * 6 = 336. Arranging all items is the special case r = n, which gives n!.

# algorithms/sets/permutations | after Permutations with repetitions
Read both "Number of combinations" labels above as "number of permutations". They count ordered arrangements. A "combination lock" is a permutation by our definition, because 472 and 724 are different codes. The name is everyday English, not the maths term.

# algorithms/sets/permutations | before Code
How the without-repetition code works for A, B, C. It sets A aside and finds all permutations of B, C (BC and CB). Then it puts A into every position of each: ABC, BAC, BCA from BC, and ACB, CAB, CBA from CB. Same six permutations as above, in a different order. The with-repetition code needs r of at least 1; it has no case for r = 0.

# algorithms/sets/combination-sum | after Code
Why `startFrom` matters. Each call loops from `startFrom` and passes its own index down. Passing the same index (not index + 1) lets a number repeat: after choosing 2 you may choose 2 again. Never looking at earlier candidates means a set is built in only one order: once 3 is chosen, 2 is never added after it, so [2,2,3] is found but [2,3,2] and [3,2,2] are not. That is how the answers stay unique without any de-duplication step.

# algorithms/math/factorial | learn
```quiz
Why is 0! defined as 1? | It keeps n! = n times (n - 1)! working ; Because 0 times anything is 1 ; Because it removes the base case ; Because 1 is the first positive integer | 0 | The empty product is 1, and the rule n! = n times (n - 1)! only holds at n = 1 if 0! is 1.
The loop multiplies from 2 up to n. How many multiplications does it do for n = 6? | 6 ; 5 ; 4 ; 1 | 1 | The loop starts at 2, so it runs for 2, 3, 4, 5 and 6, which is five multiplications.
How does factorialRecursive(1) end the chain of calls? | It calls itself with 0 first ; It returns 0 for the empty product ; It returns the number 1 twice ; It returns 1, the base case | 3 | The call for 1 is not above 1, so it returns 1 at once and every waiting caller multiplies on the way back.
```
```interview
How does the recursive factorial work, and what does it cost? | The call for n waits for the call for n minus 1, then multiplies on the way back. The chain stops at 1, which returns 1. There are n multiplications, so the time is O(n). The stack holds every waiting call, so the extra space is O(n).
Why prefer the loop over the recursive version? | The loop keeps one running product and needs no stack, so the extra space is O(1). It also cannot exhaust the call stack for a large n. The recursive version reads closer to the definition, which is fine for teaching. In production I would take the loop.
A totals service returns slightly wrong results for large factorials. What do I check? | I check the type of the numbers first. JavaScript numbers are doubles, which hold every integer exactly only up to 2 to the 53, and 19 factorial is already past that. Factorials stay exact a little longer because they carry many factors of two, but from 23 factorial the result is a rounded value with no warning. I would switch to BigInt and add a test against a known large value.
```
```resources
video | Finding Factorials with Recursion | https://www.youtube.com/watch?v=xkugTlnxtpA | Wisc-Online | Computes factorials with a recursive function
article | Factorial | https://en.wikipedia.org/wiki/Factorial | Wikipedia | Definition, values and recursive formula
```

# algorithms/uncategorized/recursive-staircase | learn
```quiz
How many ways are there to climb 5 stairs with steps of 1 or 2? | 5 ; 6 ; 8 ; 13 | 2 | Ways(5) is ways(4) plus ways(3), which is 5 plus 3, giving 8.
Why does the brute force version use O(n) stack space? | Pending calls wait for both answers, so they pile up ; It stores a memo table of size n ; It copies the array at every step ; It queues every stair count it meets | 0 | Each live call is waiting on two smaller calls, so the longest chain of waiting calls is about n deep.
What sequence do the counts 1, 2, 3, 5, 8, 13 match? | Powers of two ; Fibonacci, shifted by one ; Prime numbers, in order ; Triangular numbers, in order | 1 | The recurrence is the same as Fibonacci, and starting at 1 and 2 instead of 1 and 1 shifts the sequence by one place.
```
```interview
How do you count the ways to climb n stairs with steps of one or two, and what does it cost? | The last move is either one stair or two. So the count for n is the count for n minus 1 plus the count for n minus 2, with 1 and 2 as the base cases. Written directly as recursion, that tree repeats the same subproblems and takes exponential time. Filling the values from the bottom up makes it O(n) time, and keeping only the last two makes the space O(1).
Why memoize the recursion instead of leaving it plain? | The plain recursion asks for the same stair count many times, which is why the call tree blows up. Memoizing stores each answer the first time and returns it on later asks. That turns the time into O(n) at the cost of an O(n) table. The iterative version reaches the same time with O(1) space, so memoization wins only when the recursion is the clearer expression.
The count for 45 stairs takes minutes in production. What do I check? | I check that the code is not the plain recursive version. With about 45 stairs the repeated calls dominate, while the iterative loop finishes at once. I also check that only the last two values are kept, since a full table is fine but unnecessary. The answer for 45 stairs is about 1.8 billion, so caching by stair count also helps if the same value is asked often.
```
```resources
video | Climbing Stairs - Dynamic Programming - Leetcode 70 - Python | https://www.youtube.com/watch?v=Y0lT9Fck7qI | NeetCode | Recurrence for counting ways to climb stairs
article | Climbing stairs to reach the top | https://www.geeksforgeeks.org/count-ways-reach-nth-stair/ | GeeksforGeeks | Recursive and optimized solutions with code
```

# algorithms/uncategorized/hanoi-tower | learn
```quiz
How many moves does the minimal solution need for 4 disks? | 8 ; 7 ; 16 ; 15 | 3 | The count is 2 to the n minus 1, and 2 to the 4 is 16, so 4 disks need 15 moves.
With 3 disks moving from A to C, what is the first move? | Disc 1 from A to C ; Disc 1 from A to B ; Disc 2 from A to B ; Disc 3 from A to C | 0 | The two smaller disks move out of the way, and the smallest goes straight to the target pole, as the move trace shows.
Why is the minimum number of moves 2 to the n minus 1? | Because every disk moves exactly once ; Because the count doubles and adds one each level ; Because only the largest disk matters ; Because poles can be reused without cost | 1 | Moving n disks needs two moves of n minus 1 disks plus one move for the largest, so each level doubles the total and adds one.
```
```interview
How does the recursive Hanoi solution move n disks, and what does it cost? | To move n disks to the target pole, I first move the top n minus 1 disks to the spare pole. Then I move the largest disk to the target. Then I move the n minus 1 disks from the spare onto the target. The same steps repeat on a smaller stack, so the move count is 2 to the n minus 1, which is exponential.
Why use recursion here rather than trying to plan the moves iteratively? | The recursive plan follows directly from the rules, so the code is three lines plus a base case. An iterative version exists and is efficient, but it needs a rule about the smallest disk that is harder to explain and easy to break. Recursion also makes the cost visible, since each level doubles the work. The stack depth is only n, so recursion is safe for any disk count a person would use.
My Hanoi function prints the right number of moves but sometimes puts a big disk on a small one. What do I check? | I check the argument order in the two recursive calls. The spare pole and the target pole must swap roles between the first and third call. If they do not, the smaller stack lands in the wrong place and the next move breaks the rule. A run with 3 disks should match the seven move trace exactly.
```
```resources
video | Towers of Hanoi: A Complete Recursive Visualization | https://www.youtube.com/watch?v=rf6uf3jNjbo | Reducible | Visual build-up of the recursive solution and why it takes 2^n - 1 moves
article | Tower of Hanoi | https://en.wikipedia.org/wiki/Tower_of_Hanoi | Wikipedia | Puzzle rules, the recursive solution and the move count
```

# algorithms/sets/power-set | learn
```quiz
How many subsets does a set of 4 elements have? | 4, one per element ; 8, twice the element count ; 12, three per element ; 16, one per bit pattern | 3 | Each element is either in or out, so the count is 2 to the 4, which is 16 including the empty set and the full set.
In the bit counter version, what does each bit of the counter decide? | Which subset comes out first ; The order inside the subset ; Whether a duplicate is skipped ; Whether one element is in the subset | 3 | Bits from 0 up to 2 to the n minus 1 cover every in and out choice for every element exactly once.
Why does the cascading version double the list of subsets at each element? | It removes duplicates as it grows ; Every existing subset gets a copy with the new element ; It sorts the subsets by size ; It stores each subset twice for safety | 1 | Each old subset stays and a copy with the new element is added, so the list size doubles per element and ends at 2 to the n.
```
```interview
How do you generate the power set, and what does it cost? | A set of n elements has 2 to the n subsets, counting the empty set and the set itself. One way is to count binary numbers from 0 to 2 to the n minus 1, where each bit says whether that element is in the subset. The other is to walk the elements and either take or skip each one. Every method must write out 2 to the n subsets, so the output size sets the cost.
Why choose the bit counter version over backtracking? | The bit version is a loop with no recursion, so it is short and has no stack to overflow. Its limit is the counter width, since JavaScript bit shifts work on 32 bits, which caps it at about 30 elements. Backtracking has no such limit and is easier to change when only some subsets are wanted. Both produce the same 2 to the n subsets.
A power set job on a 25 element set runs out of memory. What do I check? | I check the size of the output first. 25 elements means about 33 million subsets, and holding them all in an array is the problem. I would stream each subset to the caller or to disk instead of collecting them. I also check the counter, because a 32 bit shift breaks once the set passes 30 elements.
```
```resources
video | Subsets - Backtracking - Leetcode 78 | https://www.youtube.com/watch?v=REOH22Xwdkk | NeetCode | Builds every subset with a include-or-skip recursion
article | Power set | https://en.wikipedia.org/wiki/Power_set | Wikipedia | Definition of the power set and why it has 2^n members
```

# algorithms/sets/combinations | learn
```quiz
How many ways are there to choose 2 letters from A, B, C, D? | 12 ; 6 ; 4 ; 8 | 1 | The count is 4 factorial over 2 factorial times 2 factorial, which is 6. The 12 option counts the ordered pairs instead.
Five flavours, three scoops, repetition allowed. How many combinations? | 60, ordered picks without repetition ; 125, ordered picks with repetition ; 35, unordered picks with repetition ; 10, groups of three different flavours | 2 | The with repetition formula is 7 factorial over 3 factorial times 4 factorial, which is 35.
Why does the without repetition code pass only the options after the current one? | It stops repeats and mirrored pairs like AB and BA ; It keeps the options sorted ; It allows a letter to be picked twice ; It reverses the order of the result | 0 | Passing later options means each group is built once, in a fixed order, so neither repeats nor mirrored copies appear.
```
```interview
How many combinations of r items from n are there, and how does generating them behave? | Without repetition the count is n factorial over r factorial times n minus r factorial. Choosing 2 of 4 gives 24 over 2 times 2, which is 6. Generating them costs about the size of the output, and each group is built once. The recursive code passes only the options after the current one, which is what removes repeats and mirrored pairs.
Why does order decide between a combination and a permutation? | A combination treats AB and BA as the same group, and a permutation treats them as different. Lotteries are combinations because the draw order does not matter. A safe code is a permutation because 472 and 724 are different codes. Counting the orderings a group hides is the factor that turns one count into the other.
A combination generator returns AB and BA as separate results. What do I check? | I check the slice passed to the recursive call. Without repetition it must start after the current option, at index plus one, so later calls cannot pick an earlier letter again. If the call passes the whole list each time, both orders appear. Starting at the current index is a different bug: it allows a letter twice, as in AA. Sorting the input first also makes duplicates easier to spot in the output.
```
```resources
video | Combinations - Leetcode 77 - Python | https://www.youtube.com/watch?v=q0s6m7AiM7o | NeetCode | Backtracking solution that picks k numbers out of n
article | Generating all K-combinations | https://cp-algorithms.com/combinatorics/generating_combinations.html | cp-algorithms | Ways to generate all k-element combinations in order
```

# algorithms/sets/permutations | learn
```quiz
How many permutations do the letters A, B, C have? | 3, one per letter ; 9, three per letter ; 6, three factorial ; 27, three cubed | 2 | Every arrangement of 3 distinct letters counts, so the total is 3 factorial, which is 6.
A lock has 3 dials with 10 digits each. How many codes are there? | 720, if digits cannot repeat ; 30, three times ten ; 100, ten pairs squared ; 1000, ten to the third | 3 | With repetition every dial has all 10 options and the choices multiply, giving 10 cubed.
Why does the code insert the first element into every slot of each smaller permutation? | To remove duplicate letters ; To cover every possible position for it ; To sort the permutations ; To reverse every permutation | 1 | The smaller permutations already hold every order of the rest, so placing the first element at each slot covers every full arrangement exactly once.
```
```interview
How do you generate all permutations of a list, and what does it cost? | There are n factorial arrangements without repetition. The code takes the first element aside, generates every permutation of the rest, then inserts that element into every position of each one. Each arrangement is built once, so the cost follows the size of the output. For 8 items that is 40,320 results.
Why is the count n to the r when repetition is allowed rather than n factorial over n minus r factorial? | With repetition every slot has all n choices, so the counts multiply as n times n, r times. That is n to the r. Without repetition each pick removes one option, so the product falls to n times n minus 1 and so on. For 3 dials of 10 digits the first rule gives 1000 codes, while picking 3 distinct digits gives 720.
The permutation job for 12 items never finishes. What do I check? | I check the size of the result it is trying to build. 12 factorial is about 479 million arrangements, so no code will enumerate them quickly. I would stream the results, or ask whether the caller needs every arrangement at all. Often the caller needs one valid order or a sample, and a random shuffle gives that in O(n).
```
```resources
video | Backtracking: Permutations - Leetcode 46 - Python | https://www.youtube.com/watch?v=s7AvT7cGdSo | NeetCode | Backtracking walkthrough that generates every ordering
article | Permutation | https://en.wikipedia.org/wiki/Permutation | Wikipedia | Definition, counting and notation for permutations
```

# algorithms/sets/combination-sum | learn
```quiz
For candidates 2 and 3 with target 6, which groups are returned? | [2,4] and [3,3] ; [2,2,2] and [3,3] ; [6] and [3,3] ; [3,2,1] and [3,3] | 1 | The search saves a group when the remainder hits zero, so only the groups made of 2s and 3s that total 6 appear.
Why does the recursive call start at the current candidate index rather than the next one? | So each candidate is used at most once ; So the input stays sorted ; So duplicates are skipped ; So the same candidate can be reused | 3 | Reuse is allowed here, and starting at the current index lets the search pick the same number again while never going back to an earlier one.
What happens when a branch makes the remaining sum negative? | The branch stops and the choice is undone ; The answer is saved as a valid group ; The loop restarts from zero ; The target is reduced to fit | 0 | All candidates are positive, so once the remainder is negative no further pick can bring it back to zero.
```
```interview
How does the combination sum search work, and what does it cost? | I keep the numbers chosen so far and how much of the target is left. If the remainder hits 0 I save the group, and if it goes below 0 I stop and undo the last choice. Each call tries candidates from a start index onward, so the same number can be reused but earlier ones cannot come back. The cost follows the size of the search tree, and pruning on a negative remainder keeps it from running forever.
Why use backtracking here instead of dynamic programming? | The question asks for every combination, not the count or the best one. Dynamic programming is the natural tool when only the number of ways or the fewest items matters. Backtracking walks the answers once and writes each one out. It also carries the partial group through the recursion, which is what lets it return the actual numbers.
Combination sum returns [2,3] and [3,2] as two answers. What do I check? | I check the start index passed into the loop. It must begin at the current candidate and never go back to earlier ones, which keeps the order inside each group fixed. A call that always starts at 0 lets the search pick the same numbers in any order. Sorting the candidates first makes the duplicates obvious when I test.
```
```resources
video | Combination Sum - Backtracking - Leetcode 39 - Python | https://www.youtube.com/watch?v=GBKI9VSKdGg | NeetCode | Decision tree and backtracking code for reusing candidates to hit a target
article | Backtracking | https://en.wikipedia.org/wiki/Backtracking | Wikipedia | General backtracking technique of building candidates and abandoning dead ends
```

# algorithms/uncategorized/n-queens | replace
The n-queens problem asks for every way to place n queens on an n by n board so that no two share a row, a column or a diagonal. It is the standard interview question for backtracking: make a choice, recurse, undo. Interviewers watch whether you prune a branch as soon as it is dead and whether the safety test costs constant time.

## The idea
A queen attacks along its row, its column and its two diagonals. Placing one queen per row removes row clashes for free, so the search only tracks columns and diagonals. A set of used columns covers the vertical case. The two diagonals through a square at row `r` and column `c` are told apart by two sums: `r + c` is the same for every square on one diagonal and `r - c` on the other. Three sets therefore answer "is this square safe" in one lookup each.

Take n = 4. The first solution puts queens at rows 0 to 3 in columns 1, 3, 0 and 2. Row 0 column 1 marks column 1, `r + c = 1` and `r - c = -1`; row 1 column 3, row 2 column 0 and row 3 column 2 are then free on all three counts. A second solution is the mirror image with columns 2, 0, 3, 1, and the full search finds exactly those two.

```mermaid The branch that starts at row 0 column 0 dies twice, so the search undoes it and reaches the solution from row 0 column 1
flowchart TD
  A["row 0, column 0"] --> B["row 1, column 2"]
  B --> C["row 2, no safe column"]
  C --> D["undo, row 1 column 3"]
  D --> E["row 2, column 1"]
  E --> F["row 3, no safe column"]
  F --> G["undo to row 0, column 1"]
  G --> H["row 1, column 3"]
  H --> I["row 2, column 0"]
  I --> J["row 3, column 2, solution"]
  class C,F bad
  class J good
```

## Step by step
1. Start at row 0 with three empty sets.
2. For each column of the current row, check that the column, `r + c` and `r - c` are all absent from their sets.
3. If the square is free, add all three, recurse into the next row, then remove all three.
4. When the row counter reaches n, record the placement. When every column has failed, return and let the caller try its next column.

Rows are numbered from 0 at the top. The trace follows the first solution on a 4 by 4 board. Trials skipped because the column itself is already used are left out, apart from the skips named in a step.

| Step | Row | Tried | Result | Queens placed (row:column) |
| --- | --- | --- | --- | --- |
| 1 | 0 | column 0 | free, place | 0:0 |
| 2 | 1 | column 1 | blocked, `r - c` is 0 | 0:0 |
| 3 | 1 | column 2 | free, place | 0:0, 1:2 |
| 4 | 2 | column 1 | blocked, `r + c` is 3 | 0:0, 1:2 |
| 5 | 2 | column 3 | blocked, `r - c` is -1 | 0:0, 1:2 |
| 6 | 1 | undo | row 2 had no free column | 0:0 |
| 7 | 1 | column 3 | free, place | 0:0, 1:3 |
| 8 | 2 | column 1 | free, place | 0:0, 1:3, 2:1 |
| 9 | 3 | column 2 | blocked, `r - c` is 1 | 0:0, 1:3, 2:1 |
| 10 | 2 | column 2 | blocked, `r + c` is 4 | 0:0, 1:3 |
| 11 | 1 | undo | rows 2 and 3 both dead | 0:0 |
| 12 | 0 | undo | row 1 exhausted | none |
| 13 | 0 | column 1 | free, place | 0:1 |
| 14 | 1 | column 3, after column 0 (`r + c` is 1) and column 2 (`r - c` is -1) are blocked | free, place | 0:1, 1:3 |
| 15 | 2 | column 0 | free, place | 0:1, 1:3, 2:0 |
| 16 | 3 | column 2 | free, place, four queens down | 0:1, 1:3, 2:0, 3:2 |

Continuing the search after the first solution reaches the mirror image. Two solutions for n = 4 is the count a test should pin.

The listing below keeps an array of `QueenPosition` objects instead of sets: `isSafe` scans every queen already placed and compares column, `leftDiagonal` (`r - c`) and `rightDiagonal` (`r + c`), so each test is linear in the number of queens. The sets are the faster interview form, and `nQueensBitwise` is the bit mask form.

## Cost
Each node of the search tree is a partial placement, and checking one square is three set lookups, so it costs constant time. The leaves are at most n factorial: row 0 has n choices, row 1 at most n - 1, and so on, which gives the O(n!) bound. Pruning drops a dead branch a row after it dies instead of finishing it. For n = 4 the naive method tests 1,820 ways of choosing four squares out of sixteen, while backtracking places a queen only 16 times and tests 60 squares. Space is O(n) for the three sets, the row counter and the recursion, plus O(n) per stored solution.

## In interviews
The question is usually n-queens itself, then a variant: count solutions without keeping the boards (n-queens II), return only the first board, or convert the sets to three bit masks. A diagonal shifts one square per row, so a shift replaces the set arithmetic. Edge cases: n = 1 has exactly one placement, n = 2 and n = 3 have none, and the function must return an empty list rather than crash. The weak answer checks a new square against every queen already placed, which makes each test linear and the search far slower.

## Common mistake
Forgetting to undo, or undoing a different key from the one you added. Remove `r + c` when you inserted `r - c` and one diagonal stays marked as taken, so every branch below it quietly loses its solutions. The fix is to add the three keys in one place, then remove exactly the same three after the recursive call returns, and to assert 2 solutions for n = 4 and 92 for n = 8 in a test.

# algorithms/uncategorized/n-queens | learn
```quiz
For a 4 by 4 board, how many placements of 4 non-attacking queens exist? | None, the board is too small ; Exactly one, found by every search ; Exactly two, mirror images ; Exactly four, all distinct | 2 | The two solutions for n = 4 are mirror images, with columns 1, 3, 0, 2 and 2, 0, 3, 1.
Which two values are constant along the diagonals through the square at row r and column c? | r + c and r - c ; r and c ; r * c and r + c ; r - c and c - r | 0 | One diagonal of a square keeps r + c fixed and the other keeps r - c fixed.
What do the column and diagonal sets save compared with testing every placed queen? | They remove the need for recursion ; They make each safety test constant time ; They sort the board before searching ; They halve the number of rows tried | 1 | One lookup per set replaces a walk over all queens already placed, so the work per node stays constant.
```
```interview
How do you place n queens so that no two attack each other? | I place one queen per row, so row clashes cannot happen. For each row I try the columns, and I keep three sets: columns used, row plus column, and row minus column. A square is safe when none of its three keys is in the matching set. Then I recurse into the next row and undo the three inserts on the way back.
What does a bit mask version of the search buy you over the sets? | A mask packs the columns and both diagonals into three integers, and shifting moves the diagonal masks one square per row. That turns the inner loop into a few bit operations, which is why the bitwise form is the fast one. The price is that it only works up to the machine word size and the code is harder to read. In an interview I would write the sets version first and offer the mask as an optimisation.
A solver returns a solution for n = 4 but nothing for n = 5. What do I check? | I check the undo first, because one set left holding a stale entry blocks every later branch. I remove exactly the three keys I added, after the recursive call returns. I also check the base case, which must record the placement once all n rows are filled instead of returning early. Then I print the sets before each recursive call to see the first branch that dies.
```
```resources
video | N-Queens - Backtracking - Leetcode 51 | https://www.youtube.com/watch?v=Ph95IHmRp5M | NeetCode | Backtracking solution with column and diagonal sets
article | Eight queens puzzle | https://en.wikipedia.org/wiki/Eight_queens_puzzle | Wikipedia | Puzzle history, solution counts and the backtracking approach
```
