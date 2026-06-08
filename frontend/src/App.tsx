import { useState } from 'react'

import Chat from './components/Chat'
import Editor from './components/Editor'
import PageView from './components/PageView'
import Sidebar from './components/Sidebar'
import './styles.css'

type Mode = 'empty' | 'read' | 'edit' | 'new'

export default function App() {
  const [selected, setSelected] = useState<string | null>(null)
  const [mode, setMode] = useState<Mode>('empty')

  function openPage(path: string) {
    setSelected(path)
    setMode('read')
  }

  return (
    <div className="app">
      <header className="topbar">
        <strong>LLM Wiki</strong>
        <span className="muted">사내 모듈 위키 + 인용 질의응답</span>
      </header>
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
        <Chat onNavigate={openPage} />
      </div>
    </div>
  )
}
