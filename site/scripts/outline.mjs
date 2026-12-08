// Writes site/OUTLINE.md: one grep-friendly line per lesson, so an audit or a session reads one file instead of every
// lesson. Chapters, topics, levels, minutes, `after` links and demos come from src/generated/*.json (npm run content);
// only the `##` headings and word counts are read from markdown. `npm run verify` runs it, so the file cannot go stale.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import * as ai from './ai-curation.mjs'
import * as dsa from './curation.mjs'
import * as sd from './sd-curation.mjs'
import { writeIfChanged } from './lib-files.mjs'
import { topicsIn } from './lib-lessons.mjs'

const here = new URL('.', import.meta.url).pathname
const read = (...p) => readFileSync(join(here, ...p), 'utf8')
const generated = track => {
  const file = join(here, `../src/generated/${track}.json`)
  if (!existsSync(file)) { console.error(`${track}: missing ${file}. Run npm run content first.`); process.exit(1) }
  return JSON.parse(readFileSync(file, 'utf8'))
}

// Prose words: front matter, fenced blocks, diagrams, JSX/HTML, link targets and markdown marks are not prose.
// Authored lessons count from their source file, since a generated page wraps glossary terms and would count definitions.
const words = md => md
  .replace(/^---\n[\s\S]*?\n---\n/, '')
  .split('\n').filter(l => !l.startsWith('<DiagramFigure')).join('\n')
  .replace(/```[\s\S]*?```/g, ' ')
  .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
  .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
  .replace(/<[^>]+>/g, ' ')
  .replace(/[#>*_`|]/g, ' ')
  .replace(/https?:\/\/\S+/g, ' ')
  .split(/\s+/).filter(Boolean).length

// The `##` section titles in order, skipping any inside a fence.
const sectionsIn = md => {
  let fenced = false
  const out = []
  for (const line of md.split('\n')) {
    if (line.startsWith('```')) { fenced = !fenced; continue }
    if (!fenced && line.startsWith('## ')) out.push(line.slice(3).trim())
  }
  return out
}

const slugOf = id => id.split('/').slice(1).join('-')

// A generated lesson page: .mdx for most tracks, .md for an imported one.
const pageOf = (track, chapter, slug) => {
  const dir = join(here, `../content/${track}/${chapter}`)
  const file = ['.mdx', '.md'].map(ext => join(dir, `${slug}${ext}`)).find(existsSync)
  return file ? readFileSync(file, 'utf8') : ''
}

// Every `# slug | Title | level | minutes` heading in a track's chapter files, keyed "chapter/slug".
function authoredLessons(track) {
  const dir = join(here, `../authored/${track}`)
  const by = new Map()
  for (const file of readdirSync(dir).filter(f => f.endsWith('.md')).sort()) {
    const chapter = file.slice(0, -3)
    for (const { fields: [slug], body } of topicsIn(readFileSync(join(dir, file), 'utf8'))) by.set(`${chapter}/${slug}`, body)
  }
  return by
}

// The demo names a track's Explainers.jsx registers, from its `const DEMOS = { ... }` keys.
const demoNames = track => {
  const block = read(`../src/components/${track}/Explainers.jsx`).match(/const DEMOS = \{([\s\S]*?)\n?\}/)?.[1] ?? ''
  return new Set([...block.matchAll(/([A-Za-z0-9_]+):/g)].map(m => m[1]))
}

const list = ids => (ids.length ? ids.join(', ') : 'none')

function outline(track, json, authored = null) {
  const lines = []
  let total = 0
  for (const chapter of json.chapters) {
    lines.push(`### ${chapter.title} (${chapter.topics.length} lessons)`)
    for (const t of chapter.topics) {
      // DSA topic ids name a folder path; the page file uses the flattened slug and has no minutes or `after`.
      const authoredBody = authored?.get(`${chapter.id}/${t.slug}`)
      const page = authoredBody ?? pageOf(track, chapter.id, track === 'dsa' ? slugOf(t.id) : t.slug)
      const count = words(page)
      total += count
      const fields = [
        track === 'dsa' ? t.id : t.slug, t.title, `L${t.level}`,
        ...(t.minutes ? [`${t.minutes}m`] : []),
        `${count}w`,
        `quiz:${t.quiz?.length ? 'y' : 'n'}`,
        `interview:${t.interview?.length ?? 0}`,
        `demo:${t.explainer ?? t.demo ?? '-'}`,
        ...(chapter.after ? [`after:${chapter.after.join(',') || '-'}`] : []),
        `resources:${t.resources?.length ?? 0}`,
      ]
      lines.push(`${fields.join(' | ')}\n  h2: ${sectionsIn(page).join('; ') || '-'}`)
    }
    lines.push('')
  }
  const lessons = json.chapters.reduce((n, c) => n + c.topics.length, 0)
  return { track, lines, lessons, chapters: json.chapters.length, words: total }
}

const REPORTS = ['dsa', 'ai', 'sd'].map(name => outline(name, generated(name), name === 'dsa' ? null : authoredLessons(name)))

// Checks read the authored side directly, so drift is reported rather than silently built around. DSA's lesson set is
// curated from upstream, so its "authored headings" are the `# <topic id> | ...` blocks in authored/dsa.
const checks = new Map([['lessons in curation with no authored heading', []], ['authored headings not in curation', []],
  ['after ids that do not exist', []], ['chapters no other chapter lists in after (orphans)', []],
  ['EXPLAINERS keys with no matching demo name', []]])

const dsaIds = new Set(generated('dsa').chapters.flatMap(c => c.topics.map(t => t.id)))
const dsaAuthored = new Set()
for (const file of readdirSync(join(here, '../authored/dsa')).filter(f => f.endsWith('.md')).sort())
  for (const [, id] of read(`../authored/dsa/${file}`).matchAll(/^# ([a-z0-9/-]+) \| /gm)) dsaAuthored.add(id)
for (const id of dsaIds) if (!dsaAuthored.has(id)) checks.get('lessons in curation with no authored heading').push(id)
for (const id of dsaAuthored) if (!dsaIds.has(id)) checks.get('authored headings not in curation').push(id)

for (const name of ['ai', 'sd']) {
  const json = generated(name)
  const authored = authoredLessons(name)
  const curated = new Set(json.chapters.flatMap(c => c.topics.map(t => `${c.id}/${t.slug}`)))
  for (const chapter of json.chapters) {
    // An imported chapter has no authored file by design.
    if (chapter.imported) continue
    for (const t of chapter.topics) if (!authored.has(`${chapter.id}/${t.slug}`)) checks.get('lessons in curation with no authored heading').push(`${name}/${chapter.id}/${t.slug}`)
  }
  for (const key of authored.keys()) if (!curated.has(key)) checks.get('authored headings not in curation').push(`${name}/${key}`)

  const ids = new Set(json.chapters.map(c => c.id))
  const referenced = new Set(json.chapters.flatMap(c => c.after ?? []))
  for (const c of json.chapters) for (const a of c.after ?? []) if (!ids.has(a)) checks.get('after ids that do not exist').push(`${name}/${c.id} -> ${a}`)
  for (const c of json.chapters) if (c.after?.length && !referenced.has(c.id)) checks.get('chapters no other chapter lists in after (orphans)').push(`${name}/${c.id}`)
}

for (const [name, explainers] of [['dsa', dsa.DEMOS], ['ai', ai.EXPLAINERS], ['sd', sd.EXPLAINERS]]) {
  const known = demoNames(name)
  for (const [slug, demo] of Object.entries(explainers)) if (!known.has(demo)) checks.get('EXPLAINERS keys with no matching demo name').push(`${name}/${slug} -> ${demo}`)
}

const body = [
  '# Outline (generated by npm run outline, do not edit)',
  '',
  REPORTS.map(r => `${r.track}: ${r.lessons} lessons, ${r.chapters} chapters, ${r.words} words`).join('\n'),
  '',
  ...REPORTS.flatMap(r => [`## ${r.track}`, '', ...r.lines]),
  '## Checks',
  '',
  ...[...checks].map(([name, ids]) => `${name}: ${list(ids.sort())}`),
  '',
].join('\n')

writeIfChanged(join(here, '../OUTLINE.md'), body)
console.log(REPORTS.map(r => `${r.track}: ${r.lessons} lessons, ${r.words} words`).join('; '))
