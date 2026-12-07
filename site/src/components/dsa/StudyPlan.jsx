'use client'
import { useMemo, useState } from 'react'
import { DIFF, ProblemCheck, ProblemLink, solvedCount } from './ProblemList.jsx'
import { useProgress } from '../shared/progress.jsx'
import { ListRow, RowList } from '../shared/RowList.jsx'
import SectionHeading from '../shared/SectionHeading.jsx'
import { Pill } from '../shared/ui.jsx'
import Chip from '../shared/Chip.jsx'

export default function StudyPlan({ weeks, patterns }) {
  const progress = useProgress()
  const [blindOnly, setBlindOnly] = useState(false)
  const byId = useMemo(() => Object.fromEntries(patterns.map(p => [p.id, p.name])), [patterns])
  const shown = weeks
    .map((w, i) => ({ ...w, number: i + 1, problems: blindOnly ? w.problems.filter(p => p.blind) : w.problems }))
    .filter(w => w.problems.length)
  const planned = shown.flatMap(w => w.problems)
  return (
    <div className="space-y-6">
      <div>
        <SectionHeading level={1}>Study plan</SectionHeading>
        <p className="mt-2 max-w-3xl text-sm text-fd-muted-foreground">
          The NeetCode 150 grouped into 11 weeks of about 14 problems, with the 75 problems of the Blind 75 marked.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Chip on={!blindOnly} onClick={() => setBlindOnly(false)}>All 150</Chip>
        <Chip on={blindOnly} onClick={() => setBlindOnly(true)}>Blind 75 only</Chip>
        <span className="text-sm text-fd-muted-foreground">{solvedCount(planned, progress)} of {planned.length} solved</span>
      </div>
      {shown.map(w => (
        <section key={w.number} className="space-y-2">
          <SectionHeading aside={`${solvedCount(w.problems, progress)}/${w.problems.length} solved`}>Week {w.number}: {w.title}</SectionHeading>
          <RowList>
            {w.problems.map(p => {
              const done = progress[`lc:${p.slug}`] === 'done'
              return (
                <ListRow key={p.slug} className="flex items-start gap-3">
                  <ProblemCheck slug={p.slug} name={p.name} done={done} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <ProblemLink slug={p.slug} name={p.name} done={done} />
                      <span className="text-xs text-fd-muted-foreground">{DIFF[p.d]}</span>
                      {p.blind && <Pill>Blind 75</Pill>}
                      {p.patterns.map(id => byId[id] && (
                        <Pill key={id} tone="primary" href={`/dsa/patterns/${id}`} className="max-md:inline-flex max-md:min-h-11 max-md:items-center">{byId[id]}</Pill>
                      ))}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-fd-muted-foreground">{p.trick}</p>
                  </div>
                </ListRow>
              )
            })}
          </RowList>
        </section>
      ))}
    </div>
  )
}
