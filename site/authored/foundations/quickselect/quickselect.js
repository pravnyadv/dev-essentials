// Lomuto partition: the last item of the range is the pivot. Returns the index the pivot ends on.
const partition = (a, lo, hi) => {
  const pivot = a[hi];
  let i = lo; // everything at lo..i-1 is smaller than the pivot
  for (let j = lo; j < hi; j++) {
    if (a[j] < pivot) { [a[i], a[j]] = [a[j], a[i]]; i++; }
  }
  [a[i], a[hi]] = [a[hi], a[i]];
  return i;
};

// k is 1-based. The caller's array is copied, never touched.
export const kthSmallest = (arr, k) => {
  const a = [...arr];
  let lo = 0, hi = a.length - 1, target = k - 1;
  while (lo <= hi) {
    const p = partition(a, lo, hi);
    if (p === target) return a[p];
    if (p < target) lo = p + 1; else hi = p - 1;
  }
};

export const kthLargest = (arr, k) => kthSmallest(arr, arr.length - k + 1);

// Random pivot keeps the expected cost O(n) even on sorted input, where a last-item pivot is worst.
export const kthLargestRandom = (arr, k, random = Math.random) => {
  const a = [...arr];
  let lo = 0, hi = a.length - 1, target = a.length - k;
  while (lo <= hi) {
    const pick = lo + Math.floor(random() * (hi - lo + 1));
    [a[pick], a[hi]] = [a[hi], a[pick]];
    const p = partition(a, lo, hi);
    if (p === target) return a[p];
    if (p < target) lo = p + 1; else hi = p - 1;
  }
};
