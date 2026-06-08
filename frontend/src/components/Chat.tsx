import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

import * as api from '../api'
import type { Citations } from '../types'

interface Props {
  onNavigate: (path: string) => void
  wide?: boolean
}

export default function Chat({ onNavigate, wide }: Props) {
  const [q, setQ] = useState('')
  const [answer, setAnswer] = useState('')
  const [cites, setCites] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function ask() {
    if (!q.trim() || busy) return
    setBusy(true)
    setAnswer('')
    setCites([])
    setErr('')
    try {
      await api.streamQuery(q, {
        onDelta: (t) => setAnswer((a) => a + t),
        onCitations: (c: Citations) => setCites(c.citations),
        onError: (m) => setErr(m),
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <aside className={'chat' + (wide ? ' chat-wide' : '')}>
      <div className="side-head">
        <strong>질의 (인용 답변)</strong>
      </div>
      <div className="chat-answer markdown">
        {err && <p className="err">{err}</p>}
        {answer ? (
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{answer}</ReactMarkdown>
        ) : (
          !err && <p className="muted">위키에 대해 질문하세요. 인용 포함 답변이 스트리밍됩니다.</p>
        )}
      </div>
      {cites.length > 0 && (
        <div className="cites">
          <span className="muted">출처</span>
          {cites.map((c, i) => (
            <button
              key={i}
              className="cite-chip"
              title={c}
              onClick={() => onNavigate(c.replace(/\s+§.*$/, '').trim())}
            >
              {c}
            </button>
          ))}
        </div>
      )}
      <div className="chat-input">
        <textarea
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="예: systemd 서비스 시작 실패 원인은? (Cmd/Ctrl+Enter 전송)"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) ask()
          }}
        />
        <button onClick={ask} disabled={busy}>
          {busy ? '…' : '보내기'}
        </button>
      </div>
    </aside>
  )
}
