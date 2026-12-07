// Deque of indexes whose values decrease from front to back. `head` moves instead of shifting,
// so a front removal costs nothing; at most n indexes are ever stored.
export const maxSlidingWindow = (nums, k) => {
  const out = [];
  const dq = [];
  let head = 0;
  for (let i = 0; i < nums.length; i++) {
    while (dq.length > head && nums[dq[dq.length - 1]] <= nums[i]) dq.pop();
    dq.push(i);
    if (dq[head] <= i - k) head++; // the front has just left the window
    if (i >= k - 1) out.push(nums[dq[head]]);
  }
  return out;
};

export const minSlidingWindow = (nums, k) => maxSlidingWindow(nums.map(n => -n), k).map(n => -n);
