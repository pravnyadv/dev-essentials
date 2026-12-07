# Lowest common ancestor

The lowest common ancestor (LCA) of two nodes p and q is the deepest node that has both of them as descendants, and a node counts as a descendant of itself. Interviewers use the BST version for a clean downward walk and the general version for recursion that combines both children.

## The idea

The tree in the trace has seven nodes:

| Node | Left child | Right child |
| --- | --- | --- |
| 8 | 3 | 10 |
| 3 | 1 | 6 |
| 10 | 9 | 14 |
| 1, 6, 9, 14 | none | none |

In a binary search tree, a left subtree holds smaller values and a right subtree larger ones. If both targets are smaller than the current node, moving left keeps both as descendants; moving right is the mirror. The first node where they stop sharing a side is where their paths split, and that node is the answer. If one target equals the current node, that node is the answer, since it has itself.

A plain binary tree has no ordering, so recursion asks each subtree whether it holds p or q. A node that gets a hit from both sides is the split point; a node that is p or q returns itself; a node with one hit passes it up.

In this tree the LCA of 1 and 6 is 3, of 6 and 14 is 8, and of 9 and 10 is 10.

```mermaid The plain tree recursion: a node answers when both sides report a hit, or when it is one of the targets
flowchart TD
  A[Visit a node] --> B{Node is p, q, or empty?}
  B -->|yes| C[Return this node]
  B -->|no| D[Recurse into left and right]
  D --> E{Do both sides return a node?}
  E -->|yes| F[This node is the LCA]
  E -->|no| G[Pass up the single hit, or nothing]
  class F focus
```

## Step by step

The binary search tree walk with p = 1 and q = 6 compares both values at each node.

| Current node | p = 1 | q = 6 | Decision |
| --- | --- | --- | --- |
| 8 | smaller | smaller | both on the left, go to 3 |
| 3 | smaller | larger | split here, answer 3 |

With p = 9 and q = 10 the walk goes the other way and stops on a target.

| Current node | p = 9 | q = 10 | Decision |
| --- | --- | --- | --- |
| 8 | larger | larger | both on the right, go to 10 |
| 10 | smaller | equal | the current node is q, answer 10 |

The plain recursion for p = 1 and q = 6 visits the tree bottom up. Each row is a call after its children have returned.

| Call | Left returns | Right returns | This call returns |
| --- | --- | --- | --- |
| 1 | nothing | nothing | 1, it is p |
| 6 | nothing | nothing | 6, it is q |
| 3 | 1 | 6 | 3, both sides report a hit |
| 9 | nothing | nothing | nothing |
| 14 | nothing | nothing | nothing |
| 10 | nothing | nothing | nothing |
| 8 | 3 | nothing | 3 |

Node 8 gets a hit only from its left child, so it passes the hit up. Node 3 is the first call to see hits from both children, so it returns itself.

## Cost

The binary search tree walk follows one path, so it costs O(h) time and O(1) space with a loop, where h is the height. A balanced tree has h about log n and a chain of n nodes has h = n. The plain recursion may visit every node, so it costs O(n) time, and its stack holds at most h frames, so O(h) space. It can stop early, but the worst case stays O(n).

With a parent pointer on every node, walk up from p to the root, keep the path, then walk up from q to the first repeated node: O(h) time and O(h) space per query. Binary lifting precomputes the 2^k-th ancestor of every node, answering a query in O(log n) after O(n log n) setup, which pays off for many queries on a static tree.

## Recognising it

- The statement names the lowest or deepest common ancestor, or asks whether two nodes sit in the same branch.
- Nodes arrive as references rather than an array, which points to a recursion over nodes.
- The tree is described as sorted, which allows the value walk and no full traversal.
- A distance between two nodes is asked for, which needs the LCA plus both depths.

LeetCode 235 Lowest Common Ancestor of a Binary Search Tree is the value walk. LeetCode 236 Lowest Common Ancestor of a Binary Tree is the general recursion. LeetCode 1644 Lowest Common Ancestor of a Binary Tree II repeats it for p or q possibly missing, where a node may only be returned after both subtrees were searched.

## Common mistake

A version that returns the left result as soon as it is non-empty answers 1 for p = 1 and q = 6: node 3 sees 1 on its left and never looks right. The fix is to make both calls first, then return the current node only when both are non-empty, and otherwise pass up the one that is. Equality must also return the node, since p and q can be ancestor and descendant.
