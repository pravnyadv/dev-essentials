# Bipartite Graphs

A graph is bipartite when its nodes split into two sides so that every edge runs between the sides and none sits inside one. Interviewers phrase it as "split these people into two groups with no conflict", and the same walk tells you whether a graph has an odd cycle.

## The idea

Give every node a side, 0 or 1. Start anywhere with side 0, give each neighbour side 1, give their neighbours side 0, and keep going. An edge must join different sides, and that rule is the whole algorithm.

If you reach an edge whose two ends already carry the same side, the graph is not bipartite. A triangle shows why. Node 0 takes side 0, so nodes 1 and 2 must both take side 1. But 1 and 2 are also joined, and that edge now sits inside side 1. Three nodes, three edges, no assignment works.

A graph is bipartite exactly when it has no odd cycle. Even cycles are fine: sides 0, 1, 0, 1 around a four-cycle close correctly. Real graphs arrive in pieces, so start the walk from every node that is still unvisited and require every piece to pass. A graph that is one good piece plus one triangle is not bipartite.

```mermaid Node 0 takes side A, so nodes 1 and 2 both take side B, and the edge between 1 and 2 joins two nodes of the same side
flowchart LR
  A["0, side A"] --> B["1, side B"]
  A --> C["2, side B"]
  B --- C
  class B,C bad
```

## Step by step

The queue holds nodes whose neighbours still need a side. Take a node, look at each neighbour, and either assign it the other side and queue it, or, if it already has a side, compare the two. The table walks a four-cycle 0-1-2-3-0 and a triangle 0-1-2.

| Graph | Node taken | Neighbours | What happens | Sides now |
|---|---|---|---|---|
| four-cycle | 0 | 1, 3 | both unset, so both get side B | 0 A, 1 B, 3 B |
| four-cycle | 1 | 0, 2 | 2 unset, so it gets A | 2 A |
| four-cycle | 3 | 2, 0 | 2 is A and 3 is B, different, fine | unchanged |
| four-cycle | 2 | 1, 3 | both B while 2 is A, different, fine | done, the answer is yes |
| triangle | 0 | 1, 2 | both unset, so both get side B | 0 A, 1 B, 2 B |
| triangle | 1 | 0, 2 | 2 is B and 1 is B | clash, so no |

In the four-cycle no edge ever joins two nodes of one side, so the split A holds 0 and 2, B holds 1 and 3. In the triangle the second step is the contradiction.

## Cost

Time is O(V + E). Each node enters the queue at most once, and each edge is examined twice, once from each end. Space is O(V) for the side array and the queue. Recursion depth is the same O(V) on a long path, so a loop with an explicit queue is safer on big inputs.

## Recognising it

Signals in the problem statement:

- Split the items into two groups, or two teams, or two colours.
- No two items in the same group may be linked, dislike each other, or conflict.
- Every link must cross between the groups, never stay inside one.
- The input is a graph, an edge list, or pairs of things that cannot share a side.
- The graph may be disconnected and every piece still has to pass.

Problems with this shape: LeetCode 785 (is-graph-bipartite), LeetCode 886 (possible-bipartition), LeetCode 2493 (divide-nodes-into-the-maximum-number-of-groups).

## Common mistake

Assigning sides but never checking an edge that closes a cycle, which reports a triangle as bipartite.

```js
if (side[next] === -1) {
  side[next] = 1 - side[node];
  queue.push(next);
} else if (side[next] === side[node]) {
  return false; // the missing branch
}
```

The fix is the second branch. Without it the walk still visits every node, still fills the array, and still returns true.
