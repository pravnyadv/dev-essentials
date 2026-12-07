# algorithms/graph/bellman-ford | before References
Bellman-Ford on a small digraph with source S and the edges relaxed in this fixed order: A to C (2), B to A (-3), S to A (4), S to B (5), C to D (1). The table shows the best known distance to each vertex after every round, and which edges improved something.

```mermaid The example graph: the negative edge B to A makes the route through B cheaper than the direct edge S to A
flowchart TD
  S -->|4| A
  S -->|5| B
  B -->|-3| A
  A -->|2| C
  C -->|1| D
  class B focus
```

| Round | S | A | B | C | D | Edges that improved |
|---|---|---|---|---|---|---|
| start | 0 | inf | inf | inf | inf | - |
| round 1 | 0 | 4 | 5 | inf | inf | SA SB |
| round 2 | 0 | 2 | 5 | 6 | 7 | AC BA CD |
| round 3 | 0 | 2 | 5 | 4 | 5 | AC CD |
| round 4 | 0 | 2 | 5 | 4 | 5 | none, stop |

A reaches 2 via S, B, A instead of 4 directly. Round 4 changes nothing, so a version with an early exit can stop there, which is the best case in the complexity section. The lesson code has no such check and always runs |V| - 1 = 4 rounds. The order edges are relaxed in changes the intermediate rows but never the final answer. The table uses the order above so each round is easy to follow, while the code walks the vertices in the order they were added.

# algorithms/graph/floyd-warshall | before Example
One cell of the update, using numbers from the tables below: in the pass for k = 2, the entry for 4 to 3 improves from infinity to 1 because going through vertex 2 costs -1 + 2. The 2 on the edge from 2 to 3 is the entry from the k = 1 table (it was 3 before that pass).

```mermaid Pass k = 2 for the pair 4 to 3: the direct entry is infinity, the route through vertex 2 costs 1
flowchart LR
  V4[Vertex 4] -->|direct: inf| V3[Vertex 3]
  V4 -->|-1| V2[Vertex 2]
  V2 -->|2| V3
  class V2 focus
  class V3 good
```

# algorithms/graph/kruskal | before Minimum Spanning Tree
A trace on a 6-vertex graph (edge weights invented for the example). The edges are taken in order of weight, and an edge is skipped when both ends are already connected.

```mermaid The example graph, with the edge weight on each line
flowchart TD
  A ---|4| B
  A ---|2| C
  B ---|1| C
  B ---|5| D
  C ---|8| D
  C ---|10| E
  D ---|2| E
  D ---|6| F
  E ---|3| F
```

| Step | Edge | Weight | Decision | Total so far |
|---|---|---|---|---|
| 1 | B-C | 1 | add | 1 |
| 2 | A-C | 2 | add | 3 |
| 3 | D-E | 2 | add | 5 |
| 4 | E-F | 3 | add | 8 |
| 5 | A-B | 4 | skip, would form a cycle | 8 |
| 6 | B-D | 5 | add | 13 |
| 7 | D-F | 6 | skip, would form a cycle | 13 |
| 8 | C-D | 8 | skip, would form a cycle | 13 |
| 9 | C-E | 10 | skip, would form a cycle | 13 |

The tree uses 5 edges (one fewer than the 6 vertices) and costs 13. The skipped edges A-B, D-F, C-D and C-E each join two vertices that earlier edges had already connected.

# algorithms/graph/prim | before Minimum Spanning Tree
Prim on the same 6-vertex graph as the Kruskal lesson (weights invented), starting at A. The picture above uses its own weights, and in this example there are no ties in Prim's choices. Each step lists the edges that leave the tree so far and takes the cheapest.

```mermaid The example graph, with the edge weight on each line
flowchart TD
  A ---|4| B
  A ---|2| C
  B ---|1| C
  B ---|5| D
  C ---|8| D
  C ---|10| E
  D ---|2| E
  D ---|6| F
  E ---|3| F
```

| Step | Edges leaving the tree (name:weight) | Cheapest taken | New vertex | Total so far |
|---|---|---|---|---|
| 1 | AC:2 AB:4 | A-C | C | 2 |
| 2 | BC:1 AB:4 CD:8 CE:10 | B-C | B | 3 |
| 3 | BD:5 CD:8 CE:10 | B-D | D | 8 |
| 4 | DE:2 DF:6 CE:10 | D-E | E | 10 |
| 5 | EF:3 DF:6 | E-F | F | 13 |

Prim and Kruskal both end at 13. They build the same tree here by different routes, one growing from A, the other joining the cheapest edges anywhere.

# algorithms/graph/strongly-connected-components | before Code
A strongly connected component is a largest group of vertices in which every vertex can reach every other one. Every vertex belongs to exactly one such group, so the algorithm splits the graph into groups. In the example below, A, B, C form one group and D, E, F another.

The lesson code runs two depth-first passes (Kosaraju). A trace on a 6-vertex digraph with edges A to B, B to C, C to A, B to D, D to E, E to F, F to D.

```mermaid Example digraph: A, B, C loop among themselves, D, E, F loop among themselves, and B points into D
flowchart TD
  subgraph S1[Component 1]
    A --> B
    B --> C
    C --> A
  end
  subgraph S2[Component 2]
    D --> E
    E --> F
    F --> D
  end
  B --> D
```

A vertex finishes when the search has explored everything reachable from it and is about to step back. Start at A: A goes to B, B goes to C, C only points back to A (already seen), so C finishes first. Then B tries D, D goes to E, E to F, and F finishes, then E, then D, then B, then A.

| Pass | What happens | Result |
|---|---|---|
| 1: DFS on the original graph from A | record each vertex when it finishes | finish order C, F, E, D, B, A |
| Reverse every edge | the edge B to D now points D to B | the loops stay, the link between them flips |
| 2: DFS on the reversed graph, taking vertices from the latest finisher | start at A | everything reached is one component: {A, C, B} then {D, F, E} |

Reversing the edges does not change which vertices belong together: if A and C can reach each other, they still can after every edge is flipped. What changes is the link between loops. In the original graph B leads into D. In the reversed graph D leads into B, so a search that starts in D's loop would leak into A's loop. The finish order prevents that. The vertex that finishes last (A) is always in a loop that no other loop points into in the original graph, so a search from it in the reversed graph can only reach its own loop. Once that loop is removed from play, the next-latest unvisited finisher (D) is again in a loop that only points at loops we already used. Try it: in the reversed graph, start at D instead of A and watch it collect all six vertices.

# algorithms/graph/articulation-points | before Code
Two triangles, A B C and D E F, joined by the single edge C to D. The goal is to find which single vertices split the graph when removed.

```mermaid Triangles A B C and D E F, joined by the edge C to D: removing C or D disconnects the graph
flowchart LR
  A --- B
  B --- C
  C --- A
  C --- D
  D --- E
  E --- F
  F --- D
  class C bad
  class D bad
```

Depth-first search from A gives each vertex a discovery time (disc) and a low value, the earliest discovery time reachable from its subtree using at most one back edge. Neighbors are visited in the order the edges were added, which here is alphabetical. A different order changes the disc numbers but never the set of articulation points.

| Vertex | disc | low | DFS parent |
|---|---|---|---|
| A | 1 | 1 | none (root) |
| B | 2 | 1 | A |
| C | 3 | 1 | B |
| D | 4 | 4 | C |
| E | 5 | 4 | D |
| F | 6 | 4 | E |

The rule from the code: a non-root vertex u is an articulation point when some child c has disc[u] <= low[c], meaning c's subtree cannot reach above u. Here C qualifies (child D has low 4 and C has disc 3), and D qualifies (child E has low 4 and D has disc 4). The root A has one DFS child, so it is not one. A root counts only with two or more children.

The DFS goes A, B, C, D, E, F along the edges A-B, B-C, C-D, D-E, E-F. The two edges it did not walk, C-A and F-D, are back edges: they lead from a vertex to one found earlier. They are why C has low 1 (it can jump back to A) and F has low 4 (it can jump back to D). D's subtree {D, E, F} has no back edge that reaches C or A, so removing D or C cuts it off.

# algorithms/graph/bridges | before Code
A square A, B, C, D with a tail D to E to F. Edges that sit on a cycle are never bridges, so only the tail should be flagged.

```mermaid Square A B C D with a tail D to E to F. The two tail edges, D-E and E-F, are the bridges (the red boxes mark the far ends of those edges). The four square edges sit on a cycle, so none of them is a bridge
flowchart LR
  A --- B
  B --- C
  C --- D
  D --- A
  D --- E
  E --- F
  class E bad
  class F bad
```

Depth-first search from A records a discovery time (disc) per vertex and a low value, the earliest discovery time reachable from its subtree. A tree edge from u to v is a bridge when low[v] is greater than disc[u], so nothing below v can climb back past u.

| Tree edge | disc of upper end | low of lower end | Verdict |
|---|---|---|---|
| E-F | 5 | 6 | bridge |
| D-E | 4 | 5 | bridge |
| C-D | 3 | 1 | on a cycle |
| B-C | 2 | 1 | on a cycle |
| A-B | 1 | 1 | on a cycle |

Neighbors are visited in the order the edges were added, here alphabetical. The square collapses to one low value because it forms a cycle, and the two tail edges have no way back up.

This looks like the articulation rule, but it uses "greater than" instead of "greater than or equal". If something below v has a back edge to u itself, then the edge u-v sits on a cycle and is not a bridge, yet removing the vertex u would still split the graph. So a back edge that lands exactly on u (low[v] equals disc[u]) saves the edge but not the vertex. For a bridge, nothing below v may reach u or anything above u.

# algorithms/graph/eulerian-path | before Code
The test has two parts. First, all the edges must be in one connected piece (ignore vertices with no edges). Second, count the vertices with an odd number of edges: 0 gives a circuit, 2 gives a trail that starts at one odd vertex and ends at the other, anything else gives neither. The code below checks only the second part, so give it a connected graph.

```mermaid Deciding whether an Eulerian path or circuit can exist, once the graph is connected
flowchart TD
  A[Count odd-degree vertices] --> B{How many?}
  B -->|0| C[Circuit exists]
  B -->|2| D[Trail from an odd vertex]
  B -->|any other number| E[Neither exists]
  class C good
  class D good
  class E bad
```

In the Königsberg puzzle the city's seven river bridges are the edges and the four pieces of land are the vertices. (These are ordinary bridges, not the graph-theory bridges of the previous lesson.) The number of bridges touching each piece of land is its degree:

| Land mass | River bridges touching it (degree) | Odd or even |
|---|---|---|
| Central island | 5 | odd |
| North bank | 3 | odd |
| South bank | 3 | odd |
| East land | 3 | odd |

Four odd vertices is more than two, so no walk can cross every bridge exactly once.

Once you know a path exists, the code builds it by walking and deleting edges. The rule (Fleury's algorithm): at each vertex, take any edge that is not a cut edge, because crossing a cut edge cuts off the rest of the graph behind you and you could never come back to use those edges. Only take a cut edge when it is the only edge left at that vertex. That is why the code recomputes the cut edges with `graphBridges` after each deletion. It is simple but slow: one full bridge search per edge.

# algorithms/graph/hamiltonian-cycle | before Naive Algorithm
The title says path, but the code on this page solves the cycle version: it looks for an order that visits every vertex once and also has an edge from the last vertex back to the first. A graph can have a Hamiltonian path and no cycle (a simple line of 3 vertices does). For that graph this code finds nothing. To solve the path version, drop the closing-edge check and save every full-length path.

# algorithms/graph/hamiltonian-cycle | after Backtracking Algorithm
The code below is a slightly bigger version of this idea. It fixes vertex 0 as the start (any cycle passes through every vertex, so the start does not matter). At each step it tries every vertex that is next to the last one and not yet used. When the path holds all vertices, it checks for an edge back to vertex 0 and, if there is one, saves the path. Then it backs up and keeps searching, so it returns a list of all cycles, empty if there are none, rather than a yes or no answer.

# algorithms/graph/hamiltonian-cycle | before References
The backtracking method on 5 vertices with edges 0-2, 0-3, 0-4, 1-2, 1-3, 1-4, 2-3. Vertex 0 is placed first, then the next free neighbor is tried at each position.

```mermaid The 5-vertex example graph
flowchart TD
  V0((0)) --- V2((2))
  V0 --- V3((3))
  V0 --- V4((4))
  V2 --- V1((1))
  V3 --- V1
  V4 --- V1
  V2 --- V3
```

| Step | Path array | Action |
|---|---|---|
| 1 | 0 2 | extend |
| 2 | 0 2 1 | extend |
| 3 | 0 2 1 3 | extend |
| 4 | 0 2 1 | undo 3 |
| 5 | 0 2 1 4 | extend |
| 6 | 0 2 1 | undo 4 |
| 7 | 0 2 | undo 1 |
| 8 | 0 2 3 | extend |
| 9 | 0 2 3 1 | extend |
| 10 | 0 2 3 1 4 | extend |
| 11 | 0 2 3 1 4 | last vertex touches vertex 0: cycle found |

The method abandons a dead end as soon as no unused neighbor is left, instead of building all orderings (5! = 120, or 24 with vertex 0 fixed first). The lesson code does not stop at step 11: it undoes the step and keeps going, so it lists 4 cycles in all, which are 2 different loops each read in both directions.

Cutting dead ends helps a lot on sparse graphs, but on a graph where nearly every pair of vertices is joined the search can still try close to n! orders. Unlike the Eulerian lesson, where counting odd vertices answers the question at once, no quick test is known for Hamiltonian cycles: it is an NP-complete problem (no known algorithm stays fast as n grows).

# algorithms/graph/travelling-salesman | before Code
TSP is the Hamiltonian cycle problem with road lengths added: first a loop that visits every city once must exist, then we want the shortest one. The "arbitrarily long edge" trick above works when at least one real tour exists, because a tour using a fake edge always costs more than any real tour, so the best tour stays real. If no real tour exists (no loop visits every city once), the best tour found would use a fake edge, which means "no real tour".

# algorithms/graph/travelling-salesman | before References
The code in this lesson is brute force: it tries every route. With a fixed start city there are (n - 1)! orders, and a tour read backwards is the same loop, so about (n - 1)! / 2 different loops. That count is why it stops being usable so quickly.

| Cities n | Different loops (n - 1)! / 2 |
|---|---|
| 4 | 3 |
| 6 | 60 |
| 8 | 2,520 |
| 10 | 181,440 |
| 12 | 19,958,400 |
| 15 | 43,589,145,600 |

Four cities, as in the K4 picture, give 3 loops. Twelve cities already give about 20 million, and 15 cities give more than 43 billion.

Two flaws in the code above, so read it as a teaching sketch and not a finished solver.

First, `getCycleWeight` adds up the edges along the path but leaves out the last edge, the one that goes back to the start. It therefore picks the route with the shortest open path, which can be a poor loop. Example: cities A, B, C, D with AB=1, BC=1, CD=1, BD=2, AC=2, AD=100. The code returns A B C D, whose loop costs 1+1+1+100 = 103, while A B D C costs 1+2+1+2 = 6. To fix it, add the closing edge to the weight: after the loop, add `adjacencyMatrix[lastIndex][firstIndex]`, where those are the matrix positions of the last and first cities.

Second, the code assumes a complete graph, as the model above suggests. Its filter only checks that the last city touches the start, not that every city was visited, so if some pairs of cities have no road it can return a route that skips cities. Add `path.length === graph.getAllVertices().length` to the filter.

Worked example with 4 cities A, B, C, D and AB=1, BC=1, CD=1, BD=2, AC=2, AD=3. The 3 loops are A B C D (1+1+1+3 = 6), A B D C (1+2+1+2 = 6) and A C B D (2+1+2+3 = 8), so the shortest costs 6.

Better than brute force: dynamic programming (the Held-Karp method) cuts the work from about n! to about n^2 * 2^n, which handles roughly 20 to 25 cities. For larger inputs people use heuristics, which give a good tour but not a guaranteed shortest one.

# algorithms/graph/floyd-warshall | after Example
Correction to the k = 1 table: the entry for 4 to 2 is -1, not a bare minus sign. Pass k = 1 only changes the entry for 2 to 3, which drops from 3 to 2 by going 2 to 1 to 3 (4 + -2). Every other entry stays as it was in k = 0.

# algorithms/graph/bellman-ford | after Code
How it works. Keep a best-known distance to every vertex: 0 for the source, infinity for the rest. To relax an edge from u to v with weight w means to check whether going to u and then taking that edge beats the current best for v (distance(u) + w < distance(v)). If it does, update v. One round relaxes every edge once. After round 1, every shortest path that uses one edge is correct. After round 2, every shortest path of up to two edges is correct, and so on. A shortest path never repeats a vertex, so it has at most |V| - 1 edges, and |V| - 1 rounds are enough.

Negative cycles. A negative cycle is a loop of edges whose weights add up to less than 0. If one is reachable from the source, there is no shortest path to anything it reaches, because each trip around makes the path shorter. Example: S to A (1), A to B (-2), B to A (1) loop A, B, A with total -1, so A and B keep dropping by 1 per trip. You can detect this by running one more round after the |V| - 1 rounds: if any edge still improves a distance, a negative cycle is reachable. The code above skips this check, so use it only on graphs you know have no negative cycles, or add that extra round.

# algorithms/graph/floyd-warshall | after Algorithm
A negative cycle is a loop of edges whose weights add up to less than 0, like 1 to 2 (3) and 2 to 1 (-5): going around once costs -2, so you can keep making the path shorter forever and no shortest path exists. A single negative edge, like the -2 in the example below, is fine. Floyd-Warshall assumes there are no negative cycles. If there are, some entry on the diagonal, distance(i, i), ends up below 0, which is how you can detect one.

# algorithms/graph/floyd-warshall | after Code
About nextVertices. The distances matrix is what the algorithm is for. The nextVertices matrix is a bonus whose entries are loosely defined in this code: an entry is either the start vertex (a direct edge) or the middle vertex that last improved the pair. The page text above says no path details are returned, and this matrix is the partial exception. To get a path you would split the pair at the stored middle vertex and repeat on each half. Treat it as a hint, not a ready-made path.

# algorithms/graph/kruskal | top
Time: O(|E| log |E|), dominated by sorting the edges. Space: O(|V|) for the groups, plus the sorted edge list.

# algorithms/graph/kruskal | after Minimum Spanning Tree
Kruskal's algorithm needs an undirected graph, where an edge A-B can be used in both directions. The code below throws an error if you give it a directed graph.

# algorithms/graph/kruskal | after Code
How the code spots a cycle. Every vertex starts in its own group. Adding an edge merges the groups of its two ends. An edge whose two ends are already in the same group would close a loop, so it is skipped. In the trace: after B-C and A-C, the vertices A, B and C share a group, so A-B (4) is skipped. The structure that keeps these groups is called a disjoint set (or union-find).

# algorithms/graph/prim | after Code
The table lists only edges that still leave the tree. The code does not remove old edges from its queue. It throws them away when it pulls them out and finds both ends already in the tree (AB:4 is such an edge after step 2).

Prim's algorithm grows one tree from one start vertex. If the graph is not connected, it only covers the part reachable from the start, while Kruskal's gives a forest for the whole graph.

# algorithms/graph/bellman-ford | learn
```quiz
A graph has 6 vertices. How many rounds of relaxing every edge does the textbook version run? | 3 ; 5 ; 6 ; 9 | 1 | A shortest path holds at most V minus 1 edges, so 5 rounds cover every case.
After the last full round, one extra round still lowers a distance. What does that prove? | The edge order is wrong ; The source vertex is missing ; The graph has a reachable negative cycle ; The table needs a second pass | 2 | Only a loop with a negative total can keep lowering a distance, so the extra round is the standard cycle test.
In the lesson graph S to A is 4, S to B is 5 and B to A is -3. What is the final distance to A? | 2 ; 3 ; 4 ; 9 | 0 | The route S then B then A costs 5 plus -3, which is 2, below the direct edge of 4.
```
```interview
How does Bellman-Ford find shortest paths, and what does it cost? | I keep a best known distance for every vertex, 0 at the source and infinity elsewhere. Each round relaxes every edge once, so after k rounds every path with at most k edges holds its true cost. A shortest path never repeats a vertex, so V minus 1 rounds are enough. An extra round that still improves something proves a reachable negative cycle. The cost is O of V times E time and O of V space.
Why use Bellman-Ford instead of Dijkstra? | Dijkstra is faster when no edge is negative, about O of E log V with a heap. Bellman-Ford allows negative weights, which breaks Dijkstra's argument that a settled distance is final. The price is the extra V factor, so I only pay it when negative edges are real. The other reason to pick it is the cycle check, which a routing protocol needs to notice a route that keeps getting cheaper.
A distance keeps falling every time I print it in a loop. What is happening? | A reachable negative cycle does exactly that, since each trip around adds a negative total. I confirm it with one extra round after the V minus 1 rounds, because an edge that still improves a distance is proof. If the code never stops, that is the same bug written differently. The fix is to report the cycle, or to reject the input, rather than return a distance.
```
```resources
video | Bellman Ford Algorithm, Shortest path and Negative cycles | https://www.youtube.com/watch?v=lyw4FaxrwHg | WilliamFiset | Explains relaxing every edge V-1 times and detecting negative cycles
article | Bellman-Ford Algorithm | https://cp-algorithms.com/graph/bellman_ford.html | cp-algorithms | Algorithm, implementation and negative cycle handling
tool | VisuAlgo Single-Source Shortest Paths | https://visualgo.net/en/sssp | VisuAlgo | Animated Bellman-Ford alongside Dijkstra on editable graphs
```

# algorithms/graph/kruskal | learn
```quiz
What does Kruskal's algorithm do with an edge whose two ends already sit in one group? | It adds it and marks a cycle ; It swaps it for the next heavier edge ; It skips it, since it would close a loop ; It removes both ends from the tree | 2 | The groups record what is already connected, so such an edge would form a cycle and the tree must skip it.
A connected graph has 8 vertices. How many edges does Kruskal's tree end with? | 7 ; 8 ; 9 ; 16 | 0 | A spanning tree on n vertices always holds n minus 1 edges, which is 7 here.
Which step dominates the running time? | The union of two groups ; Sorting the edge list ; Looking up a vertex group ; Adding edges to the tree | 1 | The sort of E edges costs O of E log E, which is larger than the near constant cost of each set operation.
```
```interview
How does Kruskal's algorithm build a minimum spanning tree? | I sort every edge by weight and put each vertex in its own group. I walk the edges from lightest to heaviest and keep one only when its ends sit in different groups. Keeping it merges the groups, so the kept edges can never form a cycle. The sort dominates the cost at O of E log E, and each group operation is near constant.
Why choose Kruskal over Prim? | Kruskal takes an edge list and needs no start vertex, so it suits input that arrives as edges from a file. It also returns a forest when the graph is disconnected, where Prim covers only what the start can reach. Prim is usually the better choice on a dense graph, because its simple array version runs in O of V squared, below E log E when E is near V squared. On a sparse graph either is fine, and Kruskal is the shorter one to write.
My Kruskal run returns fewer edges than the tree needs. What do you check? | Fewer edges than vertices minus one means real links were rejected as cycles, or the graph is not connected. I count the connected parts first, since a graph with two parts correctly gives V minus 2 edges. If it is connected, I check that every vertex got its own group before the loop ran. A four vertex square with known weights shows the difference at once.
```
```resources
video | Union Find Kruskal's Algorithm | https://www.youtube.com/watch?v=JZBQLXgSGfs | WilliamFiset | Kruskal's minimum spanning tree built on union find
article | Minimum Spanning Tree - Kruskal | https://cp-algorithms.com/graph/mst_kruskal.html | cp-algorithms | Kruskal with a disjoint set union and proof of correctness
tool | VisuAlgo Minimum Spanning Tree | https://visualgo.net/en/mst | VisuAlgo | Step through Kruskal and Prim on a graph
```

# algorithms/graph/prim | learn
```quiz
Which edges does Prim's code queue when it visits a vertex? | Every edge of the whole graph ; Its edges to unvisited neighbours ; The unvisited vertices themselves ; The edges already in the tree | 1 | Only an edge leading outside the tree can extend it, so the code queues just those, and any that go stale later are discarded when pulled.
The queue can hold an edge whose two ends are both in the tree. What does the code do with it? | It adds it and breaks the tree ; It puts it back with a new key ; It throws it away and moves on ; It stops the run | 2 | Removing those edges on insert costs extra work, so the loop discards a stale edge when it finds both ends visited.
The graph has two parts that are not connected, and the start vertex lies in one of them. What does Prim return? | The tree of the part it can reach ; A tree covering both parts ; Nothing, it throws an error ; The heavier of the two trees | 0 | Prim grows from one start vertex, so it never enters a part it cannot reach. Kruskal gives the forest instead.
```
```interview
How does Prim's algorithm grow a minimum spanning tree? | I start from any vertex and mark it as part of the tree. The queue holds only edges that cross from the tree to the outside, ranked by weight. I take the cheapest one, add its outside end, and queue that vertex's edges to unvisited neighbours. Each vertex enters once and each edge is queued at most twice, so with a heap the cost is O of E log E.
Why would I pick Prim over Kruskal? | Prim with a plain scan over the keys costs O of V squared and suits a dense matrix, where the edge count is near V squared. Kruskal needs the edges sorted, which is cheap when the input is already a list. Both build a tree of the same total weight, so the choice is about the shape of the input. A required start, such as a data centre, is another reason to use Prim.
Prim's tree comes out one edge short on a connected graph. What do you check? | One edge short on a connected graph points at the start or the skip branch. I check that the first vertex's edges were queued, since an empty queue ends the run with no edges. Then I check that a stale edge, with both ends already in the tree, is skipped without ending the loop. Printing the queue and the visited set every step shows where growth stops.
```
```resources
video | Prim's Minimum Spanning Tree Algorithm | https://www.youtube.com/watch?v=jsmMtJpPnhU | WilliamFiset | Lazy Prim with a priority queue
article | Minimum Spanning Tree - Prim's Algorithm | https://cp-algorithms.com/graph/mst_prim.html | cp-algorithms | Prim in O(n^2) and O(m log n) with code
tool | VisuAlgo Minimum Spanning Tree | https://visualgo.net/en/mst | VisuAlgo | Step through Prim and Kruskal on a graph
```

# algorithms/graph/floyd-warshall | learn
```quiz
The outer loop of Floyd-Warshall runs over a vertex k. What does that loop allow? | Paths that use k as a middle vertex ; Paths that start at k ; Paths that end at k ; Paths with at most k edges | 0 | After the pass for k, every pair entry is correct using only vertices up to k as intermediates.
What is the time cost on a graph with n vertices? | O(n squared) ; O(n cubed) ; O(E log n) ; O(n times E) | 1 | Every triple of vertices is considered once, so the work grows with n cubed.
An entry holds 3. The two legs through k cost -1 and 2. What does the update store? | It stays 3 ; It becomes -1 ; It becomes 1 ; It becomes 5 | 2 | The route through k costs -1 plus 2, which is 1, and that beats 3, so the entry drops.
```
```interview
How does Floyd-Warshall compute all pairs at once? | I start from a matrix with 0 on the diagonal, each direct edge at its weight, and infinity where no edge exists. For each k I let paths use k as a middle vertex, and for every pair I test whether the route through k is cheaper. After n passes every pair holds its shortest distance. The cost is n cubed time and n squared space, and negative edges are fine as long as no negative cycle exists.
Why run this instead of Dijkstra from every vertex? | Dijkstra from every vertex costs about E log V per run with a heap, which beats n cubed on a sparse graph. Floyd-Warshall ignores density, so it fits a dense graph or a small vertex count. Its loops are plain array reads, which stay fast for a few hundred vertices. I also pick it when the whole table is wanted at once, like a routing table.
My all-pairs matrix has a negative entry on the diagonal. What does that mean and what do I do? | It means that vertex reaches itself at a negative cost, so the input has a reachable negative cycle. Distances for the vertices involved have no final value, and the numbers there are meaningless. I stop reporting them and name the cycle in the input. The fix belongs in the data, not in the algorithm.
```
```resources
video | Floyd Warshall All Pairs Shortest Path Algorithm | https://www.youtube.com/watch?v=4NQ3HnhyNfQ | WilliamFiset | The DP recurrence and a worked example
article | Floyd-Warshall Algorithm | https://cp-algorithms.com/graph/all-pair-shortest-path-floyd-warshall.html | cp-algorithms | Algorithm, path recovery and negative cycles
tool | Floyd-Warshall visualization | https://www.cs.usfca.edu/~galles/visualization/Floyd.html | David Galles, USF | Animated distance matrix updates
```

# algorithms/graph/strongly-connected-components | learn
```quiz
Which pair of vertices is strongly connected? | A pair joined by one long path ; A pair joined in one direction only ; A pair with a direct edge between them ; A pair that can reach each other both ways | 3 | The test is reachability in both directions, and one direction or one edge is not enough.
What is the first depth first pass for? | To colour the vertices ; To record the finishing order ; To find the shortest loops ; To build the reversed edges | 1 | The last vertex to finish lies in a part that no other part points into, so it is a safe start for the second pass.
Why does the second pass run on the graph with every edge reversed? | To sort the vertices again ; To make loops unreachable ; To stop searches leaking out ; To halve the amount of work | 2 | Reversing keeps each loop intact but flips the links between loops, so a search started in the right order cannot escape.
```
```interview
How does Kosaraju split a digraph into strongly connected components? | I run a depth first search on the graph and record the order in which vertices finish. Then I reverse every edge and search again, starting from the latest finisher and working back. Each search in that second pass collects one component, because the order stops it leaking into another. The two passes cost O of V plus E time, and the extra space is the visited sets and the reversed graph.
Why Kosaraju rather than Tarjan's single pass? | Tarjan does it in one search with a stack and low values, so it needs no reversed graph and is faster in principle. Kosaraju is two plain searches and one flip of every edge, which is easier to write and to explain. Both are linear, and the constant on Kosaraju is close on real inputs. I choose Kosaraju for readable code and Tarjan when memory is tight.
My component finder returns the whole graph as one component. What do you check? | One big component usually means the second pass started at the wrong end of the finish order. Starting from the earliest finisher lets a search walk into parts that point at it, so everything merges. I check that the stack is popped from the top, which holds the latest finisher, and that the reversal ran before the second pass. A six vertex test with two loops joined by one edge separates both faults.
```
```resources
video | Tarjan's Strongly Connected Component (SCC) Algorithm (UPDATED) | https://www.youtube.com/watch?v=wUgWX0nc4NY | WilliamFiset | Low-link values and the stack in Tarjan's algorithm
article | Strongly Connected Components and Condensation Graph | https://cp-algorithms.com/graph/strongly-connected-components.html | cp-algorithms | Kosaraju's algorithm and the condensation graph
tool | VisuAlgo Graph Traversal | https://visualgo.net/en/dfsbfs | VisuAlgo | Has a strongly connected components mode
```

# algorithms/graph/articulation-points | learn
```quiz
When is a non-root vertex u a cut vertex? | When it has more than one child ; When some child c has a low value at least the discovery time of u ; When its low value is below its discovery time ; When it holds a back edge to its parent | 1 | If the child cannot climb above u with a back edge, removing u separates that child's branch.
What extra condition applies to the root of the search? | It needs two or more children ; It needs one back edge ; It needs low equal to discovery ; It can never be a cut vertex | 0 | Removing the root splits the graph only when two branches exist, since the root has no parent above it.
Two triangles A B C and D E F are joined by one edge from C to D. Which vertices are cut points? | A and F ; B and E ; C and D ; All six of them | 2 | The single edge between the triangles is the only link, so removing either of its ends separates the two halves.
```
```interview
How do discovery time and low value find cut vertices? | The search numbers each vertex when it is first seen, which gives its discovery time. The low value of a vertex is the earliest discovery time reachable from its subtree, using one back edge up. A child whose low value is not below its parent's discovery time cannot climb past the parent, so the parent is a cut vertex. The root is special and counts only with two or more children. One search finds them all.
Why check low values instead of removing each vertex in turn? | Removing each vertex and searching again costs O of V times V plus E, which is far too slow for a large network. The low value check gives the same answer in one pass, at O of V plus E time and O of V space. The price is traps in the code, mainly the root rule and the back edge rule. I take the speed and test those two cases.
The search flags the top vertex of a single triangle as a cut vertex. What do you check? | It should not be flagged, because removing that vertex leaves the other two joined by the third edge. That points at the root rule, which must count new branches rather than every neighbour the root touches. Then I check that the upward comparison uses the parent's discovery time, since a wrong value there flags too many vertices. One triangle, and then two triangles joined at a vertex, separates the two faults.
```
```resources
video | G-56. Articulation Point in Graph | https://www.youtube.com/watch?v=j1QDfU21iZk | take U forward | Finds cut vertices with DFS entry time and low time
article | Finding articulation points in a graph in O(N+M) | https://cp-algorithms.com/graph/cutpoints.html | cp-algorithms | DFS low-link method with code
tool | VisuAlgo Graph Traversal | https://visualgo.net/en/dfsbfs | VisuAlgo | Has bridge and articulation point modes
```

# algorithms/graph/bridges | learn
```quiz
What is a bridge? | An edge whose removal disconnects its part ; An edge that sits on a cycle ; The edge with the largest weight ; A vertex with only one neighbour | 0 | Removing it raises the number of connected parts, which is the same as saying no cycle carries it.
A search edge runs from u down to v. Which test flags it as a bridge? | low of v at most discovery of u ; low of v greater than discovery of u ; discovery of v at most discovery of u ; low of u greater than discovery of v | 1 | Nothing below v can climb back to u or above it, so this edge is the only route between the two sides.
A square A B C D has a tail D to E to F. Which edges are bridges? | A-B and B-C ; C-D and E-F ; D-E and E-F ; None of them | 2 | The four square edges lie on a cycle, while the two tail edges have no way back up.
```
```interview
How does the low value find bridges? | The search numbers each vertex when first seen, and the low value is the earliest number reachable from that vertex's subtree. A back edge to an ancestor lowers the low value and shows a cycle through that route. For a search edge from u to v I compare the discovery time of u with the low value of v. If low of v is strictly greater, nothing below v can reach u, so the edge is a bridge. One pass gives all of them.
Why is the bridge test strict while the cut vertex test is not? | For a bridge, even a back edge that lands exactly on u saves the edge, so the test must be strictly greater. For a cut vertex that same back edge does not save u, because deleting the vertex still separates what is below, so the test allows equality. That single comparison is the whole difference. It is the easiest part to copy wrong from one routine to the other.
Bridges flags every edge of a square with a tail as a bridge. What do you check? | The square has cycles, so at least four of its edges cannot be bridges, which means the low values stayed too high. The usual cause is the back edge step, because a neighbour already visited must lower the low value of the current vertex. Then I check the comparison, since using equality flags an edge that has a back edge straight to its upper end. Printing the discovery time and low value for each vertex on a square shows both.
```
```resources
video | G-55. Bridges in Graph - Using Tarjan's Algorithm of time in and low time | https://www.youtube.com/watch?v=qrAub5z8FeA | take U forward | Finds bridges with DFS entry time and low time
article | Finding bridges in a graph in O(N+M) | https://cp-algorithms.com/graph/bridge-searching.html | cp-algorithms | DFS low-link method with code
```

# algorithms/graph/eulerian-path | learn
```quiz
What conditions let a graph have an Eulerian circuit? | Exactly two vertices have odd degree ; Every vertex has the same degree ; The graph is a tree ; All degrees are even and the edges are connected | 3 | A circuit starts and ends at the same vertex, so every arrival has a matching departure, and the whole edge set must be reachable.
A connected graph has exactly two odd-degree vertices. What follows? | No trail can exist ; A trail runs between the two odd vertices ; A circuit can start anywhere ; Two separate circuits exist | 1 | Each odd vertex must be the start or the end of the walk, since every other visit uses an even number of edges.
Why does Fleury's algorithm avoid cut edges while other edges remain? | Cut edges appear in every circuit ; Cut edges always have odd degree ; It splits the graph and strands the other edges ; Cut edges are always the heaviest | 2 | Crossing a cut edge early seals off the edges behind it, and no walk can return to finish them.
```
```interview
How do I decide whether an Eulerian path exists, and what does building it cost? | First I check that every edge lies in one connected piece, ignoring vertices with no edges. Then I count vertices with an odd degree. Zero odd vertices means a circuit exists, two means a trail from one odd vertex to the other, and any other count means neither. Building the trail with Fleury's algorithm is slow, because it searches for bridges again after every edge removed.
Why choose Hierholzer's method over Fleury's algorithm? | Fleury's algorithm recomputes the cut edges after every deletion, so it pays a full bridge search per edge. Hierholzer's method walks and pushes vertices on a stack, then splices cycles together when it gets stuck, which is linear in the number of edges. For any graph bigger than a toy example I would use that. Fleury is easier to explain, which is why lessons start with it.
The code throws an error saying the graph must contain two odd-ranked vertices. What do I check? | I count the degree of each vertex and see how many are odd. Three or four odd vertices means no trail exists, so the error is correct. I also check that the graph is connected, since the code never tests that, so a disconnected graph can leave edges unused or fail partway. If two odd vertices exist, I confirm they are the start and end I expect.
```
```resources
video | Eulerian Path/Circuit algorithm (Hierholzer's algorithm) | https://www.youtube.com/watch?v=8MpoO2zA2l4 | WilliamFiset | Walkthrough of finding an Eulerian path or circuit
video | Existence of Eulerian Paths and Circuits | https://www.youtube.com/watch?v=xR4sGgwtR2I | WilliamFiset | Degree conditions for when a path or circuit exists
article | Finding the Eulerian path in O(M) | https://cp-algorithms.com/graph/euler_path.html | cp-algorithms | Existence conditions and an implementation
```

# algorithms/graph/travelling-salesman | learn
```quiz
With the start city fixed, how many different loops does brute force have, counting a loop and its reverse once? | (n - 1)! ; (n - 1)! / 2 ; n! ; n * n | 1 | Fixing the start leaves (n - 1)! orders, and each loop is counted twice, once per direction of travel.
What does the Held-Karp method reduce the work to? | About n^2 * 2^n ; About n log n ; About n^2 ; About n^3 | 0 | The method builds the best tour for each subset of cities and each endpoint, which is far fewer states than every order.
Which edge does the brute-force code in the lesson leave out when costing a tour? | The most expensive edge in the tour ; The first edge leaving the start city ; The cheapest edge in the tour ; The closing edge back to the start | 3 | Without that edge the code costs an open path, so it can prefer a route whose real loop is much longer.
```
```interview
How does brute force solve TSP and what does it cost? | I fix a start city, enumerate every order of the rest, keep the orders that end next to the start city, and add up the edge weights for each loop. With n cities and a fixed start the orders number the factorial of n minus 1. Half of those are different loops, since each loop is counted twice, once per direction. Fifteen cities already give more than 43 billion, which is why brute force stops being usable quickly.
Why use a heuristic over exact dynamic programming for large inputs? | Held-Karp cuts the work to about n^2 * 2^n, which is fine up to roughly 20 to 25 cities. Beyond that even that bound is too large, so I accept a good tour instead of a guaranteed shortest one. Heuristics give an answer fast and are what real routing tools use. The cost is that I lose the proof of optimality.
My solver returns a route that is clearly not the shortest loop. What do I check? | I check the cost function first. A common bug is leaving out the closing edge back to the start, which makes the solver pick the shortest open path instead of the shortest loop. Then I check that every candidate visits every city, since a filter that only checks the last city touching the start can accept a route that skips cities. I test on four cities where I can list all three loops by hand.
```
```resources
video | Traveling Salesman Problem - Dynamic Programming - Graph Theory | https://www.youtube.com/watch?v=cY4HiiFHO1o | WilliamFiset | Bitmask dynamic programming solution to TSP
article | Held-Karp algorithm | https://en.wikipedia.org/wiki/Held%E2%80%93Karp_algorithm | Wikipedia | The O(n^2 2^n) dynamic programming algorithm for TSP
article | Travelling salesman problem | https://en.wikipedia.org/wiki/Travelling_salesman_problem | Wikipedia | Problem definition, complexity and exact and approximate methods
```

# algorithms/graph/hamiltonian-cycle | learn
```quiz
How does the backtracking search cut work? | It drops a partial path once no unused neighbor is left ; It sorts the vertices by degree first ; It removes duplicate edges before starting ; It caches complete paths it has seen | 0 | A path that cannot be extended needs no further exploration, so the whole subtree under it is skipped.
On a graph where nearly every pair of vertices is joined, how much work can the search do? | O(n^2) steps in the worst case ; O(n log n) steps in the worst case ; O(2^n) steps in the worst case ; Close to the factorial of n orders | 3 | With many choices at every position the dead ends are rare, so the search falls back toward trying the possible orders.
Why is the Hamiltonian cycle harder than the Eulerian path question? | It needs a weighted graph ; No quick test decides it, and the problem is NP-complete ; It can only be solved on directed graphs ; It requires checking every bridge | 1 | Eulerian paths are settled by counting odd degrees, while no known method decides Hamiltonian cycles quickly as the graph grows.
```
```interview
How does the backtracking search build a Hamiltonian cycle, and what does it cost? | I fix a start vertex and extend a path one vertex at a time. Before adding a vertex I check that it touches the last one and has not been used. When the path holds all vertices I check for an edge back to the start, and if there is one I save the path. Then I undo steps and keep searching. In the worst case the search tries close to the factorial of n orders.
Why fix vertex 0 as the start of the search? | Any cycle visits every vertex, so where I start cannot change whether a cycle exists or what it contains. Fixing the start removes the rotations of the same loop from the search, which cuts the work by a factor of n. The saved cycles still appear once for each direction, since a loop read backwards is a different array. I would deduplicate if I needed each loop once.
The code returns no cycle for a graph that clearly has a Hamiltonian path. Is that a bug? | No, the code on this page solves the cycle version, so it needs an edge from the last vertex back to the first. A simple line of three vertices has a Hamiltonian path and no cycle, and the code returns an empty list. To get the path version I drop the closing edge check and save every full length path. I also check that the graph is connected enough to reach every vertex.
```
```resources
video | Hamiltonian Cycle (Circuit) - Hamiltonian Path - Backtracking - Graphs | https://www.youtube.com/watch?v=jGRRBJlNtwI | Fit Coder | Finding a Hamiltonian cycle by backtracking
article | Hamiltonian path problem | https://en.wikipedia.org/wiki/Hamiltonian_path_problem | Wikipedia | Definition, NP-completeness and search methods
```
