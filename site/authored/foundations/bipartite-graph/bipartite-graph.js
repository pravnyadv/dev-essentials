// Two sides, 0 and 1. A graph is bipartite when every edge crosses from one side to the other.
export const isBipartite = graph => {
  const side = new Array(graph.length).fill(-1);
  for (let start = 0; start < graph.length; start++) {
    if (side[start] !== -1) continue; // a component the earlier starts never reached
    side[start] = 0;
    const queue = [start];
    for (let head = 0; head < queue.length; head++) {
      const node = queue[head];
      for (const next of graph[node]) {
        if (side[next] === -1) {
          side[next] = 1 - side[node];
          queue.push(next);
        } else if (side[next] === side[node]) {
          return false; // an edge inside one side, so this component has an odd cycle
        }
      }
    }
  }
  return true;
};

// LeetCode 886: people who dislike each other must land on opposite sides, node numbering starts at 1.
export const possibleBipartition = (n, dislikes) => {
  const graph = Array.from({ length: n + 1 }, () => []);
  for (const [a, b] of dislikes) {
    graph[a].push(b);
    graph[b].push(a);
  }
  return isBipartite(graph);
};
