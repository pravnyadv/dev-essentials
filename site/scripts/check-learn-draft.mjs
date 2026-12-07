// Checks a draft file of `# <topic id> | learn` blocks against a list file of `id => lesson` lines (used while writing batches).
// Usage: node scripts/check-learn-draft.mjs <draft.md> <list.topics>
import { readFileSync } from 'node:fs'
import { learningFences } from './lib-fences.mjs'

const [draft, list] = process.argv.slice(2)
const want = readFileSync(list, 'utf8').split('\n').filter(Boolean).map(l => l.split(' => ')[0])
const blocks = readFileSync(draft, 'utf8').split(/^(?=# [a-z0-9/-]+ \| learn)/m).filter(s => s.startsWith('# '))
const problems = []
const seen = []
for (const raw of blocks) {
  const [head, ...rest] = raw.split('\n')
  const id = head.slice(2).split(' | ')[0]
  seen.push(id)
  const fail = m => problems.push(`${id}: ${m}`)
  const { quiz, interview, resources, body } = learningFences(rest.join('\n'), { track: 'dsa', fail })
  if (quiz.length !== 3) fail(`${quiz.length} quiz lines`)
  if (interview.length !== 3) fail(`${interview.length} interview lines`)
  if (resources.length) fail('has resources')
  if (body.trim()) fail('stray text')
  if (new Set(quiz.map(q => q.answer)).size < 2) fail('all quiz answers at one index')
  for (const q of quiz) {
    const lens = q.options.map(o => o.length)
    if (lens.indexOf(Math.max(...lens)) === q.answer && Math.max(...lens) > 1.5 * [...lens].sort((a, b) => a - b)[lens.length - 2]) fail(`right answer is much longer than the rest: ${q.q}`)
  }
  for (const t of [...quiz.flatMap(q => [q.q, ...q.options, q.why]), ...interview.flatMap(i => [i.q, i.a])]) if (/[—–]/.test(t)) fail(`dash in: ${t.slice(0, 40)}`)
  for (const i of interview) { const n = i.a.split(/(?<=[.!?])\s+/).length; if (n < 3 || n > 5) fail(`answer has ${n} sentences: ${i.q}`) }
}
for (const id of want) if (!seen.includes(id)) problems.push(`missing ${id}`)
for (const id of seen) if (!want.includes(id)) problems.push(`not in list: ${id}`)
const positions = [0, 1, 2, 3].map(i => blocks.flatMap(b => [...b.matchAll(/^[^|\n]+ \| [^|\n]+ \| (\d) \| /gm)]).filter(m => +m[1] === i).length)
console.log(`${seen.length} blocks; answer positions 0-3: ${positions.join(' ')}`)
if (problems.length) { console.log(problems.join('\n')); process.exit(1) }
