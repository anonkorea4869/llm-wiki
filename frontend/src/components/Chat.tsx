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

// 시작 화면 추천 질문 (디자인 시안 q3) — 샘플 위키(Linux init) 기준
const SUGGESTIONS = [
  'systemd와 openrc 의존성 표현 차이는?',
  'Requires와 After는 뭐가 다른가요?',
  '소켓 활성화는 언제 쓰나요?',
  'myapi가 부팅 때만 죽어요',
]

// 인용 문자열 "modules/…/x.md §[Unit]" → { path, sec }
function parseCite(c: string): { path: string; sec: string } {
  const i = c.indexOf(' §')
  return i >= 0 ? { path: c.slice(0, i), sec: c.slice(i + 1).trim() } : { path: c, sec: '' }
}

const SearchIcon = () => (
  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
    <circle cx="7" cy="7" r="4.2" />
    <path d="M10.2 10.2 13.5 13.5" />
  </svg>
)
const GoIcon = () => (
  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 3.5 10.5 8 6 12.5" />
  </svg>
)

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

  async function ask(question?: string) {
    const text = (question ?? q).trim()
    if (!text || busy) return
    setQ('')
    setErr('')
    setBusy(true)
    setTurns((ts) => [...ts, { role: 'user', text }, { role: 'assistant', text: '' }])
    try {
      await api.streamQuery(text, {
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
        {turns.length === 0 && !err ? (
          <div className="chat-empty">
            <div className="inner">
              <div className="spark" aria-hidden="true">
                ✦
              </div>
              <h2>무엇을 도와드릴까요?</h2>
              <p>
                위키와 raw를 근거로 <b>인용 포함</b> 답변을 드립니다.
              </p>
              <div className="suggest-grid">
                {SUGGESTIONS.map((s) => (
                  <button key={s} className="suggest" onClick={() => ask(s)} disabled={busy}>
                    <span className="ico">
                      <SearchIcon />
                    </span>
                    <span>{s}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="chat-thread">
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
                      <div className="sources">
                        <div className="sources-h">
                          출처 <span className="n">{t.cites.length}</span>
                        </div>
                        {t.cites.map((c, j) => {
                          const { path, sec } = parseCite(c)
                          return (
                            <button key={j} className="cite" title={c} onClick={() => onNavigate(path)}>
                              <span className="num">{j + 1}</span>
                              <span className="cmid">
                                <span className="path">{path}</span> {sec && <span className="sec">{sec}</span>}
                              </span>
                              <span className="go">
                                <GoIcon />
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>
              ),
            )}

            {err && <p className="err chat-err">{err}</p>}
          </div>
        )}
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
          <button className="send" onClick={() => ask()} disabled={!q.trim() || busy} aria-label="보내기">
            <svg
              viewBox="0 0 16 16"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M8 13V3.5M3.7 7.8 8 3.5l4.3 4.3" />
            </svg>
          </button>
        </div>
        <p className="composer-hint">각 질문은 위키·raw를 새로 검색해 인용과 함께 답합니다.</p>
      </div>
    </section>
  )
}
