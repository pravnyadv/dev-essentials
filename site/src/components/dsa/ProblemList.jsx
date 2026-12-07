'use client'
import { ListRow, RowList } from '../shared/RowList.jsx'
import { setStatus, useProgress } from '../shared/progress.jsx'

export const DIFF = { E: 'Easy', M: 'Medium', H: 'Hard' }
const key = slug => `lc:${slug}`

export const solvedCount = (problems, progress) => problems.filter(p => progress[key(p.slug)] === 'done').length

export const ProblemCheck = ({ slug, name, done }) => (
  <input type="checkbox" checked={done} onChange={() => setStatus(key(slug), done ? undefined : 'done')} className="size-5 shrink-0 accent-[var(--color-fd-primary)]" aria-label={`Solved ${name}`} />
)

export const ProblemLink = ({ slug, name, done, className = '' }) => (
  <a href={`https://leetcode.com/problems/${slug}/`} target="_blank" rel="noreferrer" className={`hover:underline ${done ? 'text-fd-muted-foreground line-through' : ''} ${className}`}>{name}</a>
)

export default function ProblemList({ problems }) {
  const progress = useProgress()
  return (
    <RowList>
      {problems.map(p => {
        const done = progress[key(p.slug)] === 'done'
        return (
          <ListRow key={p.slug} className="flex items-center gap-3">
            <ProblemCheck slug={p.slug} name={p.name} done={done} />
            <ProblemLink slug={p.slug} name={p.name} done={done} className="flex-1" />
            <span className="w-14 text-right text-xs text-fd-muted-foreground">{DIFF[p.d]}</span>
          </ListRow>
        )
      })}
    </RowList>
  )
}
