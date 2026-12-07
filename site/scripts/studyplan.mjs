// The Blind 75 and NeetCode 150 study plan: authored/dsa/plan.tsv (one `category, slug, title, difficulty, blind75, trick` row per
// problem, in NeetCode's order) grouped into weeks. Every row links to a problem of a pattern, so the progress checkbox is shared.
import { readFileSync } from 'node:fs'

// Categories of plan.tsv per week, about 14 problems a week.
export const WEEKS = [
  ['Arrays & Hashing', 'Two Pointers'], ['Stack', 'Binary Search'], ['Sliding Window', 'Linked List'], ['Trees'], ['Heap / Priority Queue', 'Backtracking'],
  ['Tries', 'Graphs'], ['Advanced Graphs', 'Intervals'], ['1-D DP'], ['2-D DP'], ['Greedy', 'Bit Manipulation'], ['Math & Geometry'],
]

// Plan problems that no pattern list had, added to the pattern that teaches them: [difficulty, slug, name].
export const EXTRA = {
  'hash-map': [['M', 'encode-and-decode-strings', 'Encode and Decode Strings'], ['M', 'valid-sudoku', 'Valid Sudoku'], ['M', 'copy-list-with-random-pointer', 'Copy List with Random Pointer'], ['M', 'detect-squares', 'Detect Squares']],
  'monotonic-stack': [['E', 'valid-parentheses', 'Valid Parentheses'], ['M', 'min-stack', 'Min Stack'], ['M', 'evaluate-reverse-polish-notation', 'Evaluate Reverse Polish Notation']],
  'in-place-reversal': [['E', 'merge-two-sorted-lists', 'Merge Two Sorted Lists'], ['M', 'add-two-numbers', 'Add Two Numbers']],
  'tree-traversal': [['M', 'lowest-common-ancestor-of-a-binary-search-tree', 'Lowest Common Ancestor of a Binary Search Tree']],
  'top-k': [['M', 'design-twitter', 'Design Twitter']],
  dp: [['M', 'interleaving-string', 'Interleaving String']],
  greedy: [['M', 'merge-triplets-to-form-target-triplet', 'Merge Triplets to Form Target Triplet'], ['M', 'valid-parenthesis-string', 'Valid Parenthesis String']],
  intervals: [['H', 'minimum-interval-to-include-each-query', 'Minimum Interval to Include Each Query']],
  'number-theory': [['M', 'reverse-integer', 'Reverse Integer']],
}

// Weeks of { title, problems: [{ slug, name, d, blind, trick, patterns }] }. Throws on a slug no pattern lists or a category no week holds.
export function loadPlan(patterns) {
  const rows = readFileSync(new URL('../authored/dsa/plan.tsv', import.meta.url), 'utf8').trim().split('\n').map(l => l.split('\t'))
  const known = new Map(patterns.flatMap(p => p.problems.map(q => [q.slug, { d: q.d, name: q.name, patterns: patterns.filter(r => r.problems.some(x => x.slug === q.slug)).map(r => r.id) }])))
  const unplaced = rows.filter(r => !WEEKS.flat().includes(r[0])).map(r => r[0])
  if (unplaced.length) throw new Error(`plan categories in no week: ${[...new Set(unplaced)].join(', ')}`)
  const bad = rows.filter(r => r.length !== 6 || !known.has(r[1]) || !'EMH'.includes(r[3]) || !'yn'.includes(r[4]) || !r[5]).map(r => r[1] ?? r.join())
  if (bad.length) throw new Error(`bad plan rows: ${bad.join(', ')}`)
  if (new Set(rows.map(r => r[1])).size !== rows.length) throw new Error('duplicate slug in plan.tsv')
  return WEEKS.map(cats => ({
    title: cats.join(' and '),
    problems: rows.filter(r => cats.includes(r[0])).map(([, slug, , d, blind, trick]) => ({ slug, name: known.get(slug).name, d, blind: blind === 'y', trick, patterns: known.get(slug).patterns })),
  }))
}
