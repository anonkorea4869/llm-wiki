import { useState } from 'react'

import Chat from './components/Chat'
import Editor from './components/Editor'
import PageView from './components/PageView'
import Sidebar from './components/Sidebar'
import { navigate, useRoute } from './hooks'
import './styles.css'

type Mode = 'empty' | 'read' | 'edit' | 'new'

export default function App() {
  const [selected, setSelected] = useState<string | null>(null)
  const [mode, setMode] = useState<Mode>('empty')
  const [newInitial, setNewInitial] = useState<string | undefined>(undefined)
  const view = useRoute()

  // 페이지 열기 = 위키(관리) 뷰로 전환 + 읽기 모드. 질의 뷰의 인용/링크 클릭도 이리로 점프.
  function openPage(path: string) {
    setSelected(path)
    setMode('read')
    navigate('wiki')
  }

  // 새 페이지 — initialPath 주어지면(폴더의 +페이지) 경로 입력을 그 폴더로 미리 채운다.
  function newPage(initialPath?: string) {
    setSelected(null)
    setNewInitial(initialPath)
    setMode('new')
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#fff" strokeWidth="1.6">
              <line x1="7" y1="8" x2="16.5" y2="6" strokeOpacity="0.65" />
              <line x1="7" y1="8" x2="12" y2="16.5" strokeOpacity="0.65" />
              <line x1="16.5" y1="6" x2="12" y2="16.5" strokeOpacity="0.65" />
              <circle cx="7" cy="8" r="2.3" fill="#fff" stroke="none" />
              <circle cx="16.5" cy="6" r="2.3" fill="#fff" stroke="none" />
              <circle cx="12" cy="16.5" r="2.3" fill="#fff" stroke="none" />
            </svg>
          </span>
          <span className="brand-text">
            <strong>LLM Wiki</strong>
            <span className="brand-sub">사내 모듈 위키 · 인용 질의응답</span>
          </span>
        </div>
        <nav className="topnav" data-view={view}>
          <span className="seg-indicator" aria-hidden="true" />
          <button className={view === 'wiki' ? 'active' : ''} onClick={() => navigate('wiki')}>
            위키
          </button>
          <button className={view === 'llm' ? 'active' : ''} onClick={() => navigate('llm')}>
            질의
          </button>
        </nav>
      </header>

      <div className="view-clip">
        <div className="views" data-view={view}>
          <section className="view-panel">
            <Sidebar selected={selected} onSelect={openPage} onNew={newPage} />
            <main className="main">
              {mode === 'empty' && (
                <div className="center empty">
                  <p className="muted">왼쪽에서 페이지를 선택하거나 새로 만드세요.</p>
                </div>
              )}
              {mode === 'read' && selected && (
                <PageView path={selected} onNavigate={openPage} onEdit={() => setMode('edit')} />
              )}
              {mode === 'edit' && selected && (
                <Editor
                  path={selected}
                  onNavigate={openPage}
                  onSaved={openPage}
                  onDeleted={() => {
                    setSelected(null)
                    setMode('empty')
                  }}
                  onCancel={() => setMode('read')}
                />
              )}
              {mode === 'new' && (
                <Editor
                  path={null}
                  initialPath={newInitial}
                  onNavigate={openPage}
                  onSaved={openPage}
                  onDeleted={() => {}}
                  onCancel={() => setMode('empty')}
                />
              )}
            </main>
          </section>
          <section className="view-panel">
            <Chat wide onNavigate={openPage} />
          </section>
        </div>
      </div>
    </div>
  )
}
