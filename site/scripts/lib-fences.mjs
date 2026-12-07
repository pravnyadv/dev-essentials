// The ```resources, ```quiz and ```interview fences a lesson carries, parsed and checked. Shared by the authored tracks
// (lib-authored.mjs) and the DSA topics (build-dsa.mjs), so a bad fence fails the same way everywhere.
import { RESOURCE_KINDS } from '../src/lib/vocab.mjs'

// The lines of the first ```kind fence in body, and body without it.
export function takeFence(body, kind) {
  const re = new RegExp('```' + kind + '\\n([\\s\\S]*?)```\\n?')
  const m = body.match(re)
  return [m ? m[1].trim().split('\n').filter(Boolean) : [], body.replace(re, '')]
}

const repoOf = url => url.match(/^https:\/\/github\.com\/([^/]+\/[^/#?]+)\/?$/)?.[1]

// Resources (`kind | title | url | by | why`), quiz (`question | a ; b ; c | answerIndex | why`) and interview
// (`question | spoken answer`) lines of a lesson body. `track` is the site section internal links may point into,
// `stars` the GitHub star snapshot, `fail` receives each problem as text. Returns the three lists and the body without the fences.
export function learningFences(body, { track, stars = {}, fail }) {
  let lines
  const next = kind => { [lines, body] = takeFence(body, kind); return lines }
  const resources = next('resources').map(l => {
    const [kind, title, url, by, why] = l.split(' | ')
    if (!Object.hasOwn(RESOURCE_KINDS, kind ?? '') || !new RegExp(`^(https?://|/${track}/)`).test(url ?? '') || !why) fail(`bad resource line: ${l}`)
    const repo = repoOf(url ?? '')
    return { kind, title, url, by, why, ...(repo && stars[repo] ? { stars: stars[repo] } : {}) }
  })
  const quiz = next('quiz').map(l => {
    const [q, opts, answer, why] = l.split(' | ')
    const options = (opts ?? '').split(' ; ').map(s => s.trim())
    if (!why || !(+answer in options) || options.length < 2) fail(`bad quiz line: ${l}`)
    return { q, options, answer: +answer, why }
  })
  const interview = next('interview').map(l => {
    const [q, a] = l.split(' | ')
    if (!q?.trim() || !a?.trim() || l.split(' | ').length !== 2) fail(`bad interview line: ${l}`)
    return { q: q.trim(), a: a.trim() }
  })
  return { resources, quiz, interview, body }
}
