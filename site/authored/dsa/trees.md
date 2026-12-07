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

# data-structures/heap | replace
A heap keeps the smallest item (a min-heap) or the largest (a max-heap) at the top, so peeking costs one array read and adding or removing costs O(log n). It holds a tree in a plain array with no pointers. Interviews ask for it whenever a problem needs the best item so far: top-k, merging sorted streams, schedulers and running medians.

## The idea

A heap is a complete binary tree: every level is full except the last, and the last fills from the left. That shape is why an array can hold it. The item at index i has its children at index 2i + 1 and 2i + 2, and its parent at index floor((i - 1) / 2).

The rule is local: every parent is at most its children in a min-heap, or at least them in a max-heap. In `5, 8, 9, 12, 10, 14`, index 0 holds 5, indices 1 and 2 hold its children 8 and 9, and the 14 at index 5 hangs under the 9 at index 2.

A job runner that always starts the job with the earliest deadline keeps jobs in a min-heap keyed by deadline. Starting the next job is a peek plus a poll, O(log n). A sorted array would read faster, but every insert would shift the whole array.

## Step by step

Adding 4 to that array: put it at the end, then swap it upward while its parent is larger. Each swap moves one level, and it stops when the parent is already smaller.

| Step | What happens | Array afterwards |
| --- | --- | --- |
| 1 | append 4 at index 6; its parent is index 2, holding 9 | 5, 8, 9, 12, 10, 14, 4 |
| 2 | 9 is larger than 4, so swap | 5, 8, 4, 12, 10, 14, 9 |
| 3 | the new parent is index 0, holding 5, larger than 4, so swap | 4, 8, 5, 12, 10, 14, 9 |
| 4 | index 0 has no parent, so stop | 4, 8, 5, 12, 10, 14, 9 |

Removing the root (a poll) is the reverse: move the last item into the root slot, shrink the array, then swap down with the smaller child, one level per swap.

| Step | What happens | Array afterwards |
| --- | --- | --- |
| 1 | remove 4, move the last item 9 to index 0 | 9, 8, 5, 12, 10, 14 |
| 2 | children are 8 and 5; 5 is smaller, and 9 is larger than it, so swap | 5, 8, 9, 12, 10, 14 |
| 3 | index 2 has one child, 14, and 9 is smaller, so stop | 5, 8, 9, 12, 10, 14 |

```mermaid The array from the trace as a tree: 4 enters at index 6 and climbs through index 2 to the root, two swaps in all
flowchart TD
  N0[5 at index 0] --- N1[8 at index 1]
  N0 --- N2[9 at index 2]
  N1 --- N3[12 at index 3]
  N1 --- N4[10 at index 4]
  N2 --- N5[14 at index 5]
  N2 --- N6[4 at index 6]
  class N6 focus
```

Building a heap from n items costs O(n), not O(n log n). Sift down every index from the last parent back to 0. Half the items are leaves and never move, a quarter sink at most one level, an eighth at most two, and the sum of those costs stays under 2n. For 1,000,000 items (an invented size) that is under 2,000,000 steps, against 20,000,000 for n inserts of log n each.

Top-k in a stream keeps a heap of size k, not of size n. For the k largest values, hold a min-heap whose root is the weakest current winner: when a new value beats the root, poll the root and add the new value. For 1,000,000 values and k = 3 (invented), that is about 1,000,000 times 1.6, roughly 1.6 million comparisons, and 3 slots instead of 1,000,000.

## Cost

| Operation | Cost | Why |
| --- | --- | --- |
| peek | O(1) | the best item is at index 0 |
| add | O(log n) | sift up, one swap per level |
| poll | O(log n) | sift down, one swap per level |
| build from n items | O(n) | most items sit near the bottom and barely move |
| find an arbitrary value | O(n) | the heap order does not help a search |
| top-k of n items | O(n log k) | a heap of k items, held in place |

Space is O(n) for the array, with no per-item overhead beyond the value itself.

## In interviews

The staples are kth largest element, k closest points, merge k sorted lists (a heap of the current head of each list), find the median from a stream (a max-heap of the lower half and a min-heap of the upper half), and task scheduler. Variants change the comparison: smallest k, largest k, or a max-heap keyed by a computed score.

Name the edge cases before you code: k larger than the input, duplicates, an empty heap when polling, and one item left. The mistake people make is treating the array as sorted. Only the root is guaranteed to be the best, so the second smallest value comes from a poll, not from index 1.

## Common mistake

Sifting down by swapping with the first child, or with the larger child in a min-heap. Take the heap `1, 4, 6, 5, 7, 9` and poll it: the last item 9 moves to the root, leaving `9, 4, 6, 5, 7`. Swapping with the larger child gives `6, 4, 9, 5, 7`, where the 6 sits above the 4 and the property is broken. Pick the smaller child that exists instead, 4, swap, and repeat one level down, which gives `4, 5, 6, 9, 7`. Compare both children when both exist, and handle a lone left child.

# data-structures/heap | learn
```quiz
In a min-heap stored in an array, where do the children of index 4 sit? | Indices 8 and 9 ; Indices 5 and 6 ; Indices 9 and 10 ; Indices 7 and 8 | 2 | The children of index i are at 2i + 1 and 2i + 2, so index 4 gives 9 and 10.
Building a heap from n items by sifting down from the last parent costs what? | O(n), because most items barely move ; O(n log n), one log per item ; O(n squared), scanning the rest each time ; O(1), because leaves are skipped | 0 | Half the items are leaves, and the small costs of the rest add up to under 2n.
You need the 3 largest values from a stream of a million numbers. Which heap do you keep? | A max-heap of all one million values ; A sorted array, re-sorted on each value ; A min-heap of all one million values ; A min-heap that holds at most 3 values | 3 | A small min-heap keeps the current winners and lets the weakest of them be replaced, so memory stays at k.
```
```interview
What does a heap guarantee, and what does it not guarantee? | A heap guarantees that the best item is at the root, so peek is O(1) and add or poll is O(log n). It does not keep the array in order, so the second best item can be anywhere among the root's children. That is the trade: full order costs O(n log n) to build and O(n) to insert into, while a heap only pays for the path it touches. In a min-heap I can still get the smallest k items by polling k times.
Why use a heap instead of a sorted array or a balanced search tree? | A sorted array gives O(1) peek but O(n) insert because the rest shifts, so it only wins when nothing changes after the sort. A balanced tree gives O(log n) for both and also supports ordered traversal and range queries, at the cost of more memory per node and more pointer chasing. A heap gives O(log n) for add and poll and nothing else, which covers top-k, schedulers and merging streams. I pick the smallest structure that supports the operations I actually need, which in an interview is usually the heap.
A top-k endpoint returns the k largest values in a different order than the source rows, and the client treats that order as a contract. What do you check? | A heap only orders the root, so the k winners leave in no particular order and the array is not sorted. I would sort the k results once before returning them, which costs k log k and is trivial when k is small. If the client needs source order, I would return the values with their original index and sort by that instead. I would also check tie handling, since equal values can come out either way.
```
```resources
video | Priority Queue Introduction | https://www.youtube.com/watch?v=wptevk0bshY | WilliamFiset | Explains priority queues and how a binary heap implements them
article | Heap Data Structure | https://www.programiz.com/dsa/heap-data-structure | Programiz | Max and min heap with heapify, insert and delete steps
tool | Heap visualisation | https://visualgo.net/en/heap | VisuAlgo | Animated binary heap insert, extract and heapify
```

# data-structures/tree/binary-search-tree | replace
A binary search tree stores keys so that everything in a node's left subtree is smaller and everything in its right subtree is larger. That rule turns a lookup into a sequence of left or right choices, one per level, so a balanced tree finds a key in about log base 2 of n comparisons. Interviews use it for search, insert, delete, validation and inorder questions, and for the trap where sorted input turns every operation into O(n).

## The idea
Insert 8, 3, 10, 1, 6, 14, 4, 7 and 13 in that order. Each key walks down from the root to the first empty slot on the correct side: 8 is the root, 3 and 10 its children, 1 and 6 go under 3, 14 under 10, then 4 and 7 under 6 and 13 under 14.

The inorder walk reads the left subtree, then the node, then the right subtree, which prints 1, 3, 4, 6, 7, 8, 10, 13, 14. It is sorted because everything smaller than a node is printed before it and everything larger after. Searching for 7 compares 4 times: left of 8, right of 3, right of 6, match. Searching for 5 compares 4 times and lands on an empty slot to the right of 4, which means absent.

## Step by step
Insertion and search are the same walk. Insert attaches a new node at the empty slot, and on an existing key this lesson's `insert` stores nothing and returns the node already there. `find` returns the node or null, `contains` a boolean.

Deletion has three cases, and only the last one is interesting.

| Node to delete | What to do | Example on the tree above |
| --- | --- | --- |
| A leaf | cut the link from its parent | delete 13: the left link of 14 becomes empty |
| One child | the parent takes the child in that slot | delete 14: 10's right link becomes 13 |
| Two children | copy the in-order successor into the node, then delete the successor | delete 3: copy 4 into it, then delete the old 4, which is a leaf |

The in-order successor is the smallest key in a node's right subtree, found by following left links until one is missing. It has no left child, so removing it is one of the first two cases and delete stays at O(h).

The tree above is not self-balancing. Insert 1, 2, 3, 4, 5 instead and every key lands on the right, so the tree is a chain and a search for 5 costs 5 comparisons, the O(n) case the chart below shows.

```mermaid Sorted input builds a chain, so a search costs one comparison per key, while a balanced tree costs about the base 2 logarithm of n
xychart-beta
  x-axis "keys stored n" [7, 15, 31, 63, 127]
  y-axis "worst comparisons" 0 --> 127
  line "sorted insertion (chain)" [7, 15, 31, 63, 127]
  line "balanced tree" [3, 4, 5, 6, 7]
```

## Cost
Every operation costs the height of the tree, because each comparison discards one side. A balanced tree of n keys has height about log base 2 of n, so search, insert and delete are O(log n); random input stays close to that, and sorted input gives a chain of height n. Space is O(n) for the nodes plus O(h) for the recursion. The code's `remove` calls `find` first, so a delete walks the height twice, which changes no bound.

## In interviews
The staples are: validate a search tree, find the k-th smallest key, return the in-order successor, delete a node, and find the lowest common ancestor of two keys, which is one walk in a search tree. Variants ask for a range sum, the floor or ceiling of a key, or building the tree from a preorder list. Edge cases are an empty tree, one node, duplicate keys and deleting a root with two children. The mistake that costs the round is child-only validation.

## Common mistake
Validation with child comparisons alone accepts broken trees. Take 10 as the root with left child 5, and let 5 have right child 12. Every parent-child pair looks correct, because 5 is smaller than 10 and 12 is larger than 5, yet 12 sits in the left subtree of 10 and is larger than 10. The fix is to carry bounds down the walk: a left subtree must stay below the node's key and above the low bound it inherited, so 12 fails against 10. Start with no bounds, tighten one at each step, and use absent bounds rather than made-up extremes to avoid overflow.

# data-structures/tree/binary-search-tree | learn
```quiz
Which check proves a binary tree is a valid search tree? | Each node's key against its two children ; Every key against low and high bounds passed down ; The sizes of the left and right subtrees ; The height of the tree on each side | 1 | A key can be smaller than its parent and still larger than the root, so only an inherited range catches it.
What does an in-order walk of a valid search tree produce? | The keys in ascending order ; The keys in insertion order ; The keys level by level ; The keys in descending order | 0 | Left subtree, node, right subtree prints every smaller key before the node and every larger key after it.
Which key is the in-order successor of a node? | The smallest key in its right subtree ; The largest key in its left subtree ; The median of the two subtrees ; The parent of the node | 0 | Following left links in the right subtree reaches the first key larger than the node.
```
```interview
How does a binary search tree find a key, and what does the cost depend on? | At each node I compare the key with the stored value, go left when it is smaller and right when it is larger, then stop on a match or an empty slot. That is one step per level, so the cost is the height of the tree. A balanced tree of n keys is about log base 2 of n tall, which is about 20 steps for a million keys. A tree built from sorted input is a chain, and the same search then costs n steps.
Why choose a binary search tree over a hash map? | A hash map answers one exact key in O(1) on average but keeps no order. A search tree keeps the keys ordered, so it also answers ranges, the next key above a value, and sorted iteration. The price is O(log n) per operation and the need to stay balanced. For point lookups only, I take the hash map.
A validator accepts a tree that is not a valid search tree. What did I miss? | The usual bug is comparing a node only with its two children. A node can be smaller than its parent and still larger than a grandparent higher up, and the child comparison never sees that. I pass a low and a high bound down the recursion, tighten one bound at each step, and test the node against both. With integer keys I start from the widest possible values, or use missing bounds to dodge overflow.
```
```resources
video | Binary Search Tree Removal | https://www.youtube.com/watch?v=8K7EO7s_iFE | WilliamFiset | Covers the cases for removing a node from a BST
article | Binary Search Trees | https://algs4.cs.princeton.edu/32bst/ | Princeton algs4 | Search, insert, delete and ordered operations with Java code
tool | Binary Search Tree visualisation | https://www.cs.usfca.edu/~galles/visualization/BST.html | David Galles | Animated insert, delete and find on a BST
```

# foundations/lowest-common-ancestor | learn
```quiz
In a binary search tree, when is the current node the LCA? | When both targets are smaller than it ; When both targets are larger than it ; When the targets sit on different sides ; When it has no children | 2 | That is where the two search paths separate, so no deeper node has both.
What is the worst-case time of the plain binary tree recursion? | O(h) ; O(log n) ; O(n) ; O(n log n) | 2 | With no ordering the recursion may have to visit every node.
A node is an ancestor of itself. What follows when q is a child of p? | The LCA is q's child ; The LCA is p itself ; The LCA is the root ; No LCA exists | 1 | p has q as a descendant and is the deepest node that has both.
```
```interview
Explain the difference between the BST walk and the general recursion. | In a binary search tree I use the ordering, so I walk down one path and stop at the first node where the targets fall on different sides. That is O(h) time and needs no stack. In a plain tree there is no ordering, so I recurse into both children and return the current node only when both sides report a hit. The general version can touch every node, so it is O(n).
When would you use parent pointers or binary lifting? | Parent pointers suit a tree where I need many ancestor queries and I can store one extra link per node. I walk up from one target, mark the path, then walk up from the other until I hit a marked node, which is O(h) per query. Binary lifting stores the 2^k-th ancestor of each node and answers in O(log n) after O(n log n) preprocessing. I reach for it when the tree is static and queries are frequent.
Your function returns a node below the real LCA. What would you check? | I would check whether a call returns as soon as one child reports a hit, because that stops the search before the other side is known. The fix is to make both recursive calls and return the current node only when both are non-empty. I would also check the equality case, since p can be an ancestor of q and then p itself is the answer. A test with p as the parent of q catches both bugs.
```
```resources
video | Lowest Common Ancestor (LCA) Problem - Eulerian path method | https://www.youtube.com/watch?v=sD1IoalFomA | WilliamFiset | Euler tour plus range minimum query with a sparse table
video | Lowest Common Ancestor - O(logN) - Binary Lifting | https://www.youtube.com/watch?v=02zM-QoKoPg | Fluent Algorithms | Binary lifting table and query in O(log n)
article | Lowest Common Ancestor - Binary Lifting | https://cp-algorithms.com/graph/lca_binary_lifting.html | cp-algorithms | Binary lifting explanation with code
article | Lowest Common Ancestor - Euler tour and sparse table | https://cp-algorithms.com/graph/lca.html | cp-algorithms | LCA via Euler tour and range minimum
```
