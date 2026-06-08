import { useState } from 'react'

import { usePages, useRaw, useUploadRaw } from '../hooks'
import type { PageEntry } from '../types'

function groupByModule(pages: PageEntry[]): [string, PageEntry[]][] {
  const groups: Record<string, PageEntry[]> = {}
  for (const p of pages) {
    const key = p.module ?? '_shared'
    ;(groups[key] ??= []).push(p)
  }
  return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b))
}

interface Props {
  selected: string | null
  onSelect: (path: string) => void
  onNew: () => void
}

export default function Sidebar({ selected, onSelect, onNew }: Props) {
  const pages = usePages()
  const raw = useRaw()
  const upload = useUploadRaw()
  const [rawModule, setRawModule] = useState('')
  const [rawName, setRawName] = useState('')
  const [rawBody, setRawBody] = useState('')

  return (
    <aside className="sidebar">
      <div className="side-head">
        <strong>페이지</strong>
        <button onClick={onNew}>+ 새 페이지</button>
      </div>

      {pages.isLoading && <p className="muted">로딩…</p>}
      {pages.error && <p className="err">목록 오류: {String(pages.error)}</p>}
      {pages.data &&
        groupByModule(pages.data).map(([mod, items]) => (
          <div key={mod} className="tree-group">
            <div className="tree-mod">{mod}</div>
            {items.map((p) => (
              <button
                key={p.path}
                className={'tree-item' + (p.path === selected ? ' active' : '')}
                onClick={() => onSelect(p.path)}
                title={p.path}
              >
                <span className="badge">{p.type}</span> {p.title}
              </button>
            ))}
          </div>
        ))}

      <div className="side-head">
        <strong>raw (불변)</strong>
      </div>
      {raw.data?.map((r) => (
        <div key={r.path} className="raw-item" title={r.path}>
          {r.path} <span className="muted">({r.size}B)</span>
        </div>
      ))}

      <details className="raw-upload">
        <summary>raw 추가</summary>
        <input placeholder="module (예: systemd)" value={rawModule} onChange={(e) => setRawModule(e.target.value)} />
        <input placeholder="filename (예: note.md)" value={rawName} onChange={(e) => setRawName(e.target.value)} />
        <textarea placeholder="내용" value={rawBody} onChange={(e) => setRawBody(e.target.value)} />
        <button
          disabled={!rawModule || !rawName || upload.isPending}
          onClick={() =>
            upload.mutate(
              { module: rawModule, filename: rawName, content: rawBody },
              {
                onSuccess: () => {
                  setRawModule('')
                  setRawName('')
                  setRawBody('')
                },
              },
            )
          }
        >
          업로드
        </button>
        {upload.error && <p className="err">{String(upload.error)}</p>}
      </details>
    </aside>
  )
}
