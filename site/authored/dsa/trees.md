# data-structures/tree | before Code
```mermaid Tree words on one tree: A is the root, B and C are its children, and the leaves have no children
flowchart TD
  A[A root] --> B[B]
  A --> C[C]
  B --> D[D leaf]
  B --> E[E leaf]
  C --> F[F leaf]
  C --> G[G leaf]
  class A focus
  class D good
  class E good
  class F good
  class G good
```

| Word | Meaning | In this tree |
| --- | --- | --- |
| Root | the one node with no parent | A |
| Parent and child | a node and the nodes directly below it | B is the parent of D and E |
| Leaf | a node with no children | D, E, F, G |
| Subtree | a node together with everything below it | the subtree at C is C, F, G |
| Depth | edges from the root down to the node | A is 0, B is 1, D is 2 |
| Height | edges on the longest path from root to a leaf | 2 |

In the picture above, two different nodes are labeled 2 and two are labeled 5. A label is a value stored in a node, not a name, so many nodes can hold the same value. This is why the table above names nodes with letters.

The code below is a binary tree node: a tree where each node has at most two children, called `left` and `right`. A general tree can have any number of children, but binary trees are the ones the rest of this chapter uses. `height` and `balanceFactor` (left height minus right height) matter later for balanced trees, `uncle` is used by red-black trees, and `meta` and `nodeComparator` are bookkeeping you can ignore for now. The one method to read closely is `traverseInOrder`, which visits the left subtree, then the node, then the right subtree.

# algorithms/tree/depth-first-search | after Overview
```mermaid Depth-first on a small tree: each box shows the node value and when enterNode reaches it, so the search dives to the leftmost leaf before it comes back up
flowchart TD
  n4[4 entered 1st] --> n2[2 entered 2nd]
  n4 --> n6[6 entered 5th]
  n2 --> n1[1 entered 3rd]
  n2 --> n3[3 entered 4th]
  n6 --> n5[5 entered 6th]
  n6 --> n7[7 entered 7th]
  class n4 focus
```

# algorithms/tree/depth-first-search | before Code
Each call to `depthFirstSearchRecursive` is on the call stack until it has finished both children. Trace on the tree above, with the stack shown from root to current node:

| Step | Callback | Stack after the step |
| --- | --- | --- |
| 1 | enterNode(4) | 4 |
| 2 | enterNode(2) | 4 > 2 |
| 3 | enterNode(1) | 4 > 2 > 1 |
| 4 | leaveNode(1) | 4 > 2 |
| 5 | enterNode(3) | 4 > 2 > 3 |
| 6 | leaveNode(3) | 4 > 2 |
| 7 | leaveNode(2) | 4 |
| 8 | enterNode(6) | 4 > 6 |
| 9 | enterNode(5) | 4 > 6 > 5 |
| 10 | leaveNode(5) | 4 > 6 |
| 11 | enterNode(7) | 4 > 6 > 7 |
| 12 | leaveNode(7) | 4 > 6 |
| 13 | leaveNode(6) | 4 |
| 14 | leaveNode(4) | empty |

The same walk gives three orders, depending on when the node is read:

| Order | When the node is read | Result on this tree |
| --- | --- | --- |
| Pre-order | on enterNode, before the children | 4, 2, 1, 3, 6, 5, 7 |
| In-order | between the left and right child | 1, 2, 3, 4, 5, 6, 7 |
| Post-order | on leaveNode, after the children | 1, 3, 2, 5, 7, 6, 4 |

The code gives enterNode and leaveNode, so pre-order and post-order come straight from it. In-order needs a read between the two recursive calls.

The in-order list here is sorted only because every left child on this tree is smaller than its parent and every right child is larger (it is a binary search tree, see the next lessons). On a tree with 7 as the left child of 4, in-order gives 7, 4. In-order also only makes sense for binary trees, where each node has a left and a right child. In the code, `allowTraversal` is an optional filter: return false from it to skip a child and its whole subtree.

# algorithms/tree/breadth-first-search | after Overview
```mermaid Breadth-first on the same tree: each box shows the node value and when it is dequeued, so whole levels finish before the next one starts
flowchart TD
  n4[4 visited 1st] --> n2[2 visited 2nd]
  n4 --> n6[6 visited 3rd]
  n2 --> n1[1 visited 4th]
  n2 --> n3[3 visited 5th]
  n6 --> n5[5 visited 6th]
  n6 --> n7[7 visited 7th]
  class n4 focus
```

# algorithms/tree/breadth-first-search | before Code
The queue holds the nodes waiting to be visited, oldest first. Each step takes one from the front and adds its children to the back. Trace of `breadthFirstSearch` on the tree above:

| Visit order | Dequeued node | Children added | Queue afterwards |
| --- | --- | --- | --- |
| 1 | 4 | 2, 6 | 2, 6 |
| 2 | 2 | 1, 3 | 6, 1, 3 |
| 3 | 6 | 5, 7 | 1, 3, 5, 7 |
| 4 | 1 | none | 3, 5, 7 |
| 5 | 3 | none | 5, 7 |
| 6 | 5 | none | 7 |
| 7 | 7 | none | empty |

Because new children join the back, every node of one level leaves the queue before any node of the next level.

# algorithms/tree/breadth-first-search | after Pseudocode
Read every `= ø` in this pseudocode as "is not empty". The loop runs while there is a node to visit, and a child is queued only if it exists. The JavaScript below says the same with `while (!nodeQueue.isEmpty())` and `if (currentNode.left ...)`.

# data-structures/tree/binary-search-tree | after Pseudocode for Basic Operations
Searches in the tree of the picture above, built by inserting 8, 3, 10, 1, 6, 14, 4, 7, 13 in that order. Each comparison discards one whole side.

| Search for | Comparisons along the way | Result |
| --- | --- | --- |
| 7 | 7 is less than 8, go left; 7 is greater than 3, go right; 7 is greater than 6, go right; 7 equals 7 | found |
| 5 | 5 is less than 8, go left; 5 is greater than 3, go right; 5 is less than 6, go left; 5 is greater than 4, go right; nothing there | not found |

Deleting a node depends on how many children it has, as in the `remove` pseudocode:

| Node to remove | What remove does |
| --- | --- |
| No children (a leaf) | cut it off from its parent |
| One child | link its parent straight to that child |
| Two children | copy the smallest value of its right subtree into it, then remove that smaller node |

The JavaScript differs from the pseudocode in two ways. `remove` throws an error for a value that is not in the tree, rather than returning false. `insert` ignores a value that is already stored, while the pseudocode places it in the right subtree.

In the two-children case the pseudocode calls `remove` again for the successor, and both calls subtract 1 from `count`, so one deletion lowers `count` by 2. Treat the extra `count ← count - 1` as a bug: in a real version only the outermost call should change `count`.

In `findMin` and `findMax` above, the precondition should say the root is not empty, and the last line should read `return findMin(root.left)` (and `return findMax(root.right)`), because without `return` the answer is lost when the smallest value is deeper than the first level.

The JavaScript below has a related flaw. After a delete, a promoted node's `parent` link can be stale: `replaceChild` leaves it pointing at the deleted node, and `remove` sets `parent` to null on the node it was called on even when that node stays in the tree (the two-children case). Removing that node later can then return true without removing it, or leave an empty node behind. The pseudocode avoids this by finding the parent again with `findParent` each time. A production version would set `childNode.parent = parent` after `replaceChild` and would not clear `parent` on a node that stays in the tree.

# data-structures/tree/binary-search-tree | before Pseudocode for Basic Operations
```mermaid The O(log n) cost assumes a balanced shape: inserting already sorted keys builds a chain, and then a search can take n comparisons
xychart-beta
  x-axis "keys stored n" [7, 15, 31, 63, 127]
  y-axis "worst comparisons" 0 --> 127
  line "sorted insertion (chain)" [7, 15, 31, 63, 127]
  line "balanced tree" [3, 4, 5, 6, 7]
```

# data-structures/heap | top
A heap is a tree where every parent is ordered against its children, so the smallest (min-heap) or largest (max-heap) item always sits at the top. That gives you the best item in O(1) and lets you insert or remove in O(log n). For a million items, log n is about 20 steps.

The table below compares many heap variants. You only need the Binary row for now, because that is the one the code and the examples on this page use. The other rows show that fancier heaps trade simplicity for faster insert or merge. Some entries are amortized (averaged over many calls), not per-call worst case.

# data-structures/heap | before Implementation
An array can hold a tree because the positions follow a rule. The children of the item at index i sit at 2i + 1 and 2i + 2, and its parent sits at floor((i - 1) / 2). In `2, 4, 5, 9, 7, 8` the item at index 2 (the 5) has one child, at index 5 (the 8), and index 3 (the 9) has parent index 1 (the 4).

A min-heap stored as an array, starting from `2, 4, 5, 9, 7, 8`. To add 1, put it at the end and swap it upward while its parent is larger ("bubble up"):

| Step | What happens | Array afterwards |
| --- | --- | --- |
| 1 | add 1 at the end | 2, 4, 5, 9, 7, 8, 1 |
| 2 | parent 5 is larger than 1, swap | 2, 4, 1, 9, 7, 8, 5 |
| 3 | parent 2 is larger than 1, swap | 1, 4, 2, 9, 7, 8, 5 |

Removing the smallest item (poll) then works from the top. The last item takes the root's place and swaps downward with its smaller child ("sift down"). The root removed here is 1.

| Step | What happens | Array afterwards |
| --- | --- | --- |
| 1 | remove root 1, move last item 5 to the root | 5, 4, 2, 9, 7, 8 |
| 2 | 5 is larger than its smaller child 2, swap | 2, 4, 5, 9, 7, 8 |
| 3 | 5 has only one child, 8, and 5 is not larger than 8, stop | 2, 4, 5, 9, 7, 8 |

Each swap moves one level, and a heap of n items has about log2(n) levels, which is where the O(log n) cost of insert and delete comes from.

# data-structures/heap | after Implementation
One catch in the ad hoc versions: do not pass a starting array to the constructor. `new MinHeapAdhoc([3, 1, 2])` throws a TypeError, because the constructor hands `this.add` to `forEach` without binding it. Create the heap empty and call `add` for each value instead, or change that line to `heap.forEach((x) => this.add(x));`.

# data-structures/priority-queue | before Code
The code below is a min-heap that compares priorities, so the smallest priority number is served first. Four tasks are added in this order and then removed one by one:

| Order added | Task | Priority |
| --- | --- | --- |
| 1 | send email | 3 |
| 2 | fix crash | 1 |
| 3 | write report | 2 |
| 4 | back up disk | 5 |

| Order served | Task | Priority |
| --- | --- | --- |
| 1 | fix crash | 1 |
| 2 | write report | 2 |
| 3 | send email | 3 |
| 4 | back up disk | 5 |

The same abstract queue can sit on different structures. With n = 1,000,000 waiting items, the cost of one add and one remove-top:

| Structure | Add | Remove top | Steps for remove top at n = 1,000,000 |
| --- | --- | --- | --- |
| Unsorted array | O(1) | O(n), scan for the best | about 1,000,000 |
| Sorted array | O(n), shift to make room | O(1) | about 1 |
| Binary heap | O(log n) | O(log n) | about 20 |

A heap avoids paying a full price on either operation.

Some priority queues serve equal priorities in the order they arrived, and others leave that order undefined. The heap-based code below is the second kind. Add six tasks with the same priority and they come out as A, F, E, D, C, B, not A to F. If ties must keep arrival order, store an arrival counter with each item and compare it when priorities are equal.

# data-structures/priority-queue | after Code
Two limits of this class. Removing an arbitrary item, and so `changePriority`, scans the whole heap first, so it costs O(n), not O(log n). And priorities are stored per item, so the same item cannot be in the queue twice with different priorities.

# data-structures/trie | before Code
```mermaid A trie holding cat, car, cart and cow: words share their first letters, and the marked boxes are where a stored word ends
flowchart TD
  root[start] --> c[c]
  c --> a[a]
  c --> o[o]
  a --> t1[t]
  a --> r[r]
  r --> t2[t]
  o --> w[w]
  class t1 good
  class r good
  class t2 good
  class w good
```

Looking up a word means following one letter per step. Using the trie above:

| Look up | Steps taken | Outcome |
| --- | --- | --- |
| "car" | 3 | a stored word |
| "ca" | 2 | a prefix only |
| "cart" | 4 | a stored word |
| "cab" | 2 | no child "b", stop |
| "dog" | 0 | no child "d", stop |

The number of steps is at most the length of the word asked for, however many words are stored.

Every node carries a flag that says whether a stored word ends there. In the code it is `isCompleteWord`. That is how "ca" can be reached by walking the trie and still not count as a word: the walk succeeds, but the flag on that node is false. Insert, lookup and delete each cost O(L) for a word of L letters, however many words are stored, which is why tries power autocomplete: walk the typed prefix, then list what hangs below it.

# data-structures/tree/binary-search-tree | after Complexity
These O(log n) costs are for a balanced tree, where each step halves what is left. A BST does not offer access by position, so read the Access column as search. If keys arrive already sorted, the tree becomes a chain and each operation costs O(n). The chart below shows the gap.

# data-structures/tree | learn
```quiz
The longest path from root to leaf has 3 edges. What is the height of the tree? | 4, one more than the edges ; 3, the number of edges ; 2, the internal levels ; 1, the root only | 1 | Height counts the edges on the longest root to leaf path, so a path of 3 edges means height 3.
A tree with 7 nodes has how many edges? | 6, one per node except the root ; 7, one per node ; 8, one per node plus the root ; 14, two per node | 0 | Every node except the root has exactly one parent edge, so n nodes give n minus 1 edges.
Which order reads a binary search tree in sorted order? | In-order, left then node then right ; Pre-order, node then children ; Post-order, children then node ; Level order, row by row | 0 | In-order visits everything smaller than the node first, then the node, then everything larger, which gives ascending order.
```
```interview
What are the main parts of a tree, and what do depth and height measure? | A tree has one root with no parent, and every other node has exactly one parent. A leaf has no children. Depth counts the edges from the root down to a node, and height counts the edges on the longest path from the root to a leaf. In a balanced binary tree a search costs O(log n), while a lopsided tree degrades to O(n).
Why use a binary tree rather than a general tree with any number of children? | Two child slots make the code and the traversal rules simple, since every node has a clear left and right. That is what makes in-order traversal meaningful and what binary search trees rely on. A general tree needs a list of children per node, which costs more memory and more code. When a node really needs many children, a separate list or a first child with sibling links is the usual answer.
A tree operation gets slower the deeper the tree, and profiling points at the height getter. What do I check? | I check whether the height is recomputed from scratch on every call. The getter walks both subtrees to find the higher one, so one call costs the size of that subtree. Asking for it inside a loop over all nodes turns the loop quadratic. The fix is to compute heights once from the bottom up, or to cache the value on the node.
```
```resources
video | Data structures: Introduction to Trees | https://www.youtube.com/watch?v=qH6yxkw0u78 | mycodeschool | Explains tree terms such as root, leaf, height and depth
article | Tree (data structure) | https://en.wikipedia.org/wiki/Tree_(data_structure) | Wikipedia | Terminology and common kinds of trees
```

# algorithms/tree/depth-first-search | learn
```quiz
On a tree where 4 has children 2 and 6, 2 has children 1 and 3, and 6 has children 5 and 7, what does pre-order give? | 1, 2, 3, 4, 5, 6, 7 ; 4, 2, 1, 3, 6, 5, 7 ; 4, 6, 5, 7, 2, 1, 3 ; 1, 3, 2, 5, 7, 6, 4 | 1 | Pre-order reads a node on entry, so the root comes first and each left subtree is finished before the right one starts.
Why does the recursive walk use extra space in proportion to the tree height? | It keeps a queue of the whole level ; It copies every node it visits ; One live call is held per level of the path ; It stores the visit order in an array | 2 | Each call stays on the stack until both children finish, so the stack holds the current path from root to node.
Which order visits a node after both of its children? | Post-order ; Pre-order ; In-order ; Level order | 0 | Post-order reads the node on the way out, once the left and right subtrees are already done.
```
```interview
How does recursive depth-first search work, and what does it cost? | I enter a node, then recurse into its left child and then its right child. When both are done I leave the node. Every node is visited once, so the time is O(n). The calls for the current path stay on the stack, so the extra space is O(h) for a tree of height h.
Why choose depth-first search over breadth-first search for a wide tree? | DFS keeps only the current path on the stack, so its memory follows the height. BFS keeps a whole level in the queue, which on a wide tree can be most of the nodes. DFS is also the natural shape when the answer depends on subtree results, like a sum or a height. BFS wins when I need the shortest path in edges.
DFS on a deep tree crashes with a stack overflow. What do I check? | I check the height of the tree against the call stack limit. A recursive DFS needs one frame per level, so a chain of a hundred thousand nodes will fail. I would rewrite it with an explicit stack, pushing right then left so the visit order stays the same. I also check whether the input is a valid tree, since a cycle would make the recursion run forever.
```
```resources
video | 5.5 Binary Tree Traversals (Inorder, Preorder and Postorder) | https://www.youtube.com/watch?v=-b2lciNd2L4 | Jenny's Lectures CS IT | Worked examples of the three depth-first orders
article | Tree Traversal | https://www.programiz.com/dsa/tree-traversal | Programiz | Inorder, preorder and postorder with code
```

# algorithms/tree/breadth-first-search | learn
```quiz
Why does breadth first search finish one whole level before starting the next? | Because it marks every node as visited ; Because it sorts nodes by depth ; Because it walks the tree with a stack ; Children go to the back, behind nodes already waiting | 3 | A first in first out queue serves every node of a level before any child of that level is reached.
On a tree where 4 has children 2 and 6, 2 has children 1 and 3, and 6 has children 5 and 7, what is the breadth first order? | 4, 2, 1, 3, 6, 5, 7 ; 4, 2, 6, 1, 3, 5, 7 ; 1, 2, 3, 4, 5, 6, 7 ; 7, 5, 6, 3, 1, 2, 4 | 1 | The root comes first, then its children 2 and 6, then the leaves in the order they were queued.
What bounds the peak memory of breadth first search on a tree? | The height, one frame per level ; The number of leaves only ; The widest level, held in the queue ; The depth times the branching factor | 2 | The queue holds nodes of at most two levels at once, and the larger of them is the widest level.
```
```interview
How does breadth-first search work, and what does it cost? | I put the root in a queue and take nodes from the front. When a node comes out I visit it and add its children to the back. Because children join the back, every node of one level leaves before any node of the next. Each node is visited once, so the time is O(n), and the queue holds at most the widest level.
Why use breadth-first search rather than depth-first search to find the shortest path in an unweighted graph? | BFS visits nodes in order of distance from the start. The first time it reaches the target, the path used has the fewest edges. DFS can reach the target by a long route first and cannot promise the shortest one. The price is memory, because BFS may hold a whole level at once.
A breadth first search on a production tree runs out of memory. What do I check? | I check the width of the tree, because that is what the queue holds. A level with millions of nodes will not fit, whatever the code does. I would cap the search depth, or stop as soon as the target is found instead of walking the whole tree. If breadth is inherent, a depth first walk may be the better trade.
```
```resources
video | Binary Tree Level Order Traversal - BFS - Leetcode 102 | https://www.youtube.com/watch?v=6ZnyEApgFYg | NeetCode | Level-by-level traversal using a queue
article | Tree traversal | https://en.wikipedia.org/wiki/Tree_traversal | Wikipedia | Covers breadth-first (level-order) traversal alongside depth-first orders
```

# data-structures/priority-queue | learn
```quiz
With a million items in a binary heap, about how many steps does removing the top take? | About 1,000,000 ; About 500,000 ; About 20 ; About 1,000 | 2 | Removal walks one path from the root to a leaf, and a heap of a million items is about 20 levels deep.
Which structure gives O(1) removal of the best item but O(n) insertion? | An unsorted array ; A binary heap ; A hash table ; A sorted array | 3 | A sorted array keeps the best item at the front, but every insert shifts the rest to make room.
Two jobs arrive with the same priority in the heap based queue. What happens? | Their order is undefined, so store an arrival counter ; They come out in arrival order ; The later one is dropped silently ; The queue throws on equal priorities | 0 | Only the priority is compared, so equal items come out in heap order, which is not arrival order.
```
```interview
What does a priority queue promise, and what does a heap give you? | A priority queue always hands back the item that ranks first next. In this lesson that is the smallest priority number, since it is a min-heap. A binary heap implements that with O(log n) for both add and remove top. The heap is not fully sorted, so the other items are not in order. That is fine, since the contract only cares about the item that comes out next.
Why use a heap over a sorted array or an unsorted one? | An unsorted array makes add O(1) but removal O(n), because it scans for the best item. A sorted array flips that, with O(n) add to keep the order and O(1) removal. A heap pays O(log n) on both sides, which is the best balance when both operations happen. If the workload is all adds followed by one sort, a plain sort is simpler and faster.
Jobs with equal priority run in an unexpected order in production. What do I check? | I check how ties are handled. The heap based queue here leaves the order of equal priorities undefined, so ties come out in heap order and not arrival order. If the business expects first in, first out, I store an arrival counter with each item and compare it when priorities match. A test with six equal priorities makes the difference visible.
```
```resources
video | Priority Queue Introduction | https://www.youtube.com/watch?v=wptevk0bshY | WilliamFiset | What a priority queue is and where it is used
article | Priority Queues | https://algs4.cs.princeton.edu/24pq/ | Princeton algs4 | Priority queue API and binary heap implementation
tool | Binary Heap (Priority Queue) - VisuAlgo | https://visualgo.net/en/heap | VisuAlgo | Animated priority queue operations on a binary heap
```

# data-structures/trie | learn
```quiz
How many steps does a lookup of a 6 letter word take in a trie holding a million words? | About 1,000,000, one per word ; About 6, one per character ; About 20, the log of the count ; About 6,000,000, one per character per word | 1 | A lookup follows one child pointer per character, so the stored word count does not enter the cost.
Why does a trie node carry a flag for the end of a word? | To store the word text at the node ; To keep the child links sorted ; To mark where a stored word ends ; To count the words below it | 2 | A prefix can be walked to without being a stored word, and the flag is what separates ca from car.
What does the compact form of a prefix tree save? | It removes the end of word flag ; It stores children in a hash table ; It sorts the words at each node ; It merges chains of single child nodes | 3 | Many words share long chains with one child each, and collapsing those chains into one edge cuts the node count.
```
```interview
How does a trie store words, and what does a lookup cost? | Each node stands for one character, and the path from the root spells a prefix. To look up a word I follow one child per character. The cost is O(L) for a word of length L, however many words are stored. A separate flag on the node marks where a stored word ends, so a prefix that exists is not reported as a word.
Why use a trie instead of a hash set of words for autocomplete? | A hash set answers whether a word exists, but it cannot walk a prefix. A trie reaches the node for the typed prefix and then lists everything below it, which is exactly what suggestions need. The price is memory, since each character needs a node with child links. Lookup speed is similar, O(L) against the hash of the whole key.
A trie holding 5 million words uses too much memory. What do I check? | I check the memory per node first, because a node like the one in this lesson holds its own hash table of children even when it has only one. Chains of single child nodes also waste space, and a compact trie merges them into one edge. If the words share few prefixes, a sorted array with binary search can be the cheaper option. A node count against the word count shows which case I have.
```
```resources
video | Implement Trie (Prefix Tree) - Leetcode 208 | https://www.youtube.com/watch?v=oobqoCJlHA0 | NeetCode | Builds a trie with insert, search and startsWith
article | Tries | https://algs4.cs.princeton.edu/52trie/ | Princeton algs4 | Trie structure and operations for strings
tool | Trie visualization | https://www.cs.usfca.edu/~galles/visualization/Trie.html | David Galles (USFCA) | Interactive insert, find and delete in a trie
```
