'use client'
import { useId, useState } from 'react'
import Chip from './Chip.jsx'
import { Box } from './explainerKit.jsx'
import { buttonClass, Pill } from './ui.jsx'

/**
 * @typedef {{ id: string, label: string, sub?: string }} Layer  A column of the map.
 * @typedef {{ id: string, layer: string, row: number, title: string, sub?: string }} Node  A box, placed by layer and row.
 * @typedef {{ from: string, to: string, label?: string }} Edge  An arrow between two boxes.
 * @typedef {{ nodes: string[], edges?: (number | `${string}>${string}`)[], what: string, why: string, fails: string, tag?: 'doc' | 'obs' | 'inf' }} Step
 * @typedef {{ id: string, label: string, steps: Step[] }} Flow  One path through the map, stepped through in order.
 * @typedef {{ layers: Layer[], nodes: Node[], edges: Edge[], flows: Flow[] }} SystemMapData
 */

// Fixed grid, so a box never moves between steps. Widths are in SVG units, not pixels.
const NODE_W = 190
const NODE_H = 46
const GAP_X = 44
const GAP_Y = 16
const PAD = 14
const HEAD = 48
const DIM = 0.3

const TAG = { doc: 'Documented', obs: 'Observed', inf: 'Standard design, inferred' }

// Throws on a typo, so a bad id fails the static build instead of shipping a broken map.
// Data files call this at module load; the component calls it again in case a map comes from props.
export function validateMap({ layers, nodes, edges, flows }) {
  const fail = msg => { throw new Error(`SystemMap: ${msg}`) }
  if (!Array.isArray(layers) || !layers.length) fail('layers must be a non-empty array')
  const layerIds = new Set()
  for (const l of layers) {
    if (!l?.id) fail('every layer needs an id')
    if (layerIds.has(l.id)) fail(`duplicate layer "${l.id}"`)
    layerIds.add(l.id)
  }
  if (!Array.isArray(nodes) || !nodes.length) fail('nodes must be a non-empty array')
  const nodeIds = new Set()
  for (const n of nodes) {
    if (!n?.id) fail('every node needs an id')
    if (nodeIds.has(n.id)) fail(`duplicate node "${n.id}"`)
    nodeIds.add(n.id)
    if (!layerIds.has(n.layer)) fail(`node "${n.id}" uses unknown layer "${n.layer}"`)
    if (!Number.isInteger(n.row) || n.row < 0) fail(`node "${n.id}" needs a row of 0 or more`)
  }
  if (!Array.isArray(edges)) fail('edges must be an array')
  const pairs = new Set()
  edges.forEach((e, i) => {
    if (!nodeIds.has(e?.from)) fail(`edge ${i} starts at unknown node "${e?.from}"`)
    if (!nodeIds.has(e?.to)) fail(`edge ${i} ends at unknown node "${e?.to}"`)
    if (e.from === e.to) fail(`edge ${i} links "${e.from}" to itself`)
    const key = `${e.from}>${e.to}`
    if (pairs.has(key)) fail(`edge ${i} repeats ${key}`)
    pairs.add(key)
  })
  if (!Array.isArray(flows) || !flows.length) fail('flows must be a non-empty array')
  const flowIds = new Set()
  for (const f of flows) {
    if (!f?.id) fail('every flow needs an id')
    if (flowIds.has(f.id)) fail(`duplicate flow "${f.id}"`)
    flowIds.add(f.id)
    if (!f.steps?.length) fail(`flow "${f.id}" has no steps`)
    f.steps.forEach((s, si) => {
      const where = `flow "${f.id}" step ${si + 1}`
      if (!s.nodes?.length) fail(`${where} lists no nodes`)
      for (const id of s.nodes) if (!nodeIds.has(id)) fail(`${where} names unknown node "${id}"`)
      for (const ref of s.edges ?? []) {
        if (typeof ref === 'number' && !edges[ref]) fail(`${where} names edge ${ref}, which does not exist`)
        if (typeof ref === 'string' && !pairs.has(ref)) fail(`${where} names edge "${ref}", which does not exist`)
      }
      for (const key of ['what', 'why', 'fails']) if (!s[key]) fail(`${where} needs a "${key}" line`)
    })
  }
  return true
}

const xOf = i => PAD + i * (NODE_W + GAP_X)
const yOf = r => HEAD + r * (NODE_H + GAP_Y)

// Where a line leaves one box and meets the next: side to side for boxes in different columns, top to bottom within one.
function endsOf(a, b) {
  const acy = a.y + NODE_H / 2
  const bcy = b.y + NODE_H / 2
  if (Math.abs(a.x - b.x) >= NODE_W) {
    return a.x < b.x ? [[a.x + NODE_W, acy], [b.x, bcy]] : [[a.x, acy], [b.x + NODE_W, bcy]]
  }
  return acy < bcy ? [[a.x + NODE_W / 2, a.y + NODE_H], [b.x + NODE_W / 2, b.y]] : [[a.x + NODE_W / 2, a.y], [b.x + NODE_W / 2, b.y + NODE_H]]
}

// A pair of arrows in both directions is drawn as two curves so they do not sit on one line.
function pathOf(a, b, paired) {
  const [[x1, y1], [x2, y2]] = endsOf(a, b)
  if (!paired) return { d: `M${x1},${y1} L${x2},${y2}`, mx: (x1 + x2) / 2, my: (y1 + y2) / 2, flat: Math.abs(y1 - y2) < 1 }
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, off = 14
  const cx = (x1 + x2) / 2 - (dy / len) * off, cy = (y1 + y2) / 2 + (dx / len) * off
  return { d: `M${x1},${y1} Q${cx},${cy} ${x2},${y2}`, mx: (x1 + 2 * cx + x2) / 4, my: (y1 + 2 * cy + y2) / 4, flat: false }
}

export default function SystemMap({ layers, nodes, edges, flows, title = 'The whole system in one map' }) {
  validateMap({ layers, nodes, edges, flows })
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const layerAt = new Map(layers.map((l, i) => [l.id, i]))
  const pos = new Map(nodes.map(n => [n.id, { x: xOf(layerAt.get(n.layer)), y: yOf(n.row) }]))
  const keys = edges.map(e => `${e.from}>${e.to}`)
  const paired = new Set(keys.filter((k, i) => keys.includes(k.split('>').reverse().join('>')) && keys.indexOf(k.split('>').reverse().join('>')) < i))
  const allFlows = [...flows, {
    id: 'everything',
    label: 'Everything',
    steps: [{
      nodes: nodes.map(n => n.id),
      edges: edges.map((_, i) => i),
      what: 'All the columns at once: a page becomes a stored vector, a question becomes an answer, and wrong answers feed the loop that changes the pipeline.',
      why: 'Placing one stage inside the whole path shows what runs before it and what its mistakes cost further on.',
      fails: 'A stage can look right on its own and still be the cause, so start from the earliest stage the evidence points to.',
    }],
  }]
  const [flowId, setFlowId] = useState(flows[0].id)
  const [at, setAt] = useState(0)
  const flow = allFlows.find(f => f.id === flowId) ?? allFlows[0]
  const step = flow.steps[Math.min(at, flow.steps.length - 1)]
  const lit = new Set(step.nodes)
  const litEdges = new Set((step.edges ?? []).map(r => (typeof r === 'number' ? r : keys.indexOf(r))))
  const rows = Math.max(...nodes.map(n => n.row)) + 1
  const width = xOf(layers.length - 1) + NODE_W + PAD
  const height = yOf(rows - 1) + NODE_H + PAD

  const pick = id => { setFlowId(id); setAt(0) }
  const keydown = e => {
    if (e.key === 'ArrowRight' && at < flow.steps.length - 1) { e.preventDefault(); setAt(at + 1) }
    if (e.key === 'ArrowLeft' && at > 0) { e.preventDefault(); setAt(at - 1) }
  }

  return (
    <Box title={title}>
      <div
        role="group"
        aria-label="System map"
        tabIndex={0}
        onKeyDown={keydown}
        className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-fd-primary"
      >
        <div className="mb-4 flex flex-wrap gap-2">
          {allFlows.map(f => <Chip key={f.id} on={f.id === flow.id} onClick={() => pick(f.id)}>{f.label}</Chip>)}
        </div>

        <div className="overflow-x-auto">
          <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full min-w-[680px]" role="img" aria-label="Layered diagram of the system">
            <defs>
              {['idle', 'lit'].map(kind => (
                <marker key={kind} id={`${uid}-${kind}`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M0 0.5 L7.5 4 L0 7.5 z" fill={kind === 'lit' ? 'var(--color-fd-primary)' : 'var(--color-fd-border)'} />
                </marker>
              ))}
            </defs>

            {layers.map((l, i) => (
              <g key={l.id}>
                <text x={xOf(i)} y={20} fontSize={12} fontWeight={700} fill="var(--color-fd-foreground)">{l.label}</text>
                {l.sub && <text x={xOf(i)} y={35} fontSize={10} fill="var(--color-fd-muted-foreground)">{l.sub}</text>}
              </g>
            ))}

            <g>
              {edges.map((e, i) => {
                const on = litEdges.has(i)
                const p = pathOf(pos.get(e.from), pos.get(e.to), paired.has(`${e.from}>${e.to}`))
                return (
                  <g key={i} className="transition-opacity motion-reduce:transition-none" opacity={on ? 1 : DIM}>
                    <path
                      d={p.d}
                      fill="none"
                      stroke={on ? 'var(--color-fd-primary)' : 'var(--color-fd-border)'}
                      strokeWidth={on ? 2 : 1.5}
                      markerEnd={`url(#${uid}-${on ? 'lit' : 'idle'})`}
                      className="transition-colors motion-reduce:transition-none"
                    />
                    {e.label && (
                      <text
                        x={p.mx + (p.flat ? 0 : 6)}
                        y={p.my - (p.flat ? 5 : 0)}
                        fontSize={9}
                        textAnchor={p.flat ? 'middle' : 'start'}
                        fill="var(--color-fd-muted-foreground)"
                        stroke="var(--color-fd-card)"
                        strokeWidth={3}
                        paintOrder="stroke"
                      >
                        {e.label}
                      </text>
                    )}
                  </g>
                )
              })}
            </g>

            <g>
              {nodes.map(n => {
                const p = pos.get(n.id), on = lit.has(n.id)
                return (
                  <g key={n.id} className="transition-opacity motion-reduce:transition-none" opacity={on ? 1 : DIM}>
                    <rect x={p.x} y={p.y} width={NODE_W} height={NODE_H} rx={8} fill="var(--color-fd-card)" stroke={on ? 'var(--color-fd-primary)' : 'var(--color-fd-border)'} strokeWidth={on ? 2 : 1} className="transition-colors motion-reduce:transition-none" />
                    {on && <rect x={p.x} y={p.y} width={NODE_W} height={NODE_H} rx={8} fill="var(--color-fd-primary)" opacity={0.08} />}
                    <text x={p.x + 10} y={p.y + 19} fontSize={12} fontWeight={600} fill="var(--color-fd-foreground)">{n.title}</text>
                    {n.sub && <text x={p.x + 10} y={p.y + 34} fontSize={10} fill="var(--color-fd-muted-foreground)">{n.sub}</text>}
                  </g>
                )
              })}
            </g>
          </svg>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            <button type="button" className={buttonClass('outline', 'sm', 'rounded-full px-3 disabled:opacity-40')} onClick={() => setAt(Math.max(0, at - 1))} disabled={at === 0}>← Previous</button>
            <button type="button" className={buttonClass('outline', 'sm', 'rounded-full px-3 disabled:opacity-40')} onClick={() => setAt(Math.min(flow.steps.length - 1, at + 1))} disabled={at === flow.steps.length - 1}>Next →</button>
          </div>
          <p className="text-xs tabular-nums text-fd-muted-foreground">Step {Math.min(at, flow.steps.length - 1) + 1} of {flow.steps.length}</p>
        </div>

        <div className="mt-3 grid rounded-lg border p-4" aria-live="polite">
          {allFlows.flatMap(f => f.steps.map((s, si) => {
            const on = f.id === flow.id && si === Math.min(at, flow.steps.length - 1)
            return (
              <div key={`${f.id}:${si}`} className={`col-start-1 row-start-1 space-y-2 ${on ? '' : 'invisible'}`} aria-hidden={!on}>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-fd-muted-foreground">{f.label}</p>
                  {s.tag && <Pill>{TAG[s.tag]}</Pill>}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-fd-muted-foreground">What happens</p>
                  <p className="text-sm">{s.what}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-fd-muted-foreground">Why it matters</p>
                  <p className="text-sm">{s.why}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-danger">What goes wrong</p>
                  <p className="text-sm">{s.fails}</p>
                </div>
              </div>
            )
          }))}
        </div>
        <p className="mt-2 text-center text-xs text-fd-muted-foreground">Use ← and → to step through the flow.</p>
      </div>
    </Box>
  )
}
