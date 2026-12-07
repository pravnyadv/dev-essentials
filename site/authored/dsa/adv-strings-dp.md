# algorithms/string/knuth-morris-pratt | before Code
Step 1 builds a pattern table for the word `ABABC`. Entry k answers one question: among the first k+1 letters of the word, what is the longest piece that is both a start of the word and an end of those letters, without being the whole thing (a proper prefix)? For `ABA` that piece is `A` (it starts the word and ends `ABA`), so the entry is 1. For `ABAB` it is `AB`, so 2. Later, when a search fails after matching some letters, this number says how many of them are still a valid start of the word, so we keep them instead of starting over. `buildPatternTable` below builds it.

| Position | Suffix char | Prefix char compared | Outcome | Table value |
|---|---|---|---|---|
| 1 | B | A | no match, prefix is empty | 0 |
| 2 | A | A | match | 1 |
| 3 | B | B | match | 2 |
| 4 | C | A | no match, fall back to table[1] = 0 | - |
| 4 | C | A | no match, prefix is empty | 0 |

The finished table is [0, 0, 1, 2, 0].

Step 2 searches the text `ABABABC` for the word. A mismatch never moves the text index backwards, which is where the linear time comes from.

| Text index | Text char | Word index | What happens |
|---|---|---|---|
| 0 | A | 0 | match, advance both |
| 1 | B | 1 | match, advance both |
| 2 | A | 2 | match, advance both |
| 3 | B | 3 | match, advance both |
| 4 | A | 4 | mismatch, word index falls back to 2, text index stays |
| 4 | A | 2 | match, advance both |
| 5 | B | 3 | match, advance both |
| 6 | C | 4 | match, whole word found |

The word starts at text index 2. After the mismatch at text index 4 the word index drops from 4 to 2 using the table, so the characters AB already matched are not compared again.

Every step either advances the text index or lowers the word index, and the word index can only go up when the text index goes up. So the number of fallbacks is never more than the number of advances, which is why the whole search takes about |T| steps.

# algorithms/string/rabin-karp | after Complexity
Correction to the section above, which lost words. For a text of length n and a word of length m: the average and best case take O(n + m) time, because few windows share the word's hash and only those cost a letter-by-letter check. The worst case takes O(n * m), when a bad hash makes most windows collide. Searching for p words at once (as the first paragraph describes) needs O(p) extra space for their hashes. The code below searches one word, so that does not apply to it.

# algorithms/string/rabin-karp | before Hash Function Used
A trace searching the text `bdaabd` for the word `abd`, with letter values a = 1, b = 2, c = 3, d = 4, base 10 and every hash taken modulo 13 (small numbers chosen for the example). The word's hash is 7. Like the lesson code, the search stops at the first real match.

| Window start | Window | Window hash | Decision |
|---|---|---|---|
| 0 | bda | 7 | hash equal, compare letters: different (a collision) |
| 1 | daa | 8 | hash differs, skip |
| 2 | aab | 8 | hash differs, skip |
| 3 | abd | 7 | hash equal, compare letters: match, stop |

The window `bda` has the same hash 7 as `abd` but different letters, so the letter comparison rejects it: hashes can collide. The window at 3 is the real match. Each hash after the first comes from the previous one by dropping the old first letter and adding the new last letter, not by rehashing all 3 letters. Only windows whose hash equals 7 cost a letter-by-letter comparison.

One roll in detail, from `bda` (hash 7) to `daa`: remove the first letter b, worth 2 * 10 * 10 = 200, and 200 mod 13 = 5, so 7 - 5 = 2. Shift everything one place (multiply by 10): 20. Add the new letter a (1): 21, and 21 mod 13 = 8, which is the hash of `daa`. Base 10 and modulus 13 are chosen only to keep the numbers small; the real code uses base 37 and modulus 101.

A note on the code below: its `roll` helper recomputes the value of the dropped letter's place with a short loop each time, so it is slower than the textbook O(1) step. A fast version computes that place value once before the loop.

# algorithms/string/z-algorithm | before Code
The Z box is the stretch of the string, from L to R, that the algorithm last found to be a copy of the start of the string. When the next index i lies inside the box, we already know the answer for it from the start of the string: i sits at the same offset (i - L) as a position near the start, so Z[i] can be copied from Z[i - L], unless the copy would reach past R. Outside the box, we compare letters one by one and make a new box.

Z array for `aab$xaabaab`: the word `aab`, the separator `$`, then the text `xaabaab`. The box column shows the interval [L, R] the code holds after each index, and a dash means the box is empty.

| Index i | Char | Z[i] | Box L..R | How it was found |
|---|---|---|---|---|
| 1 | a | 1 | 1..1 | outside the box: compare letters |
| 2 | b | 0 | - | outside the box: compare letters |
| 3 | $ | 0 | - | outside the box: compare letters |
| 4 | x | 0 | - | outside the box: compare letters |
| 5 | a | 3 | 5..7 | outside the box: compare letters |
| 6 | a | 1 | 5..7 | inside the box: copy Z[1] |
| 7 | b | 0 | 5..7 | inside the box: copy Z[2] |
| 8 | a | 3 | 8..10 | outside the box: compare letters |
| 9 | a | 1 | 8..10 | inside the box: copy Z[1] |
| 10 | b | 0 | 8..10 | inside the box: copy Z[2] |

Z values equal to the word length 3 mark a match. They appear at string indexes 5 and 8, which are text positions 1 and 4 after removing the 4 characters of `aab$`. Indexes inside a box mostly copy an earlier answer, so letters are rarely compared twice.

If the copied value reaches the end of the box, the answer might be longer, so the code keeps comparing letters from the box edge. In `aaaaa`, after index 1 the box covers indexes 1 to 4 and Z[1] = 4. At index 2 the copy would be Z[1] = 4, but only 3 letters remain in the box, so the code cannot just copy and compares on.

# algorithms/string/z-algorithm | after Code
The separator `$` must be a character that appears in neither the word nor the text. If it does, a Z value can run across the separator and matches are missed or misplaced: searching for `b` in `ab$ab` with this code returns only position 4 and misses position 1. For arbitrary text, pick a character that is absent from both.

# algorithms/string/hamming-distance | before Examples
In plain words: line the two strings up letter over letter and count the places where they differ. It is used to count flipped bits in data that was sent or stored (error detection), and to compare fixed-length codes such as hashes. It only counts swapped letters, so it is undefined for strings of different length. Edit distance (see the Levenshtein distance lesson) also allows inserting and deleting letters.

# algorithms/string/hamming-distance | before Code
For binary strings the distance is the number of 1 bits in the XOR of the two strings, using the third example above. Each column where the bits differ gives a 1.

| Position | 0 | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|---|
| First string | 1 | 0 | 1 | 1 | 1 | 0 | 1 |
| Second string | 1 | 0 | 0 | 1 | 0 | 0 | 1 |
| XOR | 0 | 0 | 1 | 0 | 1 | 0 | 0 |

The XOR row has two 1s, so the distance is 2.

# algorithms/string/longest-common-substring | after Example
The table and the code below work on two strings at a time. For three or more strings you would repeat the idea (or use a suffix tree). Two strings can have a longer answer than three: `ABABC` and `BABCA` alone share `BABC`. If several substrings tie for longest, the code returns the first one it meets. In the code comment, "LCS" means longest common substring, not subsequence.

A dynamic programming table for the two strings `ABABC` (rows) and `ABCBA` (columns). Each cell holds the length of the common substring that ends at those two letters: one more than the cell diagonally up and left when the letters match, and 0 when they do not.

|  | A | B | C | B | A |
|---|---|---|---|---|---|
| A | 1 | 0 | 0 | 0 | 1 |
| B | 0 | 2 | 0 | 1 | 0 |
| A | 1 | 0 | 0 | 0 | 2 |
| B | 0 | 2 | 0 | 1 | 0 |
| C | 0 | 0 | **3** | 0 | 0 |

The largest value is 3 (in bold), reached at the last C of `ABABC`. Reading 3 letters back from there gives `ABC`. Resetting to 0 on a mismatch is what separates this from the longest common subsequence, where a mismatch keeps the best earlier value.

# algorithms/sets/shortest-common-supersequence | after Example
A table for the first example, `geek` and `eke`. Cell (i, j) is the length of the shortest string that holds the first i letters of `geek` and the first j letters of `eke` as subsequences. Matching letters share one position (diagonal cell plus 1), otherwise take the cheaper neighbor plus 1.

|  | (empty) | e | k | e |
|---|---|---|---|---|
|  | 0 | 1 | 2 | 3 |
| g | 1 | 2 | 3 | 4 |
| e | 2 | 2 | 3 | 4 |
| e | 3 | 3 | 4 | 4 |
| k | 4 | 4 | 4 | 5 |

The bottom right cell is 5, so the shortest supersequence has 5 letters. Walking back from that cell, a diagonal step emits the shared letter once and any other step emits the letter it came from. When both neighbors tie, either step is fine. Stepping left gives `geeke`, stepping up gives `gekek`. Both are correct, because both have 5 letters and contain `geek` and `eke`. The code below builds its answer from a longest common subsequence instead of from this table, so your run may print a different valid answer than the samples above (for `geek` and `eke` it gives `gekek`). Give the code arrays of items such as `['g','e','e','k']`, not strings. The size also follows from 4 + 3 - 2 = 5, where 2 is the length of the longest common subsequence `ek`.

# algorithms/string/regular-expression-matching | after Examples
A note on counting. In examples 2 and 4 the explanations say "repeated once", meaning one extra copy. In plain counts: in example 2, `a*` matches two `a` letters. In example 4, `c*` matches zero letters, `a*` matches two (`aa`) and the final `b` matches `b`.

A table for example 4, `s = aab` and `p = c*a*b`. T in cell (row, column) means the string prefix in that row matches the pattern prefix in that column. The first column is the empty pattern, then one column per pattern character.

| String prefix | empty | c | c* | c*a | c*a* | c*a*b |
|---|---|---|---|---|---|---|
| (empty) | T | F | T | F | T | F |
| a | F | F | F | T | T | F |
| aa | F | F | F | F | T | F |
| aab | F | F | F | F | F | T |

Two rules fill it. A plain letter or `.` needs the diagonal cell to be T and the letters to agree. A star can either drop its letter and the star (look two cells left) or use the letter once more (look one row up, if the letter matches). The bottom right cell is T, so the whole string matches, as the lesson says.

# algorithms/math/integer-partition | before Code
You can skip the picture above. It shows each partition as rows of boxes (a Young diagram), which matters for number theory but not for the code. A composition is a sum where order counts, so `1 + 3` and `3 + 1` are two compositions but one partition. All we count here is partitions: for 4 that is 5, and for 5 it is 7, which the table below confirms.

The lesson code fills this table for n = 5. Row s counts the ways to write the column's number using parts of size at most s. Each cell is the cell above (no part of size s) plus the cell s places to the left in the same row (one more part of size s).

| Largest part allowed | to make 0 | to make 1 | to make 2 | to make 3 | to make 4 | to make 5 |
|---|---|---|---|---|---|---|
| 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| 1 | 1 | 1 | 1 | 1 | 1 | 1 |
| 2 | 1 | 1 | 2 | 2 | 3 | 3 |
| 3 | 1 | 1 | 2 | 3 | 4 | 5 |
| 4 | 1 | 1 | 2 | 3 | 5 | 6 |
| 5 | 1 | 1 | 2 | 3 | 5 | 7 |

The bottom right cell is 7, the number of partitions of 5. For example, the cell for row 2, column 5 is 3 (the ways using parts 1 and 2: 2+2+1, 2+1+1+1, 1+1+1+1+1) and it is built from row 1, column 5 (1 way) plus row 2, column 3 (2 ways).

# algorithms/string/knuth-morris-pratt | learn
```quiz
After a mismatch, what does the pattern table value tell the search? | How many matched letters stay valid ; Where the text must restart ; How long the word is ; Which text character comes next | 0 | The value is the longest proper prefix of the matched part that is also its suffix, and those letters stay matched.
The pattern table of ABAB is 0 0 1 2. The text matched all four letters and the next one differs. At which pattern index does the search resume? | 0 ; 1 ; 2 ; 3 | 2 | The table says two letters, AB, are still a valid start, so the pattern index drops to 2 while the text stays put.
What makes the search linear where a naive scan is not? | It sorts the text first ; The text index never moves backwards ; It uses less memory than the word ; It compares every other character | 1 | Each step moves the text index forward or the pattern index back, and the pattern index only rises with the text.
```
```interview
How does KMP avoid re-reading the text after a mismatch? | I build a table for the word first, where each entry is the longest proper prefix of the part matched so far that is also its suffix. On a mismatch I set the pattern index to the table entry just before it, so the letters that still match stay matched. The text index never moves back. That keeps the search at O of the word length plus the text length, with O of the word length extra space.
Why not just hash the word and compare windows? | A rolling hash compares windows in O of 1 each and is quick to write, but it can collide and each hit needs a check. KMP is exact with no hashing, and its bound is guaranteed rather than average. The table build costs about the length of the word, so the total stays linear. I use KMP when the text is large or the word repeats a lot, and accept the table.
My search returns -1 on a text that contains the word once. What do you check? | A missing match usually starts with a wrong table, because a bad fallback sends the pattern index to a place that cannot match. I print the table for the word and check it by hand, since ABABC must give 0 0 1 2 0. Then I check the mismatch branch, because at pattern index 0 it must advance the text. A single match in a short text shows which one is broken.
```
```resources
video | 9.1 Knuth-Morris-Pratt KMP String Matching Algorithm | https://www.youtube.com/watch?v=V5-7GzOfADQ | Abdul Bari | Builds the prefix table and walks through matching
article | Prefix function - Knuth-Morris-Pratt Algorithm | https://cp-algorithms.com/string/prefix-function.html | cp-algorithms | Prefix function computation and the KMP search built on it
article | Knuth-Morris-Pratt algorithm | https://en.wikipedia.org/wiki/Knuth%E2%80%93Morris%E2%80%93Pratt_algorithm | Wikipedia | Worked example, complexity and the partial match table
```

# algorithms/string/rabin-karp | learn
```quiz
For a text of length n and a word of length m, what are the average and best case times? | O(n * m) in every case ; O(n + m) ; O(n log n) ; O(m * m) | 1 | Most windows have a different hash and are skipped, so only a few windows cost a letter by letter check.
Why must a hash match still be checked letter by letter? | Hash functions are slower than letter checks ; The text may be shorter than the word ; The first window has no previous hash ; Many strings map to the same hash value | 3 | Hashing squeezes many strings into few values, so a shared hash does not prove the letters agree.
When does the search degrade to O(n * m)? | When many windows collide and each needs a check ; When the word is longer than the whole text ; When the text has no letters repeated ; When the hash modulus is a large prime | 0 | A bad hash sends most windows into the letter comparison, which costs m work at each of n positions.
```
```interview
How does the rolling hash speed up the search, and what does a search cost? | I hash the word, then hash the first window of the text. For each next window I remove the contribution of the letter that left and add the one that arrived, so I never rehash the whole window. I compare letters only when the two hashes match. In the average and best case that is O(n + m) time for a text of n letters and a word of m letters, and the worst case is O(n * m) when hashes collide a lot.
Why use a rolling hash instead of comparing the word at every position, as naive search does? | Naive search compares up to m letters at every one of the n positions, which is O(n * m) in the worst case, for example a text of all a letters and a word of a letters ending in b. The rolling hash turns most positions into a single number check, so they are skipped at O(1) cost. I keep the letter check only for hash matches, which is what protects me from false positives. The tradeoff is that I need a hash that updates in O(1) and a modulus that keeps collisions rare.
My search reports a match at a window whose letters clearly differ. What do I check? | That means I trusted the hash alone, so I check that the letter comparison is still in the code and runs before I return the index. I also check the rolling step. If I remove the wrong place value, every later window hash is wrong and collisions become frequent. I test with a short word and a text built to collide, using a small modulus so a collision is easy to force.
```
```resources
video | Karp-Rabin String Matching Algorithm | https://www.youtube.com/watch?v=swciWFPq3NE | Kunal Kushwaha | Substring search with a rolling hash
article | Rabin-Karp Algorithm for string matching | https://cp-algorithms.com/string/rabin-karp.html | cp-algorithms | Hash-based pattern search with hash collisions and complexity
```

# algorithms/string/z-algorithm | learn
```quiz
What does the value Z[i] hold? | The count of that letter later in the string ; The longest suffix that starts at that index ; The longest prefix length match starting at that index ; The position of the next equal letter | 2 | Z[i] is how many letters from index i match the start of the string, so a value equal to the word length marks a match.
Why must the separator not appear in the word or the text? | A Z value could run across it and hide real matches ; The array would need one extra slot ; The word length in the check would change ; Every comparison would stop at that letter | 0 | A match can extend through the separator into the text, which shifts or loses the positions that should be reported.
Why does the method still run in linear time? | It sorts the string before comparing ; It only compares the first letter of the word ; It limits each box to the word length ; Inside a box most answers are copied from earlier positions | 3 | A copied value needs no new comparisons, so each letter is compared only a constant number of times overall.
```
```interview
How does the Z array get built in linear time, and what does a search cost? | I keep a box that is the last prefix I found copied inside the string, from L to R. When the current index sits inside that box, I copy the value from the matching position near the start, since those letters already match. I compare new letters only when the copy would reach past R or when the index is outside the box. Each letter is compared a constant number of times, so the array costs O(n), and a word search on word plus separator plus text costs O(|W| + |T|).
Why choose the Z algorithm over plain comparison at every position? | Plain comparison can cost O(|W| * |T|) on inputs like a word made of repeated a letters followed by b. The Z array guarantees linear time because earlier work is reused through the box. The cost is one extra array as long as the concatenated string. The Z array is also a general tool: the same values answer other prefix questions, such as the shortest repeating period of a string.
My implementation returns positions that are a few characters off. What do I check? | I check the separator first. It must not appear in the word or the text, or a Z value can run across it. Then I check the conversion from a Z index to a text position, which is the index minus the word length minus the separator length. I also check that I compare Z values to the word length and that I start scanning from index 1.
```
```resources
video | Z Algorithm Z values | https://www.youtube.com/watch?v=CpZh4eF8QBw | Tushar Roy - Coding Made Simple | How the Z array is computed and used for pattern matching
article | Z-function and its calculation | https://cp-algorithms.com/string/z-function.html | cp-algorithms | Linear-time Z-function with proofs and applications
```

# algorithms/string/longest-common-substring | learn
```quiz
What does each cell of the table hold? | The longest common substring of the two prefixes ; The length of the common substring ending at those two letters ; The number of matches between the prefixes ; The position of the match in the first string | 1 | The table stores a length that ends at the current pair, not the best answer for the prefixes, which is why the largest value is tracked separately.
How does this differ from the longest common subsequence table? | It compares three strings at once ; It only works on sorted strings ; It resets the cell to zero on a mismatch ; It uses a heap instead of a table | 2 | A subsequence may skip letters, so its table keeps the best earlier value, while a substring must be contiguous and restarts at zero.
What are the time and space costs for strings of length n and m? | O(n + m) time and O(1) space ; O(n log n) time and O(n) space ; O(n * m) time and O(n + m) space ; O(n * m) time and O(n * m) space | 3 | Every cell of an n by m table is filled once, and the table itself is the memory.
```
```interview
How does the table find the longest common substring, and what does it cost? | Each cell holds the length of the common substring that ends at those two letters. If the letters match, the cell is the diagonal cell plus one, and if they differ it is zero. I remember the largest value and where it sits, then walk back diagonally to read the substring. That is O(n * m) time and O(n * m) space for strings of length n and m.
Why use this table instead of a suffix tree or a suffix automaton? | The table is short to write and easy to explain, and it is fast enough for two medium strings. A suffix structure wins when I have to answer many queries on the same text, because it is built once and then answers in linear time. For three or more strings the table needs extra dimensions, while a suffix approach generalizes more cleanly.
I passed three strings and got a substring that is not common to all three. Why? | The code in this lesson compares two strings at a time, so I have to be sure which pair it ran on. The safe way is to compare the result against the third string, or to extend the table with another dimension. Note that two strings can share a longer answer than three, so a shorter result is not automatically a bug. I would add a check that the returned substring appears in every input.
```
```resources
video | Longest Common Substring - Dynamic Programming - Intuition and explanation w/ animations | https://www.youtube.com/watch?v=hj-HDHwifWs | Nikhil Lohia | Animated walkthrough of the DP table
article | Longest common substring | https://en.wikipedia.org/wiki/Longest_common_substring | Wikipedia | Definition, DP recurrence and suffix tree alternative
```

# algorithms/string/regular-expression-matching | learn
```quiz
What does the star mean in this matcher? | Any single character ; One or more of the preceding element ; Zero or more of the preceding element ; The start of a group | 2 | The star repeats the element before it any number of times, including zero, so the element can vanish entirely.
Why does the empty string match the pattern a*b*? | Because the table starts out true everywhere ; Because a star matches exactly one character ; Because an empty pattern matches any string ; Because each starred letter can be dropped | 3 | Both letters are followed by a star, and dropping both pairs leaves the empty pattern, which matches the empty string.
In a cell under a star, what do the two moves check? | One cell left and one cell up ; Two cells left, or one row up in the same column ; Two rows up and one column to the left ; Only the diagonal cell up and left | 1 | Two cells left drops the letter and the star, and one row up uses the letter once more against a shorter string prefix.
```
```interview
How does the table decide whether a string matches a pattern, and what does it cost? | Each cell says whether the string prefix for that row matches the pattern prefix for that column. A plain letter or a dot copies the diagonal cell when the letters agree. A star has two moves. It can drop its letter and the star by looking two cells left, or use the letter once more by looking one row up when the letter matches. I fill every cell once, so it is O(len(s) * len(p)) time and space.
Why model this as a table over prefixes instead of trying every repeat count? | Trying counts means guessing how many copies of each starred letter to use, and those guesses multiply. The table records one fact per prefix pair and reuses it, so each decision is made once. That keeps the work polynomial instead of exponential. A star matching zero letters falls out naturally through the two cells left move.
My matcher returns true for every string as soon as the pattern contains a star. What do I check? | I check the first row, which holds the empty string against each pattern prefix. A star there must copy the cell two positions left, not the cell just left. If I copy from an unset or wrong cell, true spreads through the table. I also check that the star branch requires the letter match before it looks one row up, and I test a pattern like a*b against the string b.
```
```resources
video | Regular Expression Matching - Dynamic Programming Top-Down Memoization - Leetcode 10 | https://www.youtube.com/watch?v=HAA8mgxlov8 | NeetCode | Memoized solution for matching with . and *
article | Regular expression | https://en.wikipedia.org/wiki/Regular_expression | Wikipedia | Background on regex syntax and how matching is defined
```

# algorithms/math/integer-partition | learn
```quiz
How many partitions does the number 5 have? | 6 ; 7 ; 5 ; 8 | 1 | They are 5, 4+1, 3+2, 3+1+1, 2+2+1, 2+1+1+1 and 1+1+1+1+1.
In the table, each cell for summand s and target m is the sum of which two cells? | The cell above it and the cell s places to its left ; The cell above it and the cell one place to its left ; The diagonal cell and the cell above it ; The cell below it and the cell s places to its right | 0 | One term leaves out part s, the other uses one more copy of s.
Order counts in a composition. How many compositions does 3 have? | 2 ; 3 ; 4 ; 6 | 2 | They are 3, 2+1, 1+2 and 1+1+1, so four.
```
```interview
How does the partition table work and what does it cost? | Row s counts the ways to write each target using parts no larger than s. A cell either skips part s, which is the cell above, or uses it, which is the cell s places to the left. The first column is all ones because zero has one partition, the empty one, and the rest of the first row is zero. The table has n rows and n columns, so the time is O(n^2) and the space is O(n^2).
Why compute the count with a table instead of generating every partition? | Generating them means walking every partition, and their number grows very fast, far faster than any polynomial. The table counts without listing, and each cell is built once from two neighbours it already holds. It also answers every target up to n, not just n. The memory can drop to one row if I only need the final count.
The partition count from this code goes wrong for large n. What do you check? | I check the base cases first, since a wrong first row or column spreads through the whole table. I check the branch where the part is larger than the target, which must copy the cell above. When the numbers get large I check the type, because partition counts pass the exact integer range of JavaScript numbers and start rounding silently. A switch to BigInt fixes that.
```
```resources
video | Integer Partitioning with Dynamic Programming | https://www.youtube.com/watch?v=3hc-Urx4S8g | Quinston Pimenta | Code tutorial of the dynamic programming table for counting partitions
article | Partition (number theory) | https://en.wikipedia.org/wiki/Partition_(number_theory) | Wikipedia | Definition of integer partitions and the recurrences for counting them
```

# algorithms/sets/shortest-common-supersequence | learn
```quiz
For two strings, what is the length of their shortest common supersequence in terms of the longest common subsequence? | the sum of both lengths minus the LCS length ; the product of both lengths minus the LCS ; the longer length minus the LCS ; the sum of both lengths plus the LCS | 0 | Every letter appears once, and the shared letters counted by the LCS are the ones that can be written only once.
geek and eke have an LCS of ek. How long is their shortest common supersequence? | 6 ; 5 ; 4 ; 7 | 1 | Four plus three minus two is five, which matches the lesson output geeke.
After finding the LCS, how does the code assemble the supersequence? | It sorts both strings and merges the sorted results ; It repeats the LCS until both lengths match ; It walks both strings and writes their letters around the shared ones ; It runs binary search over the LCS | 2 | Letters that come before the next shared letter are emitted first, then the shared letter, and any leftovers are appended at the end.
```
```interview
How do you build a shortest common supersequence and what does it cost? | I first find the longest common subsequence of the two strings with the usual table. The answer length is the sum of both lengths minus the LCS length. To build it I walk both strings and copy letters up to the point where they agree on the next LCS letter, write that letter once, and continue. The LCS table takes O(m times n) time and space, and the walk adds only O(m + n).
Why reduce the problem to LCS instead of filling a separate table for the supersequence? | The supersequence table has its own recurrence and its own tricky cases, while the LCS code is already understood and tested. The length follows from one subtraction. The reconstruction adds a single pass over both strings. Reusing one table keeps one source of truth and one piece of code to debug.
Your supersequence contains every letter, but one input is not a subsequence of it. What do you check? | I check the order in which letters are emitted. The pointers must advance only after a letter is written, and the shared letter must be written when both pointers reach it. Leftovers from both strings have to be appended in their original order. Duplicate letters are the usual culprit, because matching the wrong copy of a repeated LCS letter reorders the rest.
```
```resources
video | Shortest Common Supersequence - Leetcode 1092 | https://www.youtube.com/watch?v=JkjQNJSxXN0 | NeetCodeIO | Solves the problem with the longest common subsequence table
video | DP 31. Shortest Common Supersequence | https://www.youtube.com/watch?v=xElxAuBcvsU | take U forward | DP on strings walkthrough of building the supersequence
article | Shortest common supersequence | https://en.wikipedia.org/wiki/Shortest_common_supersequence | Wikipedia | Definition and relation to the longest common subsequence
```

# algorithms/string/hamming-distance | learn
```quiz
How many positions differ between karolin and kathrin? | 2 ; 3 ; 4 ; 7 | 1 | The letters at the r, o and l positions differ (t, h, r in kathrin), and the other four positions match.
For two binary strings of the same length, the Hamming distance equals what? | The number of 0 bits in their OR ; The length of their longest common prefix ; The number of positions where both hold a 1 ; The number of 1 bits in their XOR | 3 | A column that differs gives a 1 in the XOR, so the count of set bits is the distance.
How does Hamming distance differ from edit distance? | It allows insertions and deletions ; It counts only substitutions and needs equal lengths ; It works only on binary strings ; It is always smaller than edit distance | 1 | Edit distance can insert, delete and substitute, while Hamming distance lines the strings up and counts mismatched columns.
```
```interview
How do you compute Hamming distance and what does it cost? | The two strings must have the same length. I walk both from the start and count the positions where the symbols differ. That is one pass, so the time is O(n) and the extra space is O(1). For binary values the same count is the number of set bits in the XOR of the two numbers.
Why use Hamming distance instead of edit distance? | Hamming distance only counts substitutions and needs equal length, so it is one linear pass with no table. Edit distance handles insertions and deletions but costs O(m times n) time and space. When the data is fixed width, such as codes, hashes or bit masks, Hamming distance is the right measure. When lengths can differ, it is not.
Hamming distance reports a huge distance between two records that look almost the same. What do you check? | I check whether one record has an extra character, because Hamming distance has no insertion, so one shift makes every later position differ. I check the encoding, since a multibyte character counts as more than one position. I check for stripped leading zeros when the values are numeric strings. Finally I check that both sides have the same length, since the function throws instead of comparing different lengths.
```
```resources
video | Hamming Distance, Leetcode 461 | https://www.youtube.com/watch?v=ocIK9LUHWoQ | Techdose | XOR and bit counting solution to LeetCode 461
article | Hamming distance | https://en.wikipedia.org/wiki/Hamming_distance | Wikipedia | Definition for strings and binary words
```
