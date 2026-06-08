import { useState } from 'react'

import Chat from './components/Chat'
import Editor from './components/Editor'
import PageView from './components/PageView'
import Sidebar from './components/Sidebar'
import './styles.css'

type Mode = 'empty' | 'read' | 'edit' | 'new'
type View = 'wiki' | 'query'

export default function App() {
  const [selected, setSelected] = useState<string | null>(null)
  const [mode, setMode] = useState<Mode>('empty')
  const [view, setView] = useState<View>('wiki')

  // 페이지 열기 = 위키(관리) 뷰로 전환 + 읽기 모드. 질의 뷰의 인용/링크 클릭도 이리로 점프.
  function openPage(path: string) {
    setSelected(path)
    setMode('read')
    setView('wiki')
  }

  return (
    <div className="app">
      <header className="topbar">
        <strong>LLM Wiki</strong>
        <nav className="topnav">
          <button className={view === 'wiki' ? 'active' : ''} onClick={() => setView('wiki')}>
            위키 / 관리
          </button>
          <button className={view === 'query' ? 'active' : ''} onClick={() => setView('query')}>
            질의
          </button>
        </nav>
        <span className="muted">사내 모듈 위키 + 인용 질의응답</span>
      </header>

      {view === 'wiki' ? (
        <div className="body">
          <Sidebar
            selected={selected}
            onSelect={openPage}
            onNew={() => {
              setSelected(null)
              setMode('new')
            }}
          />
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
                onNavigate={openPage}
                onSaved={openPage}
                onDeleted={() => {}}
                onCancel={() => setMode('empty')}
              />
            )}
          </main>
        </div>
      ) : (
        <div className="body query-body">
          <Chat wide onNavigate={openPage} />
        </div>
      )}
    </div>
  )
}
