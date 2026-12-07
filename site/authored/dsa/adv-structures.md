# data-structures/tree/segment-tree | top
This lesson is about the array version of the segment tree. You have an array of numbers and you will be asked many times, "what is the sum (or minimum, or maximum) of positions i to j?" The tree stores the answer for slices of the array (the word "segment" here means a slice of positions, such as positions 0 to 2), so any query can be assembled from a few stored answers instead of scanning every position. The opening paragraph below describes a related but different structure that stores intervals; ignore it for the code on this page.

# data-structures/tree/segment-tree | before Application
Building costs O(n): there are n - 1 internal nodes, and each one is filled with a single call to the operation. For the six numbers below that is 5 calls. A range query costs O(log n), the height of the tree. The `O(n log n)` build time stated above is only an upper bound, not the real cost.

The diagram below (not the picture above) is a sum segment tree built on [2, 5, 1, 4, 9, 3]. Each box shows the range it covers and its stored sum. The highlighted boxes are the only ones read to answer sum of positions 1 to 4.

```mermaid Segment tree on [2, 5, 1, 4, 9, 3]: the query for positions 1 to 4 reads three stored sums
flowchart TD
  N0_5[0..5 = 24]
  N0_2[0..2 = 8]
  N0_1[0..1 = 7]
  N0_0[a0 = 2]
  N1_1[a1 = 5]
  N2_2[a2 = 1]
  N3_5[3..5 = 16]
  N3_4[3..4 = 13]
  N3_3[a3 = 4]
  N4_4[a4 = 9]
  N5_5[a5 = 3]
  N0_5 --> N0_2
  N0_5 --> N3_5
  N0_2 --> N0_1
  N0_2 --> N2_2
  N0_1 --> N0_0
  N0_1 --> N1_1
  N3_5 --> N3_4
  N3_5 --> N5_5
  N3_4 --> N3_3
  N3_4 --> N4_4
  class N1_1 focus
  class N2_2 focus
  class N3_4 focus
```

Trace of the query for positions 1 to 4, visiting from the root:

| Node range | Relation to query | Action |
|---|---|---|
| [0, 5] | partly inside | split into two halves |
| [0, 2] | partly inside | split into two halves |
| [0, 1] | partly inside | split into two halves |
| [0, 0] | outside the query | skip, adds 0 |
| [1, 1] | inside the query | use stored 5 |
| [2, 2] | inside the query | use stored 1 |
| [3, 5] | partly inside | split into two halves |
| [3, 4] | inside the query | use stored 13 |
| [5, 5] | outside the query | skip, adds 0 |

The answer is 5 + 1 + 13 = 19. On six elements the saving is small, but a query only walks down two paths of the tree, so its cost follows the height (about log2 n), not the length of the range.

In the code the tree lives in a flat array. The root is at index 0, and the children of the node at index i are at 2i + 1 and 2i + 2. For the six numbers above the array is [24, 8, 16, 7, 1, 13, 3, 2, 5, null, null, 4, 9, null, null]: the size is rounded up to 15 (2 * 8 - 1) so every level is full, and the null cells are unused.

# data-structures/tree/fenwick-tree | before References
Which slice of the array each Fenwick cell stores, for the array [3, 2, 5, 1, 4, 6, 2, 7] with 1-based indexes. The lowest set bit of the index is the slice length.

| Index | Binary | Lowest set bit | Covers positions | Stored sum |
|---|---|---|---|---|
| 1 | 0001 | 1 | 1 to 1 | 3 |
| 2 | 0010 | 2 | 1 to 2 | 5 |
| 3 | 0011 | 1 | 3 to 3 | 5 |
| 4 | 0100 | 4 | 1 to 4 | 11 |
| 5 | 0101 | 1 | 5 to 5 | 4 |
| 6 | 0110 | 2 | 5 to 6 | 10 |
| 7 | 0111 | 1 | 7 to 7 | 2 |
| 8 | 1000 | 8 | 1 to 8 | 30 |

Prefix sum of the first 7 elements: start at 7 and repeatedly remove the lowest set bit (7, 6, 4, then 0). Add the cells bit[7] = 2, bit[6] = 10, bit[4] = 11. The total is 23, which matches 3 + 2 + 5 + 1 + 4 + 6 + 2 = 23.

Changing element 5 goes the other way: add the lowest set bit to the index (5, 6, 8) and update each of those cells, because each one covers position 5. Both walks take O(log n) hops.

In the code, `i & -i` is how the lowest set bit is computed: in binary, -i flips every bit of i and adds 1, so only the lowest 1 bit survives the AND. For i = 6 (0110), -6 is ...11111010, and 6 & -6 = 0010 = 2. So `i -= (i & -i)` is the "remove the lowest set bit" step from the prefix walk (7, 6, 4, 0), and `i += (i & -i)` is the "add the lowest set bit" step from the update walk (5, 6, 8). The cells called bit[...] above are `this.treeArray[...]` in the code.

To change element 5 from 4 to 9, call `increase(5, 5)`: the code adds a difference, it does not overwrite. To load the array [3, 2, 5, 1, 4, 6, 2, 7], start from an empty tree of size 8 and call `increase(i, value)` for each position; the cells then hold the Stored sum column above.

# data-structures/bloom-filter | after Making the filter
A "maybe" is never a guarantee, even when only one item has been inserted. A different item can land on exactly the same positions as that one item, and the filter would still answer "maybe". Only a "no" is certain.

# data-structures/bloom-filter | before False Positives
A tiny filter with m = 10 bits and k = 2 hash functions. The hash positions here are made up for the example, and they show how a false positive happens.

| Step | Hash positions | Bits set afterwards (positions 0 to 9) | Answer |
|---|---|---|---|
| Insert "cat" | 1 and 4 | 0100100000 | stored |
| Insert "dog" | 4 and 7 | 0100100100 | stored |
| Search "fox" | 2 and 4 | 0100100100 | bit 2 is 0, so definitely not in the set |
| Search "bird" | 1 and 7 | 0100100100 | both bits are 1, so possibly in the set (a false positive: "bird" was never inserted) |

# data-structures/bloom-filter | after False Positives
Worked example: k = 3, m = 100 bits, n = 10 items. kn/m = 0.3, e^-0.3 = 0.741, 1 - 0.741 = 0.259, and 0.259^3 = 0.017. About 1.7% of searches for items never inserted will wrongly say "maybe". (e is the constant 2.718..., and the error rate climbs as the filter fills, because n grows.) That matches the chart below: m/n = 10 gives 1.7%.

The false positive formula from this lesson with k = 3 hash functions, computed for different filter sizes per stored item (m divided by n). More bits per item sharply cuts the error rate.

```mermaid False positive rate (percent) for k = 3 as bits per item grow, computed from the formula above
xychart-beta
  x-axis "bits per item (m / n)" [4, 6, 8, 10, 12, 16]
  y-axis "false positive rate in percent" 0 --> 20
  line "k = 3" [14.7, 6.1, 3.1, 1.7, 1.1, 0.5]
```

# algorithms/cryptography/polynomial-hash | after Polynomial String Hashing
Horner's method on the word `ace` with base 26 and letter values a = 1, c = 3, e = 5 (no modulo, because the numbers are small). Each step multiplies the hash so far by the base and adds the next letter.

| Letter | Value | Step | Hash so far |
|---|---|---|---|
| a | 1 | 0 * 26 + 1 | 1 |
| c | 3 | 1 * 26 + 3 | 29 |
| e | 5 | 29 * 26 + 5 | 759 |

The result 759 equals 1 * 26^2 + 3 * 26 + 5 = 759, the formula in the lesson.

Rolling that window one letter along the text `aceb`, from `ace` to `ceb` (b = 2): remove the leading letter's share, shift, add the new letter. (759 - 1 * 676) * 26 + 2 = 2160. Hashing `ceb` from scratch gives 3 * 676 + 5 * 26 + 2 = 2160, the same number, but the rolled update took one subtraction, one multiplication and one addition instead of redoing the whole window.

A correction to the formula above: for the symbols s0 to sk (k + 1 of them), the first term is s0 * p^k, not p^(k-1). In the three-letter `ace` example, the first letter gets the highest power, 2.

Now the same roll with a modulus. Use M = 101 and keep base 26. hash(`ace`) = 759 mod 101 = 52. To roll to `ceb`, the leading letter's share is 1 * 26^2 mod 101 = 70, and 52 - 70 is negative (-18). So the code adds M first: 52 + 101 - 70 = 83, then multiplies by 26 and adds b = 2, giving 2160, and 2160 mod 101 = 39. Hashing `ceb` from scratch also gives 39.

In JavaScript the problem with long keys is not an int overflow. Numbers are floats that stay exact only up to 9,007,199,254,740,991 (Number.MAX_SAFE_INTEGER). A 15-character key with base 13 already goes past that, and the result silently becomes inexact.

# algorithms/cryptography/polynomial-hash | before Code
A *multiset* is a collection where order is ignored but repeats count, and *overflow* means a number grew too big to store exactly. *Rabin-Karp* is a string search that hashes the pattern once and rolls a same-length window along the text, comparing hashes instead of letters.

Three warnings before the code. First, `SimplePolynomialHash` runs the polynomial the other way round: the first letter gets the lowest power of the base, so rolling removes it by subtracting and dividing by the base, then adds the new letter times base^(length - 1). The result is a valid hash, just not the same number as the Horner version above. Second, it never uses a modulus, so it only works for short words, and division cannot be undone modulo M. `PolynomialHash` uses the Horner order and a modulus, which is the one Rabin-Karp uses.

Third, the defaults in `PolynomialHash` (base 37, modulus 101) are tiny so the numbers stay readable. With M = 101 only 101 different hash values exist, so any two different words collide about 1 time in 101. Real uses pick a large prime M, such as 1,000,000,007.

# data-structures/bloom-filter | top
The filter is named after Burton Bloom, who described it in 1970 for problems where storing every item exactly would need too much memory.

# data-structures/bloom-filter | after Code
These three hash functions are written for readability. The first two share the same multiplier, so their results move together, and the real false positive rate will be somewhat higher than the formula predicts. The formula assumes the k hash functions are independent, so production filters use strong, well-mixed hashes (or derive k positions from two good hashes).

# data-structures/tree/avl-tree | replace
An AVL tree is a binary search tree that keeps the heights of any node's two subtrees within one of each other and repairs a violation with a rotation. That holds the height near 1.44 times the base 2 logarithm of n, so search, insert and delete are O(log n) in the worst case. Interviews ask for the balance factor, the four rotation cases and when a hash map is better.

## The idea
The balance factor of a node is the height of its left subtree minus the height of its right subtree, with a missing child counted as 0. Only -1, 0 and 1 are allowed. Insert 1, 2, 3 in order: after two keys the tree is 1 with right child 2. The third key hangs under 2, so the right side of 1 is two levels tall and its factor is 0 - 2 = -2. The heavy child 2 also leans right, the Right-Right case, so one left rotation lifts 2 above 1 and the height falls from 3 to 2.

A rotation keeps the in-order order because it only changes which of three keys sits on top. The four cases depend on the lean of the heavy child; the double cases fire when the heavy child leans the opposite way from the heavy side.

| Case | Shape at the unbalanced node | Fix |
| --- | --- | --- |
| LL | left child is left heavy, or balanced | one right rotation at the node |
| RR | right child is right heavy, or balanced | one left rotation at the node |
| LR | left child is right heavy | left rotation at the child, then right at the node |
| RL | right child is left heavy | right rotation at the child, then left at the node |

Two traces. Insert 3, 2, 1: node 3 has factor 2, its left child 2 has factor 1, so LL and one right rotation makes 2 the root with 1 and 3 below. Insert 3, 1, 2: node 3 has factor 2, its child 1 has factor -1, so LR: rotate left at 1, then right at 3, and 2 lands on top.

```mermaid Reading the balance factor and the lean of the heavy child is enough to pick the rotation, which is why the repair is a constant number of pointer changes
flowchart LR
  A["node out of balance"] --> B["factor 2: left heavy"]
  B --> D["child 1 or 0: LL, rotate right"]
  B --> E["child -1: LR, rotate left then right"]
  A --> C["factor -2: right heavy"]
  C --> F["child -1 or 0: RR, rotate left"]
  C --> G["child 1: RL, rotate right then left"]
  class D,F good
  class E,G warn
```

## Step by step
1. Insert the key as in a plain search tree.
2. Walk up from the new node, or the parent of a removed node, updating heights and factors.
3. At the first node with a factor of 2 or -2, apply the table's rotation for its child's lean.
4. After an insert, stop: one rotation restores that subtree's height.

A delete can break the balance at several ancestors, so its walk continues to the root. This listing balances the root only after a delete, and its single rotations reattach the new subtree root on a fixed side whatever side the old one was on. Read the code for the shape. The listing also skips the case where the heavy child has factor 0, which only arises on delete, and it names rotations by case: `rotateLeftLeft` is the right rotation for LL and `rotateRightRight` is the left rotation for RR.

## Cost
Search is O(log n) in the worst case, because the height is bounded by about 1.44 times log base 2 of n. An insert pays O(log n) for the walk and at most one rotation. A delete may rotate at every level on the way up. Space is O(n) for the nodes, one height field each, and O(log n) for the recursion.

Not worth it for exact-key lookups with no ordering. A hash map gives O(1) on average, uses less memory per key and needs no rotations. The tree earns its cost when the order is the product: ranges, sorted output, the next key above a value, or a worst-case bound a hash map cannot give.

## In interviews
Usual tasks: define the balance factor, name the rotation for an insert sequence, draw the tree after inserting 1 to 7 in order, and argue the height bound. The comparison question is AVL against red-black: AVL is shorter, which suits read-heavy work, while red-black rotates less, which suits write-heavy maps. Edge cases are duplicate keys, a delete needing several rotations, and a heavy child whose own factor is 0. The mistake is rotating the wrong node or skipping the height updates, so the next check reads stale numbers.

## Common mistake
A double case needs the rotation at the child first. Insert 3, 1, 2 and rotate right at 3 straight away: 1 becomes the root, 3 its right child with 2 below, and the tree is as lopsided as before. The fix is to read the child's factor first. A negative factor on the left child of a left-heavy node means LR, so rotate left at the child to line the leans up, then rotate right at the node, and the middle key (2 here) lands on top.

# data-structures/tree/avl-tree | learn
```quiz
How is the balance factor of a node defined? | Right subtree height minus left subtree height ; Number of nodes on the left minus the right ; Left subtree height minus right subtree height ; Height of the tree minus the depth of the node | 2 | An AVL tree keeps left height minus right height at -1, 0 or 1.
Insert 1, then 2, then 3 into an empty AVL tree. Which key is the root afterwards? | 1 ; 2 ; 3 ; 1, with 2 and 3 as children | 1 | The third insert leaves node 1 two levels heavier on the right, so one left rotation lifts 2 to the root.
Which is the tightest bound on the height of an AVL tree holding n keys? | Exactly log base 2 of n ; At most half of n ; At most twice log base 2 of n ; At most about 1.44 times log base 2 of n | 3 | The height bound comes from the smallest possible AVL tree of a given height, and it sits about 1.44 times the logarithm.
```
```interview
What does an AVL tree keep track of to stay balanced? | Each node keeps the heights of its subtrees, or enough to derive them, and the balance factor is left height minus right height. After an insert or delete I walk back up and check that factor. Outside -1 to 1, the node is rotated and the heights are fixed as the rotation runs. That keeps the height of the whole tree close to log base 2 of n.
An AVL tree or a hash map for a read-heavy index? | The hash map wins on a single exact lookup, at O(1) on average, and uses less memory per key. The AVL tree keeps keys sorted, so it also answers ranges and neighbours, and it holds O(log n) in the worst case where a hash map can degrade. If the workload is range scans and ordered iteration, the AVL tree is the fit. If it is point lookups only, I would not pay for rotations.
Inserts into my AVL tree get slow after a while. What do I check? | I check that heights are updated inside each rotation, because stale heights make the balance checks useless and can turn the tree into a list. I also count rotations, since an insert needs at most one rotation and a count well above that means the wrong node is being checked. A lost parent link after a rotation shows up as a missing subtree or a walk that never reaches the root. A test that inserts sorted keys and asserts the height stays logarithmic finds all three.
```
```resources
video | AVL tree insertion | https://www.youtube.com/watch?v=1QSYxIKXXP4 | WilliamFiset | Shows balance factors and the rotations used after insertion
article | AVL Tree | https://www.programiz.com/dsa/avl-tree | Programiz | Rotations, balance factor and insert and delete with code
tool | AVL Tree visualisation | https://www.cs.usfca.edu/~galles/visualization/AVLtree.html | David Galles | Animated AVL insert and delete with rotations
```

# data-structures/tree/red-black-tree | replace
A red-black tree is a binary search tree with one extra bit per node, its colour, and five rules that keep the longest root to leaf path at most twice the shortest. That gives O(log n) operations in the worst case with fewer rotations than an AVL tree, which is why `TreeMap` and the common C++ library maps use it. Interviews ask for the properties, the height bound and how a red uncle differs from a black one.

## The idea
The five properties are:

1. Every node is red or black.
2. The root is black.
3. Every missing child is black, so the null pointers at the ends of paths count as black leaves.
4. A red node has only black children, so two red nodes never sit in a row.
5. Every path from a node down to a missing child holds the same number of black nodes.

Insert 10, 5, 15 and 1: 10 is the black root, 5 and 15 arrive red, then 1 arrives red under red 5. The repair recolours 5 and 15 black and 10 red, then black again as root. The result is a black 10 with black children 5 and 15 and a red 1 under 5, so every path from 10 passes two black nodes.

The tree stays shallow in a way a plain tree cannot. It is also a 2-3-4 tree read sideways: a black node with one red child is a 3-node, with two red children a 4-node. In that reading, recolouring is a split of an overfull node and a rotation only reshapes a node without changing the 2-3-4 tree.

## Step by step
A new node is painted red, then one repair step runs.

| Step | Insert | Violation | Repair | Colours after |
| --- | --- | --- | --- | --- |
| 1 | 10 | none, root | paint black | 10 black |
| 2 | 5 | parent 10 is black | none | 10 black, 5 red |
| 3 | 15 | parent 10 is black | none | 10 black, 5 red, 15 red |
| 4 | 1 | parent 5 is red, uncle 15 is red | recolour 5 and 15 black, 10 red, then black as root | 10 black, 5 black, 15 black, 1 red |

The uncle is the parent's sibling, the grandparent's other child; its colour picks the branch.

| Uncle | Repair | Rotations |
| --- | --- | --- |
| red | recolour parent and uncle black and the grandparent red, then repeat the check at the grandparent | none |
| black or missing | rotate once when the node is on the same side as its parent, twice when it is on the other side, then colour the new subtree root black and the old grandparent red | one or two |

Black uncle: insert 10, 5, 3. Node 3 is red under red 5, the uncle is missing, and both are left children, so one right rotation at 10 makes 5 the root, black, with red 3 and red 10 below. A missing uncle counts as black because every missing child is a black leaf.

```mermaid Insertion repair: only the red-uncle branch repeats, and the black-uncle branch ends with a rotation
flowchart TD
  N["new node is red"] --> P["parent red?"]
  P -->|no| D["done"]
  P -->|yes| U["uncle red?"]
  U -->|yes| R["recolour, repeat"]
  U -->|no| S["same side as parent?"]
  S -->|yes| L["rotate once"]
  S -->|no| T["rotate twice"]
  class R warn
  class L,T good
```

## Cost
Search costs the height, at most twice the base 2 logarithm of (n + 1): a tree of black height b has at least two to the power b minus one keys, so b is at most log base 2 of (n + 1), and no two reds in a row double that at most. Every operation is O(log n) in the worst case, insert and delete included.

Repair work is small. An insert needs at most two rotations, because recolouring can climb the tree but a rotation ends the climb, and a delete needs at most three. Space is O(n) for the nodes and one bit per node, cheaper than an AVL height field. The price is a taller tree than AVL's and a long delete case analysis, so this listing implements insert only and its `remove` throws.

## In interviews
The properties, the height bound and the AVL comparison are the usual questions. A common task is to insert a short sequence and repair by hand, so you need both uncle branches and the four rotation shapes. Full delete is rarely asked; if it comes up, say there are four cases that mirror insert and that the hard one is the double black node. Edge cases are inserting the root, a missing uncle and a grandparent that is the root. The mistake is recolouring the grandparent without noticing it is the root.

## Common mistake
Stopping after the recolour and leaving a red root. Insert 10, 5, 15 and 1, then stop half way: 10 is red at the top, which breaks the second property outright. The fix is to never leave the root red. The listing does this by returning early when the grandparent is the root, instead of recolouring it, by calling `makeNodeBlack` on a new root after a rotation, and with a `balance` call that returns at once when the parent is black.

# data-structures/tree/red-black-tree | learn
```quiz
Which set of rules must a red-black tree satisfy? | Root red, leaves black, equal node counts on every path ; Every node black, heights within one level ; Root black, no red node with a red child, equal black height on every path ; Alternating colours on every root to leaf path | 2 | Those rules plus black missing children give the height bound of about twice the logarithm.
A red-black tree can be read as a binary form of which structure? | A 2-3-4 tree ; A binary heap ; A trie of keys ; A skip list | 0 | A black node with one red child is a 3-node, and with two red children a 4-node.
Which is the tightest bound on the height of a red-black tree holding n keys? | At most the base 2 log of n ; At most about twice the base 2 log of n ; At most half of n ; At most the square root of n | 1 | Equal black heights and no two reds in a row allow a longest path of at most twice the shortest.
```
```interview
Why does a red-black tree guarantee O(log n) for every operation? | The colour rules force every path from the root to a missing child to hold the same number of black nodes. A red node cannot have a red child, so no path has two reds in a row and the longest path is at most twice the shortest. That puts the height at most twice the base 2 log of (n + 1). Every operation walks one root to leaf path, so each costs O(log n).
Where does a red-black tree beat an AVL tree? | A red-black tree allows a looser balance, so it grows taller but needs fewer rotations. An insert needs at most two rotations and a delete at most three, while an AVL delete can rotate at every level on the way up. That makes it the better choice for write-heavy ordered maps, which is why TreeMap and the C++ library maps use it. The AVL tree still wins on lookup-heavy work, because its height is lower.
My red-black insert passes the colour test but fails a black height check. What do I look at? | I check that a missing child is counted as a black leaf, since that is where most black height bugs hide. I check that recolouring the grandparent never leaves the root red, because the root must stay black. After a black-uncle rotation the new subtree root must be black and the old grandparent red, and the repair must stop there. Printing the colours level by level with the black count per path finds the first insert that breaks a rule.
```
```resources
video | Red-black trees in 4 minutes - Intro | https://www.youtube.com/watch?v=qvZGUFHWChY | Michael Sambol | Short introduction to the red-black properties
article | Red-Black Tree | https://www.programiz.com/dsa/red-black-tree | Programiz | Properties, rotations and insert and delete cases
tool | Red-Black Tree visualisation | https://www.cs.usfca.edu/~galles/visualization/RedBlack.html | David Galles | Animated red-black insert and delete
```

# data-structures/tree/segment-tree | learn
```quiz
The array holds 5 numbers. The flat tree array is rounded to a full power of two. How many cells does it allocate? | 9 ; 11 ; 13 ; 15 | 3 | The 5 leaves are rounded up to 8, and a full tree over 8 leaves needs 2 times 8 minus 1 cells.
What does building the tree cost, in the array form the lesson uses? | O(n) ; O(log n) ; O(n squared) ; O(n log n) | 0 | There are n minus 1 internal nodes and each one is filled by a single call to the operation, so the build is linear.
A query covers a node's whole range. What does the code do? | Splits the range again ; Returns the stored value at once ; Scans the leaves below it ; Returns the fallback value | 1 | Full overlap is one of the two stop cases, and the stored value already holds the answer for that slice.
```
```interview
How does a segment tree answer a range sum, and what does it cost? | Each node holds the operation applied to one slice of the array, and the root covers the whole array. A query has three cases: outside the range returns the fallback, fully inside returns the stored value, and partial overlap goes to both children. Only the two boundary paths are walked, so a query costs O of log n. The build costs O of n, and the flat array needs about 2n cells.
Why not use a prefix sum array for range sums? | A prefix sum array answers a range in O of 1 with a single subtraction, which beats the tree. The problem is an update, because changing one element forces every later prefix to change, which is O of n. A segment tree pays O of log n for both jobs, so it wins when the data changes between queries. If the array never changes, prefix sums are simpler and I would say so.
A query returns the fallback value for a range that clearly has numbers. What do you check? | The fallback leaking out means a partial overlap was treated as no overlap. I check the two stop tests first, because swapped comparisons send a valid slice down the outside branch. Then I check the child indexes, since a wrong offset makes both children point at one node. A query over the whole array must return the root value, which shows whether the tree or the query is wrong.
```
```resources
video | Segment Tree Data Structure - Min Max Queries - Java source code | https://www.youtube.com/watch?v=xztU7lmDLv8 | Stable Sort | Segment tree for range min and max queries with Java code
article | Segment Tree | https://cp-algorithms.com/data_structures/segment_tree.html | cp-algorithms | Build, query, point update and lazy propagation
tool | VisuAlgo Segment Tree | https://visualgo.net/en/segmenttree | VisuAlgo | Interactive range queries and updates
```

# data-structures/tree/fenwick-tree | learn
```quiz
In the tree over 8 elements, which cells does an update at position 5 touch? | 5, 6 and 8 ; 5, 7 and 8 ; 4 and 5 ; 5, 6 and 7 | 0 | Adding the lowest set bit gives 5, then 6, then 8, and each of those cells covers position 5.
What does one cell hold? | One element of the array ; A sum over a slice of the array ; The running total from the start ; The count of items below it | 1 | The lowest set bit of the index sets the slice length, so cell 4 covers positions 1 to 4 and cell 6 covers 5 to 6.
Which costs does the structure give for update and prefix sum? | O(1) then O(n) ; O(n) then O(1) ; O(log n) then O(n) ; O(log n) for both | 3 | The two walks each touch about log n cells, which is the balance the structure exists to give.
```
```interview
How does a Fenwick tree answer a prefix sum, and why is it fast? | Each cell holds the sum of a short slice of the array, and the slice length is the lowest set bit of the index. For a prefix sum I start at the index and keep clearing the lowest set bit, adding each cell on the way to zero. That walk visits about log n cells. An update walks the other way, adding the lowest set bit, and touches the same order of cells.
Why use this instead of a prefix sum array or a segment tree? | A prefix sum array answers a range in O of 1 but costs O of n per update, so it fails when data changes. A segment tree also gives O of log n and works for min, max and any other operation. A Fenwick tree only sums, but it needs less memory and a few lines per operation, so the constants are better. I choose it when the operation is addition and the array is large.
A range query returns a wrong total after one update. What do you check? | I check the update walk first, because it must add to every cell that covers the position, stepping by the lowest set bit. Then I check that indexes are one based, since a value at 0 makes the walk stand still and the update never ends. I also confirm that increase adds a difference rather than overwriting the value. Printing the tree after one update on a small array shows all three.
```
```resources
video | Fenwick Tree range queries | https://www.youtube.com/watch?v=RgITNht_f4Q | WilliamFiset | How the lowest set bit decides which range each cell covers
article | Fenwick Tree | https://cp-algorithms.com/data_structures/fenwick.html | cp-algorithms | Prefix sums with point updates, plus range update variants
tool | VisuAlgo Fenwick Tree | https://visualgo.net/en/fenwicktree | VisuAlgo | Interactive Fenwick tree updates and queries
```

# data-structures/bloom-filter | learn
```quiz
A lookup returns false. What does that prove? | The item was never inserted ; The item was inserted at least once ; The filter is more than half full ; The hash functions disagreed | 0 | A single zero bit can only come from an item that was never inserted, since inserts never clear bits.
Why is deletion not supported? | The bit array cannot be resized ; Hashes change after every insert ; Clearing a bit could erase evidence of other items ; Deletion would need a second array | 2 | Bits are shared between items, so clearing one for a removed item can turn a real member into a definite no.
Which change lowers the false positive rate? | Using a smaller bit array ; Storing more bits for each item ; Inserting each item twice ; Searching with only one hash | 1 | More bits per item leaves room between the set bits, which cuts the chance that an absent item finds them all set.
```
```interview
How do insert and lookup work, and what does each cost? | The filter is a bit array of m bits with k hash functions. On insert I hash the item k times and set those k bits to one. On lookup I hash the same way, and if any bit is zero the item was never inserted. If all are one the answer is maybe, because other items may have set those bits. Both operations are O(k), which is treated as O(1).
Why use a Bloom filter instead of a hash set? | A hash set stores every key, so memory grows with the number of items and with key length. A Bloom filter needs only a few bits per item and gives a fast no for items that were never added. I use it when a small false positive rate is acceptable, for example to skip disk reads or to filter seen articles. If I need exact answers or deletion, a hash set is the right tool.
My false positive rate in production is much higher than the formula predicted. What do I check? | I check how many items are actually in the filter, since the rate climbs as n grows and the filter fills. Then I check the ratio of bits to items and the number of hash functions, using the formula to see what rate those values allow. I also check that the hash functions are independent, because the formula assumes that. Weak or correlated hashes give a higher rate than predicted.
```
```resources
video | Bloom Filters Explained by Example | https://www.youtube.com/watch?v=gBygn3cVP80 | Hussein Nasser | Worked example of inserts, lookups and false positives
article | Bloom filter | https://en.wikipedia.org/wiki/Bloom_filter | Wikipedia | Definition, false positive rate and sizing
tool | Bloom Filters by Example | https://llimllib.github.io/bloomfilter-tutorial/ | llimllib | Interactive page to add words and see bits set
```

# algorithms/cryptography/polynomial-hash | learn
```quiz
Why does the Horner hash apply the modulus inside the loop instead of once at the end? | To make the hash depend on the order of letters ; To keep every hash value odd ; To stop the running number growing past the exact integer range ; To allow a different base for each letter | 2 | Applying the modulo at each step gives the same final value while keeping the working number small.
Hashing ace with base 26 and letters a=1, c=3, e=5 gives 759. What does rolling the window to ceb give? | 2160 ; 2080 ; 2210 ; 759 | 0 | Removing the share of a leaves 83, times 26 plus b=2 gives 2160.
The hash uses modulus 101. How often do two different words collide? | Almost never ; About 1 in 2 ; About 1 in 101 ; About 1 in 10 | 2 | Only 101 different values exist, so any two words match with probability near 1 in 101.
```
```interview
How does a polynomial rolling hash work and what does it cost? | I treat the letters as coefficients of a polynomial and evaluate it at a fixed base, modulo a large number. Horner's rule does that in one pass with a multiply and an add per letter, so hashing a word of length L is O(L). The rolling update removes the leading letter and adds the new one, which is O(1) when I compute base^(L-1) once up front. The lesson code recomputes that power in a loop on every roll, so each roll there is O(L). With the power stored, the extra space is O(1).
Why use a rolling hash instead of hashing every window from scratch? | Hashing every window separately makes a search over a text of length n cost O(n times m), because each of the n windows takes m steps. With the leading power precomputed, each roll is O(1), so the scan is O(n + m) on average. The price is accepting that hashes can collide. That is why a match is confirmed letter by letter before it is reported. The lesson code recomputes the power on each roll, so it would not reach that bound until the power is stored.
Your rolling hash search reports matches that are not there. What do you check? | I check whether the candidates are compared letter by letter after the hashes match, since a hash match is only a hint. I check the modulus and base, because a small modulus like 101 collides often and real code takes a large prime. I also check the arithmetic, since the subtraction can go negative and the code needs to add the modulus first. In JavaScript I check the size of the numbers against the safe integer limit.
```
```resources
video | L03: Polynomial Rolling Hash | https://www.youtube.com/watch?v=eeiSPXCzUiE | CodeNCode | Polynomial rolling hash for strings
article | String Hashing | https://cp-algorithms.com/string/string-hashing.html | cp-algorithms | Polynomial hash definition, collisions and choice of base and modulus
article | Rolling hash | https://en.wikipedia.org/wiki/Rolling_hash | Wikipedia | Rolling hashes and their use in Rabin-Karp
```
