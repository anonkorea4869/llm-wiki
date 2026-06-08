import { Fragment } from 'react'

import { usePage, usePages } from '../hooks'
import Markdown from './Markdown'

interface Props {
  path: string
  onNavigate: (path: string) => void
  onEdit: () => void
}

// status 값별 점 색 (디자인 시안 Chip dot)
const STATUS_COLOR: Record<string, string> = {
  stable: 'var(--ok)', draft: 'var(--warn)', deprecated: 'var(--rose)', review: 'var(--info)',
}

// owners: ["kim-jisoo"] 또는 "kim-jisoo" → "@kim-jisoo"
function ownerLabel(owners: unknown): string | null {
  const v = Array.isArray(owners) ? owners[0] : owners
  return typeof v === 'string' && v ? '@' + v : null
}

// "2026-06-08" → "06-08"
function shortDate(updated: unknown): string | null {
  if (typeof updated !== 'string') return null
  const m = updated.match(/\d{4}-(\d{2}-\d{2})/)
  return m ? m[1] : updated
}

export default function PageView({ path, onNavigate, onEdit }: Props) {
  const page = usePage(path)
  const pages = usePages()

  const fm = page.data?.frontmatter ?? {}
  const status = typeof fm.status === 'string' ? fm.status : null
  const owner = ownerLabel(fm.owners)
  const updated = shortDate(fm.updated)
  const segs = path.split('/')

  return (
    <section className="center">
      <div className="center-head">
        <span className="crumb">
          {segs.map((s, i) => (
            <Fragment key={i}>
              {i > 0 && <span className="sep">/</span>}
              {i === segs.length - 1 ? <b>{s}</b> : <span>{s}</span>}
            </Fragment>
          ))}
        </span>
        <span className="grow" />
        <span className="chips">
          {status && (
            <span className="chip">
              <span className="d" style={{ background: STATUS_COLOR[status] || 'var(--ink-4)' }} />
              {status}
            </span>
          )}
          {owner && <span className="chip k">{owner}</span>}
          {updated && <span className="chip k">updated {updated}</span>}
        </span>
        <button className="btn primary" onClick={onEdit}>
          편집
        </button>
      </div>
      {page.isLoading && <p className="side-msg muted" style={{ padding: '14px 18px' }}>로딩…</p>}
      {page.error && <p className="err" style={{ padding: '14px 18px' }}>{String(page.error)}</p>}
      {page.data && (
        <div className="markdown">
          <Markdown body={page.data.body} pages={pages.data ?? []} onNavigate={onNavigate} />
        </div>
      )}
    </section>
  )
}
