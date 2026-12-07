# data-structures/graph | top
A graph is a set of things (vertices, also called nodes) and the links between them (edges). Think of cities and roads, or people and friendships. In an undirected graph a link works both ways, like a friendship. In a directed graph each link has a direction, like following someone on a social site: A can follow B without B following A.

# data-structures/graph | before Code
```mermaid A small undirected graph with 5 vertices and 5 edges
flowchart LR
  A --- B
  A --- C
  B --- C
  B --- D
  D --- E
```

The same graph stored two ways. The adjacency list keeps, for each vertex, only its neighbours:

| Vertex | Neighbours |
| --- | --- |
| A | B, C |
| B | A, C, D |
| C | A, B |
| D | B, E |
| E | D |

The adjacency matrix keeps a 1 where an edge exists, so it has one cell for every pair of vertices:

|  | A | B | C | D | E |
| --- | --- | --- | --- | --- | --- |
| **A** | 0 | 1 | 1 | 0 | 0 |
| **B** | 1 | 0 | 1 | 1 | 0 |
| **C** | 1 | 1 | 0 | 0 | 0 |
| **D** | 0 | 1 | 0 | 0 | 1 |
| **E** | 0 | 0 | 0 | 1 | 0 |

| Question | Adjacency list | Adjacency matrix |
| --- | --- | --- |
| Memory | one entry per vertex plus two per edge (V + 2E) | V * V cells |
| Is there an edge between u and v? | scan the neighbours of u | read one cell |
| List the neighbours of u | read u's list | scan a whole row |

With V = 1,000 vertices and E = 5,000 edges (invented numbers), the list holds about 11,000 entries while the matrix holds 1,000,000 cells. Dense graphs, where E is a large fraction of V * V, close that gap.

# data-structures/graph | after Code
Note: `getAdjacencyMatrix()` in the code above is a weighted matrix, not the 0/1 table shown earlier. A missing edge is `Infinity` and an edge holds its weight. Edges made without a weight get weight 0, so in an unweighted graph an edge shows as 0 and a missing edge as Infinity. Shortest-path code uses this form because "no route" must be larger than any real cost.

# algorithms/graph/breadth-first-search | after Overview
```mermaid Breadth-first from A: each box shows its distance in edges from A, so vertices are reached in order of distance
flowchart LR
  A[A dist 0] --- B[B dist 1]
  A --- C[C dist 1]
  B --- D[D dist 2]
  C --- D
  C --- E[E dist 2]
  D --- F[F dist 3]
  E --- F
  class A focus
```

# algorithms/graph/breadth-first-search | before Code
Trace on the graph above, visiting neighbours in alphabetical order. A vertex is marked when it joins the queue, so D is added once even though both B and C touch it. The page's default `allowTraversal` never marks the start vertex, so on an undirected graph the code run as is enters A a second time; mark the start first, or pass your own `allowTraversal`, to get exactly this trace.

To get the trace above, pass a callback that remembers the start:

```js
const seen = new Set(['A']);
breadthFirstSearch(graph, startVertex, {
  allowTraversal: ({ nextVertex }) => !seen.has(nextVertex.getKey()) && !!seen.add(nextVertex.getKey()),
});
```

| Visit | Vertex taken from queue | Its distance | New vertices queued | Queue afterwards |
| --- | --- | --- | --- | --- |
| 1 | A | 0 | B, C | B, C |
| 2 | B | 1 | D | C, D |
| 3 | C | 1 | E | D, E |
| 4 | D | 2 | F | E, F |
| 5 | E | 2 | none new | F |
| 6 | F | 3 | none new | empty |

Visit order: A, B, C, D, E, F. Distances never decrease along that order, which is why BFS finds the fewest-edge route in an unweighted graph.

# algorithms/graph/depth-first-search | top
```mermaid The graph used in the trace below: A connects to B and C; B to D; C to D and E; D to F; E to F
flowchart LR
  A --- B
  A --- C
  B --- D
  C --- D
  C --- E
  D --- F
  E --- F
```

# algorithms/graph/depth-first-search | before Code
Trace on the graph used in the breadth-first lesson (edges A-B, A-C, B-D, C-D, C-E, D-F, E-F), taking neighbours in alphabetical order. The path column is the chain of calls still open. A vertex already seen is skipped. The page's default `allowTraversal` never marks the start vertex, so on an undirected graph the code run as is enters A a second time; mark the start first, or pass your own `allowTraversal`, to get exactly this trace.

```js
const seen = new Set(['A']);
depthFirstSearch(graph, startVertex, {
  allowTraversal: ({ nextVertex }) => !seen.has(nextVertex.getKey()) && !!seen.add(nextVertex.getKey()),
});
```

| Step | Action | Open path |
| --- | --- | --- |
| 1 | enter A | A |
| 2 | enter B | A > B |
| 3 | enter D | A > B > D |
| 4 | enter C | A > B > D > C |
| 5 | enter E | A > B > D > C > E |
| 6 | enter F | A > B > D > C > E > F |
| 7 | back out of F | A > B > D > C > E |
| 8 | back out of E | A > B > D > C |
| 9 | back out of C | A > B > D |
| 10 | back out of D | A > B |
| 11 | back out of B | A |
| 12 | back out of A | empty |

Same graph, same start, different order:

| Search | Order vertices are reached |
| --- | --- |
| Breadth-first | A, B, C, D, E, F |
| Depth-first | A, B, D, C, E, F |

Depth-first runs down one chain as far as it goes (A, B, D, C, E, F), then backs out. Breadth-first finishes everything one edge away from A before anything two away.

# algorithms/graph/breadth-first-search | after Code
BFS touches each vertex and each edge a constant number of times, so it takes O(V + E) time, and the queue can hold up to V vertices. Use it when you want the fewest edges between two vertices.

The first two links under References are about binary trees, not graphs: "Tree Traversals" covers depth-first orders and "BFS vs DFS" compares the two on trees. For BFS on a graph, the Wikipedia article and the visualization are the closest fit.

# algorithms/graph/depth-first-search | after Code
The open path in the trace is the call stack: each recursive call is one step down the path, and returning is backing out. A very long chain (a graph of 100,000 vertices in a line) can overflow the stack; then use an explicit stack instead. Time is O(V + E).

# algorithms/graph/detect-cycle | top
A cycle is a route that follows edges and ends where it started, without reusing a vertex or edge on the way. The formal terms below only matter when you read graph-theory texts.

In an undirected graph, 1-2-3-1 is a cycle: you can leave 1 and come back without using an edge twice. Just 1-2 is not a cycle: going 1 to 2 and back reuses the same edge.

```mermaid In an undirected graph, 1-2-3-1 is a cycle (the triangle); 3-4 is a plain edge hanging off it
flowchart LR
  1 --- 2
  2 --- 3
  3 --- 1
  3 --- 4
```

# algorithms/graph/detect-cycle | before Code
In an undirected graph every edge can be walked both ways, so after going A to B the search sees A again as B's neighbour. That is not a cycle, it is the same edge. The DFS version of the code therefore ignores the edge back to the parent; any other visited vertex it meets means a cycle.

```mermaid A directed graph: B, C and D lead back to B, so they form a cycle, while E is only a dead end
flowchart LR
  A --> B
  B --> C
  C --> D
  D --> B
  A --> E
  class B bad
  class C bad
  class D bad
```

Directed graph: a depth-first search keeps the chain of vertices it is currently inside (the open path). Meeting a vertex that is already open means the walk has come back to itself. Trace on the graph above:

| Step | Action | Open path | Note |
| --- | --- | --- | --- |
| 1 | enter A | A |  |
| 2 | enter B | A > B |  |
| 3 | enter C | A > B > C |  |
| 4 | enter D | A > B > C > D |  |
| 5 | edge D to B | A > B > C > D | B is still open on the path, so this is a cycle |

Undirected graph: a different test works. Start with every vertex in its own group and merge the two ends of each edge. An edge whose ends are already in one group closes a cycle. Square with edges 1-2, 2-3, 3-4, 4-1:

| Edge | What happens | Groups afterwards | Cycle? |
| --- | --- | --- | --- |
| 1-2 | different groups, merge them | {1, 2} {3} {4} | no |
| 2-3 | different groups, merge them | {1, 2, 3} {4} | no |
| 3-4 | different groups, merge them | {1, 2, 3, 4} | no |
| 4-1 | 4 and 1 are already in the same group | {1, 2, 3, 4} | cycle |

# algorithms/graph/detect-cycle | after Code
Limit: `detectUndirectedCycle` searches only the part of the graph reachable from the first vertex. If the graph may be disconnected, a cycle in another part is missed. For example, with edges A-B, C-D, D-E, E-C the triangle C-D-E is a cycle, but starting from A the function returns `null`. Wrap the call in a loop that starts a new search from every vertex not yet visited (as `detectDirectedCycle` does with its white set), or use the disjoint-set version, which looks at every edge.

Note: the comments in `detectDirectedCycle` say BFS ("Describe BFS callbacks", "Pick fist vertex to start BFS from"), but the code runs depth-first search.

# algorithms/graph/topological-sorting | after Example
The arrows of the picture are 5 to 11, 7 to 11, 7 to 8, 3 to 8, 3 to 10, 11 to 2, 11 to 9, 11 to 10 and 8 to 9.

One way to build a valid order: repeatedly take a vertex with no unfinished prerequisites. Count of unfinished prerequisites at the start (vertex:count): 2:1 3:0 5:0 7:0 8:2 9:2 10:2 11:2. Always taking the smallest ready vertex:

| Step | Take | Its arrows go to | Now ready (count hit 0) | Ready list afterwards |
| --- | --- | --- | --- | --- |
| 1 | 3 | 8, 10 | none | 5, 7 |
| 2 | 5 | 11 | none | 7 |
| 3 | 7 | 11, 8 | 11, 8 | 8, 11 |
| 4 | 8 | 9 | none | 11 |
| 5 | 11 | 2, 9, 10 | 2, 9, 10 | 2, 9, 10 |
| 6 | 2 | none | none | 9, 10 |
| 7 | 9 | none | none | 10 |
| 8 | 10 | none | none | empty |

Result: 3, 5, 7, 8, 11, 2, 9, 10. This is the second order listed above ("smallest-numbered available vertex first"). If the ready list ever empties before every vertex is placed, a cycle blocks the rest (this is true of the counting method only, see the note before Code).

Only the second order is derived above. For the others the useful check is simple: for each of the nine arrows, the tail appears earlier in the list than the head. Try it on `7, 5, 11, 3, 10, 8, 9, 2`.

# algorithms/graph/topological-sorting | after Application
Direction matters. If package `app` needs package `lib`, `lib` must be installed first, so the edge runs from `lib` to `app`. The sorted order then lists `lib` before `app`.

# algorithms/graph/topological-sorting | before Code
The table above counts prerequisites. The code below does the same job a different way: it runs a depth-first search and, each time a vertex is completely explored (everything it points to is already done), puts it on a stack. The stack read from the top is a valid order. Both methods give a valid order, not always the same one. Unlike the counting method, this code does not notice a cycle: on a graph with a cycle it still returns a list, and that list is not a real ordering. Check for cycles first (see the Detect Cycle lesson).

Linear time here means the work grows with (vertices + edges): each vertex and each arrow is handled once.

# data-structures/graph | learn
```quiz
A graph has 1,000 vertices and 5,000 edges. Roughly how much space does an adjacency list need, against a matrix? | About 5,000 entries instead of 11,000 ; The same number of cells as the matrix ; About 1,000,000 entries instead of 11,000 ; About 11,000 entries instead of 1,000,000 | 3 | The list holds one entry per vertex and two per edge, so V + 2E. A matrix holds V squared cells whatever the edge count.
Which question is faster to answer with an adjacency matrix than with an adjacency list? | List every neighbour of a given vertex ; Walk every edge once from end to end ; Is there an edge between two given vertices ; Store a graph that has very few edges | 2 | The matrix has one cell per pair, so the lookup is a single read. Listing neighbours means scanning a whole row, which the list does faster.
In the lesson's getAdjacencyMatrix, what does a missing edge hold, and why? | Zero, so unweighted edges and missing edges match ; Infinity, so shortest-path code treats it as unreachable ; Null, so callers must test for it by hand ; Minus one, so weights can be added without checks | 1 | Shortest-path code needs no route to be larger than any real cost, so it starts from Infinity. Edges made without a weight get 0, so a real edge in an unweighted graph shows as 0.
```
```interview
How is a graph stored, and what does each representation cost? | I keep either a list of neighbours per vertex or a grid with a cell for every pair. The list uses one entry per vertex plus two per edge, so V + 2E entries. The matrix uses V squared cells whatever the edge count is. Checking one edge is a single cell in the matrix and a scan in the list, while listing neighbours is the other way round.
Why would you use an adjacency matrix when it costs more memory? | I use it when the graph is dense, because the gap closes as edges approach V squared. It answers whether an edge exists, and what it weighs, in constant time, which matters in algorithms that ask about many pairs. On a sparse graph the matrix wastes memory and listing neighbours means scanning a whole row.
Shortest paths come out as zero instead of infinity when vertices are unconnected. What do you check? | I check how the adjacency matrix marks a missing edge. The lesson fills it with Infinity because no route must be larger than any real cost. Edges created without a weight get 0, so in an unweighted graph a real edge is 0 and a missing one is Infinity. If the matrix were initialised with zeros, every pair would look joined at no cost.
```
```resources
video | 6.1 Graph Representation in Data Structure | https://www.youtube.com/watch?v=5hPfm_uqXmw | Jenny's Lectures CS IT | Adjacency matrix versus adjacency list
article | Graph (abstract data type) | https://en.wikipedia.org/wiki/Graph_(abstract_data_type) | Wikipedia | Graph operations and common representations
tool | Graph Data Structures - VisuAlgo | https://visualgo.net/en/graphds | VisuAlgo | Adjacency matrix, adjacency list and edge list views of a graph
```

# algorithms/graph/breadth-first-search | learn
```quiz
Why does breadth-first search find the route with the fewest edges? | Because it sorts edges by weight before the search ; Because distances never decrease along the visit order ; Because it explores one branch to the end first ; Because it keeps a stack of the vertices still open | 1 | Vertices leave the queue in order of distance, so the first time a vertex is reached it is at the smallest edge count.
On an undirected graph, what stops a shared neighbour from being queued twice? | It is marked as seen when it is dequeued ; The edge back to the parent is skipped only ; The queue is cleared between levels ; It is marked as seen when it is queued | 3 | In the trace, D is touched by both B and C. Marking on enqueue stops the second copy from joining the queue.
A BFS runs on a graph with 1,000 vertices and 5,000 edges. What is the time cost? | O(V + E), so about 6,000 steps ; O(V * E), so about 5,000,000 steps ; O(E log V), so about 50,000 steps ; O(V squared), so about 1,000,000 steps | 0 | Each vertex and each edge is handled a constant number of times, and the two costs add rather than multiply.
```
```interview
How does breadth-first search work and what does it cost? | I start from one vertex and put it in a queue. I take vertices out in the order they went in and add their unseen neighbours to the back. That visits everything one edge away before anything two away. Each vertex and edge is handled a constant number of times, so it is O(V + E) time, and the queue holds up to V vertices.
Why pick BFS over DFS for a shortest route on an unweighted graph? | BFS reaches vertices in order of distance, so the first time it reaches a vertex it has used the fewest edges. DFS follows one chain to the end, so the first route it finds may be long. The price is memory, since the queue can hold a whole level while DFS only keeps the current path on the stack.
On an undirected graph my BFS visits the start vertex twice. What do I check? | The default allowTraversal in this code marks each vertex the first time it is offered as a neighbour, but it never marks the start. So the start is still open when a neighbour points back at it. I mark the start as seen before the first enqueue, or I pass my own callback that seeds a seen set with the start. With that fix each vertex joins the queue once.
```
```resources
video | Breadth First Search (BFS): Visualized and Explained | https://www.youtube.com/watch?v=xlVX7dXLS64 | Reducible | Animated BFS and why it finds shortest paths in unweighted graphs
article | Breadth-first search | https://cp-algorithms.com/graph/breadth-first-search.html | cp-algorithms | Algorithm, implementation and applications
tool | Graph Traversal (Depth/Breadth First Search) - VisuAlgo | https://visualgo.net/en/dfsbfs | VisuAlgo | Step-by-step BFS on a graph you can edit
```

# algorithms/graph/depth-first-search | learn
```quiz
What keeps track of where the recursive DFS is on the graph? | A priority queue ; A hash table ; The call stack ; A ring buffer | 2 | Each recursive call is one step down the current path, and returning pops that step. The open calls are the path.
On the traced graph DFS reaches A, B, D, C, E, F while BFS reaches A, B, C, D, E, F. What explains the difference? | DFS sorts neighbours before it visits them ; BFS runs on the reversed graph ; DFS follows one path to the end before returning ; BFS skips vertices it has already reached | 2 | DFS goes as deep as it can and backs out, so D is entered before C. BFS finishes every vertex one edge away before going further.
A DFS on a chain of 100,000 vertices throws a RangeError. What is the cause? | The graph has a cycle, so remove the duplicated edges ; The visited set is too small, so size it to the vertex count ; The neighbours are unsorted, so sort them before recursing ; The recursion depth exceeds the call stack, so use an explicit stack | 3 | Each recursive call keeps a frame, and the stack is limited. An explicit stack keeps the same order without the recursion.
```
```interview
How does depth-first search work and what does it cost? | I enter a vertex, then recurse into every neighbour I have not seen yet. Each call stays open until all of that branch is finished, then I back out. The open calls form the current path, so the recursion depth is the length of that path. Each vertex and edge is handled a constant number of times, so the time is O(V + E).
Why use DFS instead of BFS? | DFS needs only the current path on the stack, while BFS can hold a whole level in its queue, so DFS uses less memory on a wide graph. It is also the natural tool for questions about finishing times, such as cycles in a directed graph, topological order and connected components. I use BFS instead when I want the fewest edges.
My DFS never finishes on a graph with a cycle. What do I check? | I check the allowTraversal callback. The default one marks each vertex the first time it is offered and refuses it afterwards, so a cycle cannot loop. A custom callback that returns true for every neighbour, or never records what it let through, keeps re-entering the cycle until the stack overflows. I make it record each vertex it allows, and I seed it with the start vertex as the lesson shows.
```
```resources
video | Depth First Search Algorithm | https://www.youtube.com/watch?v=7fujbpJ0LB4 | WilliamFiset | DFS walkthrough with code
article | Depth First Search | https://cp-algorithms.com/graph/depth-first-search.html | cp-algorithms | Algorithm, implementation and applications
tool | Graph Traversal (Depth/Breadth First Search) - VisuAlgo | https://visualgo.net/en/dfsbfs | VisuAlgo | Step-by-step DFS on a graph you can edit
```

# algorithms/graph/detect-cycle | learn
```quiz
In an undirected graph, why is going A to B and straight back to A not a cycle? | It reuses the same edge, which a simple cycle forbids ; It visits too few vertices to close a loop ; It leaves the graph disconnected after the move ; It changes the parent of A in the search tree | 0 | A simple cycle is a closed route with no repeated edge or vertex. Walking back over the edge just used repeats that edge.
Why does the undirected DFS ignore the edge from a vertex back to its parent? | Because parent edges are always the heaviest ; Because the parent is already in the black set ; Because that edge is the one just walked, not a cycle ; Because the search always starts at the parent | 2 | Every undirected edge is walkable both ways, so the parent is always seen again as a neighbour. Only a visited vertex that is not the parent means a cycle.
The disjoint-set test merges the two ends of each edge. What does it mean when both ends are already in one group? | The graph has a vertex with no edges ; The edge closes a cycle ; The edge must be reversed before merging ; The graph is still a tree | 1 | A merge only happens between separate groups. If the ends are already joined, a path between them exists and this edge closes it.
```
```interview
How do you detect a cycle in a directed graph and what does it cost? | I run a depth-first search and keep three sets: not visited, on the current path, and finished. If I reach a vertex that is still on the current path, the walk has come back to itself and there is a cycle. After finishing a vertex I move it to the finished set so I never explore it again. Each vertex and edge is handled once, so it is O(V + E).
Why use disjoint sets rather than DFS for an undirected graph? | The DFS version has to ignore the edge back to the parent, because every undirected edge is seen from both ends. Disjoint sets avoid that: I start with each vertex alone, merge the ends of each edge, and an edge whose ends share a set closes a cycle. It also looks at every edge, so it finds a cycle in any component, not just the one I started from. With union by rank and path compression each lookup and merge is close to constant time.
My cycle check says there is no cycle, but I know there is one. What do I check? | I check whether the cycle sits in a part of the graph the search never reached. The undirected DFS in this lesson starts from one vertex, so with edges A-B plus the triangle C-D-E it returns null. I wrap the search so it starts again from every vertex not yet visited, or I switch to the disjoint-set version, which walks all the edges.
```
```resources
video | G-19. Detect cycle in a directed graph using DFS | https://www.youtube.com/watch?v=9twcmtQj4DU | take U forward | Tracks the current recursion path to spot a back edge
article | Checking a graph for acyclicity and finding a cycle in O(M) | https://cp-algorithms.com/graph/finding-cycle.html | cp-algorithms | DFS colouring method that finds a cycle
```

# algorithms/graph/topological-sorting | learn
```quiz
When does a directed graph have a topological order? | When every vertex has an incoming edge ; When it has fewer edges than vertices ; When it is strongly connected ; When it has no directed cycle | 3 | An order needs every edge to point forward, which a cycle makes impossible. Every DAG has at least one such order.
The lesson's topologicalSort still returns a list for a graph with a cycle. Why is that list not an ordering? | The stack order is reversed for cyclic graphs ; The DFS never notices the cycle, so the order is invalid ; The visited set drops the cyclic vertices ; A cycle makes the edge count exceed V | 1 | The code only pushes vertices as DFS finishes them and never tests for an open vertex. A cycle goes unreported and some edge points backwards in the result.
With the prerequisite-count method, how do you know the graph has a cycle? | Every vertex reaches a count of zero at some point ; Some vertex is taken twice from the ready list ; The stack comes out in sorted order ; The ready list empties before every vertex is placed | 3 | A cycle leaves each vertex in it with an unfinished prerequisite, so none of them ever becomes ready. If the ready list runs dry early, the rest is blocked.
```
```interview
How does a topological sort work and what does it cost? | I can count unfinished prerequisites for each vertex and repeatedly take one whose count is zero. Or I run a depth-first search and push each vertex onto a stack when everything it points to is done, then read the stack from the top. Both give a valid order, though not always the same one. Each vertex and edge is handled once, so the cost is O(V + E).
Why does the dependency edge run from lib to app and not the other way? | The order lists each vertex before everything it points to. If app needs lib, then lib must be installed first, so the edge must leave lib and arrive at app. Getting the direction backwards produces an order that installs app before its dependency. That error still looks like a valid sort, so a test on the output order is what catches it.
Deploys started running in the wrong order after I added a dependency. What do I check? | I check whether the code detects cycles at all. The DFS version in this lesson never notices one: it still returns a list, and that list breaks some edges. I run a cycle check first and refuse to schedule when one is found. The counting method does notice it, because the ready list empties before every vertex is placed.
```
```resources
video | Topological Sort Algorithm | https://www.youtube.com/watch?v=eL-KzMXSXXI | WilliamFiset | Topological ordering of a DAG using DFS
article | Topological Sorting | https://cp-algorithms.com/graph/topological-sort.html | cp-algorithms | DFS-based topological sort with code
tool | Topological Sort (DFS) | https://www.cs.usfca.edu/~galles/visualization/TopoSortDFS.html | David Galles (USFCA) | Animated topological sort on a directed graph
```

# data-structures/disjoint-set | replace
A disjoint set (also called union-find) holds items split into non-overlapping groups and answers whether two items share a group in near constant time. It merges two groups just as fast. Kruskal's minimum spanning tree and cycle checks depend on it, which is why graph interviews keep asking about it.

## The idea

Each group is a tree stored in one array: `parent[i]` is the item directly above i, and a root points at itself. Two items share a group when walking upward from both reaches the same root. In the array `0 0 0 2 0 4`, item 5 points to 4, item 4 points to 0, and 0 is a root, so 5 belongs to 0's group. Item 3 points to 2, and 2 points to 0, so 3 belongs to that group too even though its parent is not 0. That gap between same parent and same root is where most bugs come from.

Two rules make it fast. Path compression: after a find, point every item on the walked path straight at the root. Union by rank: hang the shorter tree under the taller one, and when the heights are equal, pick one root and add one to its rank. Together they keep the trees flat, so a find is a hop or two.

## Step by step

Six items numbered 0 to 5, starting as six roots. Each row is the parent array after the call.

| Operation | Parent of 0 to 5 | What happened |
| --- | --- | --- |
| start | 0 1 2 3 4 5 | every item is its own root |
| union(0, 1) | 0 0 2 3 4 5 | equal heights, so 1 goes under 0 and the rank of 0 becomes 1 |
| union(2, 3) | 0 0 2 2 4 5 | equal heights, so 3 goes under 2 and the rank of 2 becomes 1 |
| union(0, 2) | 0 0 0 2 4 5 | both roots have rank 1, so 2 goes under 0 and the rank of 0 becomes 2 |
| union(4, 5) | 0 0 0 2 4 4 | equal heights, so 5 goes under 4 and the rank of 4 becomes 1 |
| union(5, 3) | 0 0 0 2 0 4 | the root of 5 is 4 with rank 1, the root of 3 is 0 with rank 2, so the shorter tree goes under the taller |
| find(5) | 0 0 0 2 0 0 | the walk 5 to 4 to 0 points 5 straight at 0 (4 already points there) |

The last find covered two hops, and the next find(5) covers one. Without the rewrite, repeated finds on a long chain would keep paying for the chain.

```mermaid The parent array as a tree after five unions: find(5) walks 5 to 4 to 0, and path compression then points 5 straight at 0
flowchart TD
  N0[0 root] --- N1[1]
  N0 --- N2[2]
  N0 --- N4[4]
  N2 --- N3[3]
  N4 --- N5[5]
  class N0 focus
  class N5 focus
```

The two uses that come up in interviews. Cycle detection: process the edges one by one and union the two ends; if the ends already share a root before the union, that edge closes a cycle. Connected components: union the ends of every edge, then count the items whose parent is themselves.

## Cost

| Operation | Cost | Why |
| --- | --- | --- |
| make a group | O(1) | one slot in the parent array |
| find | O(alpha(n)) | compression keeps the walk to one or two hops |
| union | O(alpha(n)) | two finds plus one pointer write |
| count groups | O(n) | one pass over the parent array |

alpha is the inverse Ackermann function, at most 4 for any n that fits in memory, so treat it as a constant. Space is O(n) for the parent array and the ranks. Dropping the rank rule lets a chain build to n levels, which makes find O(n); dropping path compression leaves find at O(log n) at best. Keep both.

For 1,000,000 items (an invented size) the parent and rank arrays hold 1,000,000 numbers each, and a find after compression touches two or three of them.

## In interviews

The pattern appears as number of connected components, redundant connection (which edge closes a cycle), accounts merge (group rows that share an email), number of provinces, and satisfiability of equality equations. Kruskal's algorithm is the graph version: sort the edges by weight, union the ends, and skip an edge whose ends already share a root.

Edge cases: an edge from an item to itself, the same edge given twice, items that never appear in any edge (each is its own group), and a graph that is already fully connected. In a matrix problem the items are usually cells, with the row and column flattened into one number.

## Common mistake

Comparing parent pointers instead of roots. With the array `0 0 0 2 0 4`, the test `parent[5] === parent[3]` compares 4 with 2, says no, and the code reports that 5 and 3 are in different groups when both sit under root 0. The fix is to compare `find(5)` with `find(3)`, and to have find rewrite the pointers on the way up so the next call is cheaper. The same mistake appears as always attaching the second root to the first with no height check, which lets tall chains form and slows finds.

# algorithms/graph/dijkstra | replace
Dijkstra's algorithm finds the cheapest route from one vertex to every other when no edge weight is negative. It grows a settled region from the source, always taking the closest vertex not yet settled. Interviews use it for routing and as the template for priority-queue path problems.

## The idea

Keep a best known distance per vertex, 0 for the source and infinity for the rest, plus which vertex gave each one its best route. Repeatedly take the unsettled vertex with the smallest distance and settle it, because that distance cannot improve any more. Then relax its edges: for each neighbour, lower its recorded distance when going through the settled vertex is cheaper.

Settling is safe with non-negative weights because any other route to that vertex must leave through some unsettled vertex that is already at least as far away, and each extra edge adds zero or more. A negative edge breaks that sentence, and with it the algorithm.

The example graph is invented.

## Step by step

| Round | Settled vertex (distance) | What changed | A | B | C | D | E |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | A (0) | B gets 4, C gets 1 | 0 | 4 | 1 | - | - |
| 2 | C (1) | B drops from 4 to 3, D gets 6 | 0 | 3 | 1 | 6 | - |
| 3 | B (3) | D drops from 6 to 4 | 0 | 3 | 1 | 4 | - |
| 4 | D (4) | E gets 7 | 0 | 3 | 1 | 4 | 7 |
| 5 | E (7) | nothing can improve | 0 | 3 | 1 | 4 | 7 |

A dash means the vertex was not reached yet. The cheapest route to E is A, C, B, D, E for 1 + 2 + 1 + 3 = 7. A distance array alone gives the cost but not the path, so the code also keeps the vertex that gave each distance; walking it backwards rebuilds the route in O(V).

```mermaid Five vertices, six directed edges: the cheapest route to E is A to C to B to D to E for a total of 7, not 8 through the direct road of 4 from A to B
flowchart LR
  A[A] -->|4| B[B]
  A -->|1| C[C]
  C -->|2| B
  C -->|5| D[D]
  B -->|1| D
  D -->|3| E[E]
  class A focus
```

Negative edges: with A to B 2, A to C 5 and C to B -4, B settles at 2 in the first round, and when C settles later the route costing 5 - 4 = 1 is ignored because B is already closed. The true answer is 1. Use Bellman-Ford instead: it relaxes every edge V - 1 times, costs O(V * E), accepts negative edges, and reports a negative cycle if one more round still improves something.

## Cost

With a binary heap, each edge is relaxed once and each improvement pushes an entry, so the work is O((V + E) log V), usually written O(E log V). Scanning an array for the closest vertex costs O(V squared), which wins on a dense graph where nearly every vertex is examined V times.

Numbers, both invented. For V = 10,000 and E = 50,000 the heap does about 50,000 operations of about 14 steps, roughly 700,000, against 10,000 scans of 10,000 slots, 100,000,000. For V = 1,000 and E = 500,000 the array does about 1,000,000 steps and the heap about 5,000,000, so the array wins here.

Space is O(V + E) for the graph plus O(V) for the distances and the parent vertices.

## In interviews

Direct questions: network delay time (how long until every node hears the signal), cheapest flights within k stops (the limit makes it Bellman-Ford or a layered graph), minimum effort path and swim in rising water (the same code with the maximum edge weight as the cost of a route). Grids with weights of 0 or 1 use a deque and stay O(V + E).

State the edge cases: an unreachable target, reported as infinity rather than 0; a source with no outgoing edges; several edges between the same pair, where only the cheapest matters; zero-weight edges, which are fine; negative weights, which are not. The mistake people make is running a plain breadth-first search on a weighted graph, which is only correct when every edge has the same weight.

## Common mistake

Replacing the priority queue with a first in, first out queue. On the example graph, A queues B at 4 and C at 1, and B leaves first, so B settles at 4. C then finds the route of cost 3 to B, but B is already closed and the improvement is dropped. The run returns B = 4, D = 5, E = 8 instead of 3, 4 and 7. The fix is to take the smallest distance every time with a min-heap, and to skip a vertex popped after it was already settled.

# data-structures/disjoint-set | learn
```quiz
With the parent array 0 0 0 2 0 4, which item is the root of the group holding 5? | Item 0 ; Item 4 ; Item 2 ; Item 5 | 0 | The walk goes 5 to 4 to 0, and 0 is its own parent, so 0 is the root.
What does path compression change after a find? | It sorts the items inside the group ; It stores the group size on every item ; It points every item on the path at the root ; It removes items that are not roots | 2 | Every item on the walked path is pointed straight at the root, so the next find is a hop or two.
Two items have different parents but the same root. What does that tell you? | They are in different groups ; One of the parents is stale ; The array is corrupt ; They are in the same group | 3 | A group is defined by its root, and the parent is only the step above.
```
```interview
What does a disjoint set store, and what do the two speed tricks do? | It stores groups as a forest in one parent array, where a root points at itself. A find walks up to the root, which is how two items are compared. Path compression rewrites the walked path to point at the root, so later finds are a hop or two. Union by rank hangs the shorter tree under the taller one, so a chain cannot form, and together the operations cost near constant time. I would say that out loud in the interview, then name Kruskal as the use.
Why compare roots instead of parents when checking whether two items are connected? | I compare roots, not parents, because a group is defined by its root. Two items in the same group can have different parents, since the parent is only the step above. With the array 0 0 0 2 0 4, items 3 and 5 have parents 2 and 4 yet both belong to 0. Comparing parents would split one group into several and report a false negative, while comparing find of each item is the only test that matches the definition of a group.
Kruskal's run produces a spanning tree with a cycle in production. What do you check? | I would check whether the union is skipped when the two ends already share a root, because that check is what rejects an edge that would close a cycle. Then I would check the edge list for the same edge given twice, since after the first union the repeat looks like a cycle. If ranks are written to the wrong index, a union can attach a root to a node that is not a root, which corrupts the forest. A test on a small graph with a known answer, such as a four-node square, shows each of those cases quickly.
```
```resources
video | Union Find - Union and Find Operations | https://www.youtube.com/watch?v=0jNmHPfA_yE | WilliamFiset | Walks through union and find on an array-backed forest
article | Disjoint Set Union | https://cp-algorithms.com/data_structures/disjoint_set_union.html | cp-algorithms | Path compression and union by size or rank with code
tool | Union-Find visualisation | https://visualgo.net/en/ufds | VisuAlgo | Animated union and find on disjoint sets
```

# algorithms/graph/dijkstra | learn
```quiz
Dijkstra has settled A, and the queue holds B at 7 and C at 4. Which vertex is settled next? | B, because it was added first ; C, because its distance is smaller ; B, because it has more edges ; Whichever arrives first | 1 | The closest unsettled vertex is the only safe choice, which is the point of the priority queue.
Why does a negative edge break Dijkstra? | It makes the heap unstable ; It creates routes with zero cost ; A settled vertex can later become cheaper ; It removes the need for a queue | 2 | The proof that a settled distance is final assumes every extra edge adds zero or more.
Dijkstra on a sparse graph runs in O(E log V) with which pairing? | An adjacency list with a binary heap ; An adjacency matrix with a linear scan ; An adjacency list with a FIFO queue ; An adjacency matrix with a binary heap | 0 | The heap holds the candidate distances and the list keeps the out-edges, so each edge is relaxed once.
```
```interview
What does Dijkstra's algorithm compute, and how does it get there? | It finds the cheapest route from one source to every other vertex when no edge is negative. It keeps a best known distance per vertex and settles the closest unsettled one, because no later route can beat it. Each settled vertex relaxes its edges, lowering any neighbour whose current route is worse. The result is a shortest path tree, which means the distances plus the vertex that gave each one. I always state the no-negative-edges assumption before I start.
Why choose a heap or an array scan for the closest vertex? | A binary heap on an adjacency list costs O(E log V) and is the default for sparse graphs. A linear scan over an array of distances costs O(V squared), which is better when the graph is dense, because the heap then pushes a great many entries. A Fibonacci heap improves the theory to O(E + V log V) but has a large constant and is not worth writing in an interview. I would state the density of the input before picking one.
A route service returns a cost that is too high on some requests. Where do you look? | I would start with the queue, because a first in, first out queue settles vertices in insertion order and can close a vertex before a cheaper route to it is found, which leaves the reported cost too high. Logging each settled vertex with the distance it was closed at shows whether a vertex was closed above the value it should have had. Then I would check that every edge of a settled vertex was relaxed, since a skipped relaxation also leaves a cost too high. The fix is a min-heap keyed by distance plus a check that skips vertices already settled.
```
```resources
video | Dijkstra's Shortest Path Algorithm | https://www.youtube.com/watch?v=pSqmAO-m7Lk | WilliamFiset | Explains Dijkstra with a priority queue and worked examples
article | Dijkstra Algorithm | https://cp-algorithms.com/graph/dijkstra.html | cp-algorithms | Proof idea and implementations from dense to heap-based
tool | Dijkstra visualisation | https://www.cs.usfca.edu/~galles/visualization/Dijkstra.html | David Galles | Step-by-step Dijkstra on a weighted graph
```

# foundations/bipartite-graph | learn
```quiz
What does it mean for a graph to be bipartite? | Any split into two groups, ignoring the edges ; Two sides with every edge between them ; Two sides with every edge inside one side | 1 | Every edge must cross from one side to the other, so no edge may stay inside a side.
During the walk a neighbour already carries the same side as the current node. What follows? | The graph is a forest with no cycles ; The queue needs a second start node ; The graph has an odd cycle ; The node must be recoloured | 2 | An edge inside one side closes an odd cycle, and no two-colouring can remove it.
The graph has three components and the first two pass. What must the code still do? | Start the walk again from each unvisited node ; Stop and return true after the first component ; Run the walk twice to confirm the result ; Sort the nodes by degree before starting | 0 | Each component needs its own start, and one bad component makes the whole graph fail.
```
```interview
What makes a graph bipartite | I define it as a graph whose nodes split into two sides with every edge crossing from one side to the other. That is the same as being two-colourable, and a colouring walk is how I test it. An equivalent fact I use is that a graph is bipartite exactly when it has no odd cycle. A triangle fails and any even cycle passes.
BFS or DFS for the colouring, and why | I use BFS by default because it assigns sides level by level and the queue keeps it iterative, so a long path cannot overflow the call stack. DFS gives the same answer with less code but recurses as deep as the component, and a path of a hundred thousand nodes throws a RangeError in JavaScript. The cost is the same either way, O of V plus E time and O of V extra space. For an edge list arriving in arbitrary order, BFS is the safer default.
My colouring returns true on a graph with a triangle, where do I look | I look at the branch that handles a neighbour which already has a side. If the code assigns sides only to unset neighbours and never compares an already-set one, it walks the whole graph and returns true, because the conflicting edge is skipped without a word. I would add an assertion that every edge crosses before returning, which fails on the second step of a triangle. The fix is the comparison branch, and then that step reports the clash.
```
```resources
video | Is Graph Bipartite? - Leetcode 785 - Python | https://www.youtube.com/watch?v=mev55LTubBY | NeetCodeIO | Two-coloring a graph with DFS or BFS
article | Check whether a graph is bipartite | https://cp-algorithms.com/graph/bipartite-check.html | cp-algorithms | BFS coloring check with code
article | Bipartite graph | https://en.wikipedia.org/wiki/Bipartite_graph | Wikipedia | Definition and the odd cycle characterization
```
