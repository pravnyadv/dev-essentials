// Held-Karp: dp[mask][last] is the cheapest route that starts at city 0, visits exactly the cities in
// mask and stops at last. mask is a bitmask, bit i set means city i is on the route so far.
export const tsp = dist => {
  const n = dist.length;
  if (n <= 1) return 0;
  const full = (1 << n) - 1;
  const dp = Array.from({ length: 1 << n }, () => new Array(n).fill(Infinity));
  dp[1][0] = 0; // mask 1 is city 0 alone, and the route has cost nothing yet

  for (let mask = 1; mask <= full; mask++) {
    if (!(mask & 1)) continue; // city 0 is never added later, so only masks holding it matter
    for (let last = 0; last < n; last++) {
      if (!(mask & (1 << last)) || dp[mask][last] === Infinity) continue;
      for (let next = 0; next < n; next++) {
        if (mask & (1 << next)) continue;
        const cost = dp[mask][last] + dist[last][next];
        const to = mask | (1 << next);
        if (cost < dp[to][next]) dp[to][next] = cost; // a shorter route to the same state wins
      }
    }
  }

  let best = Infinity;
  for (let last = 1; last < n; last++) best = Math.min(best, dp[full][last] + dist[last][0]);
  return best;
};
