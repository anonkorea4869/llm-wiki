import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

import * as api from '../api'
import type { Citations } from '../types'

interface Props {
  onNavigate: (path: string) => void
  wide?: boolean
}

type Turn = { role: 'user' | 'assistant'; text: string; cites?: string[] }

export default function Chat({ onNavigate, wide }: Props) {
  const [q, setQ] = useState('')
  const [turns, setTurns] = useState<Turn[]>([])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)
  const taRef = useRef<HTMLTextAreaElement>(null)

  // 새 내용마다 맨 아래로 스크롤
  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [turns])

  // 입력 높이 자동 확장
  useEffect(() => {
    const el = taRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 200) + 'px'
  }, [q])

  const patchLast = (fn: (t: Turn) => Turn) =>
    setTurns((ts) => ts.map((t, i) => (i === ts.length - 1 ? fn(t) : t)))

  async function ask() {
    const question = q.trim()
    if (!question || busy) return
    setQ('')
    setErr('')
    setBusy(true)
    setTurns((ts) => [...ts, { role: 'user', text: question }, { role: 'assistant', text: '' }])
    try {
      await api.streamQuery(question, {
        onDelta: (d) => patchLast((t) => ({ ...t, text: t.text + d })),
        onCitations: (c: Citations) => patchLast((t) => ({ ...t, cites: c.citations })),
        onError: (m) => setErr(m),
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className={'chat' + (wide ? ' chat-wide' : '')}>
      <div className="chat-scroll" ref={scrollRef}>
        <div className="chat-thread">
          {turns.length === 0 && !err && (
            <div className="chat-empty">
              <span className="spark">✦</span>
              <h2>무엇을 도와드릴까요?</h2>
              <p className="muted">위키와 raw를 근거로 인용 포함 답변을 드립니다.</p>
            </div>
          )}

          {turns.map((t, i) =>
            t.role === 'user' ? (
              <div key={i} className="msg user">
                <div className="bubble">{t.text}</div>
              </div>
            ) : (
              <div key={i} className="msg assistant">
                <span className="avatar" aria-hidden="true">
                  ✦
                </span>
                <div className="msg-body">
                  {t.text ? (
                    <div className="markdown">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{t.text}</ReactMarkdown>
                    </div>
                  ) : (
                    <span className="typing" role="status" aria-label="답변 작성 중">
                      <span className="dot" />
                      <span className="dot" />
                      <span className="dot" />
                    </span>
                  )}
                  {t.cites && t.cites.length > 0 && (
                    <div className="cites">
                      <span className="muted">출처</span>
                      {t.cites.map((c, j) => (
                        <button
                          key={j}
                          className="cite-chip"
                          title={c}
                          onClick={() => onNavigate(c.replace(/\s+§.*$/, '').trim())}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ),
          )}

          {err && <p className="err chat-err">{err}</p>}
        </div>
      </div>

      <div className="composer-wrap">
        <div className="composer">
          <textarea
            ref={taRef}
            rows={1}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="위키에 대해 무엇이든 물어보세요 (Shift+Enter 줄바꿈)"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                ask()
              }
            }}
          />
          <button className="send" onClick={ask} disabled={!q.trim() || busy} aria-label="보내기">
            <svg
              viewBox="0 0 16 16"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" />
            </svg>
          </button>
        </div>
        <p className="composer-hint muted">각 질문은 위키·raw를 새로 검색해 답합니다.</p>
      </div>
    </section>
  )
}
