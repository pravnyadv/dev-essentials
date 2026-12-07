// Smallest speed that clears every pile within h hours. The test is monotone: a faster speed never needs more hours.
export const minEatingSpeed = (piles, h) => {
  const hours = speed => piles.reduce((sum, p) => sum + Math.ceil(p / speed), 0);
  let lo = 1, hi = Math.max(...piles);
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (hours(mid) <= h) hi = mid; else lo = mid + 1;
  }
  return lo;
};

// Smallest ship capacity that moves every package within days, same template with a different test.
export const shipWithinDays = (weights, days) => {
  const canShip = cap => {
    let used = 1, load = 0; // ships sent so far, weight on the current one
    for (const w of weights) {
      if (load + w > cap) { used++; load = w; } else load += w;
    }
    return used <= days;
  };
  let lo = Math.max(...weights), hi = weights.reduce((a, b) => a + b, 0);
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (canShip(mid)) hi = mid; else lo = mid + 1;
  }
  return lo;
};
