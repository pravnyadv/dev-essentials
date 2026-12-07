// Burst Balloons: dp[i][j] is the most coins from bursting everything strictly between i and j, where
// i and j are the unburst neighbours still standing at the ends of that stretch.
export const burstBalloons = nums => {
  const a = [1, ...nums, 1]; // a virtual 1 at each end, so the two real ends have neighbours too
  const n = a.length;
  const dp = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let len = 2; len < n; len++) {
    for (let i = 0; i + len < n; i++) {
      const j = i + len;
      for (let k = i + 1; k < j; k++) {
        const coins = dp[i][k] + dp[k][j] + a[i] * a[k] * a[j]; // k is the last one burst in (i, j)
        if (coins > dp[i][j]) dp[i][j] = coins;
      }
    }
  }
  return dp[0][n - 1];
};

// The same shape with a minimum: the last triangle cut off the polygon closes the two halves.
export const minScoreTriangulation = values => {
  const n = values.length;
  const dp = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let len = 2; len < n; len++) {
    for (let i = 0; i + len < n; i++) {
      const j = i + len;
      dp[i][j] = Infinity;
      for (let k = i + 1; k < j; k++) {
        const score = dp[i][k] + dp[k][j] + values[i] * values[k] * values[j];
        if (score < dp[i][j]) dp[i][j] = score;
      }
    }
  }
  return dp[0][n - 1];
};
