import { useState } from 'react'

import { useCreateDir, useDirs, usePages, useRaw, useUploadRaw } from '../hooks'
import type { PageEntry } from '../types'

type FileNode = { kind: 'file'; name: string; path: string; page: PageEntry }
type DirNode = { kind: 'dir'; name: string; path: string; children: TreeNode[] }
type TreeNode = FileNode | DirNode

// 페이지 경로 + 디렉토리 목록(빈 폴더 포함)으로 계층 트리 구성. 폴더 먼저·이름순 정렬.
function buildTree(pages: PageEntry[], dirs: string[]): DirNode {
  const root: DirNode = { kind: 'dir', name: '', path: '', children: [] }
  const index = new Map<string, DirNode>([['', root]])

  const ensureDir = (path: string): DirNode => {
    const hit = index.get(path)
    if (hit) return hit
    const slash = path.lastIndexOf('/')
    const parent = ensureDir(slash >= 0 ? path.slice(0, slash) : '')
    const node: DirNode = { kind: 'dir', name: slash >= 0 ? path.slice(slash + 1) : path, path, children: [] }
    parent.children.push(node)
    index.set(path, node)
    return node
  }

  for (const d of dirs) ensureDir(d)
  for (const p of pages) {
    const slash = p.path.lastIndexOf('/')
    const name = slash >= 0 ? p.path.slice(slash + 1) : p.path
    ensureDir(slash >= 0 ? p.path.slice(0, slash) : '').children.push({ kind: 'file', name, path: p.path, page: p })
  }

  const sort = (d: DirNode) => {
    d.children.sort((a, b) => (a.kind !== b.kind ? (a.kind === 'dir' ? -1 : 1) : a.name.localeCompare(b.name)))
    d.children.forEach((c) => c.kind === 'dir' && sort(c))
  }
  sort(root)
  return root
}

// VSCode식 들여쓰기 가이드선 — depth 만큼 세로선 span 생성
const indent = (depth: number) =>
  Array.from({ length: depth }, (_, i) => <span key={i} className="indent-guide" />)

interface Props {
  selected: string | null
  onSelect: (path: string) => void
  onNew: (initialPath?: string) => void
}

export default function Sidebar({ selected, onSelect, onNew }: Props) {
  const pages = usePages()
  const dirs = useDirs()
  const createDir = useCreateDir()
  const raw = useRaw()
  const upload = useUploadRaw()
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const [pagesOpen, setPagesOpen] = useState(true)
  const [rawOpen, setRawOpen] = useState(true)
  const [newDirParent, setNewDirParent] = useState<string | null>(null) // 인라인 폴더 입력 대상 ('' = 루트)
  const [newDirName, setNewDirName] = useState('')
  const [rawModule, setRawModule] = useState('')
  const [rawName, setRawName] = useState('')
  const [rawBody, setRawBody] = useState('')

  const tree = buildTree(pages.data ?? [], dirs.data ?? [])

  const toggle = (path: string) =>
    setCollapsed((s) => {
      const n = new Set(s)
      n.has(path) ? n.delete(path) : n.add(path)
      return n
    })

  const openNewDir = (parent: string) => {
    setPagesOpen(true)
    setCollapsed((s) => {
      const n = new Set(s)
      n.delete(parent) // 부모 폴더 펼쳐 입력칸이 보이게
      return n
    })
    setNewDirParent(parent)
    setNewDirName('')
  }

  const submitNewDir = () => {
    const name = newDirName.trim()
    if (!name) return
    const parent = newDirParent ?? ''
    createDir.mutate(parent ? `${parent}/${name}` : name, {
      onSuccess: () => {
        setNewDirParent(null)
        setNewDirName('')
      },
    })
  }

  const newDirInput = (parent: string, depth: number) =>
    newDirParent === parent ? (
      <div className="tree-row">
        {indent(depth)}
        <span className="twistie" />
        <span className="ficon">📁</span>
        <input
          autoFocus
          className="newdir-input"
          placeholder="새 폴더 이름"
          value={newDirName}
          onChange={(e) => setNewDirName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') submitNewDir()
            else if (e.key === 'Escape') setNewDirParent(null)
          }}
          onBlur={() => setNewDirParent(null)}
        />
      </div>
    ) : null

  const renderNodes = (nodes: TreeNode[], depth: number) =>
    nodes.map((node) =>
      node.kind === 'dir' ? (
        <div key={'d:' + node.path}>
          <div className="tree-row" onClick={() => toggle(node.path)} title={node.path}>
            {indent(depth)}
            <span className="twistie">{collapsed.has(node.path) ? '▸' : '▾'}</span>
            <span className="ficon">{collapsed.has(node.path) ? '📁' : '📂'}</span>
            <span className="tree-name">{node.name}</span>
            <span className="tree-actions">
              <button
                title="이 폴더에 새 페이지"
                onClick={(e) => {
                  e.stopPropagation()
                  onNew(node.path + '/')
                }}
              >
                ＋
              </button>
              <button
                title="이 폴더에 새 폴더"
                onClick={(e) => {
                  e.stopPropagation()
                  openNewDir(node.path)
                }}
              >
                📁
              </button>
            </span>
          </div>
          {!collapsed.has(node.path) && (
            <>
              {newDirInput(node.path, depth + 1)}
              {renderNodes(node.children, depth + 1)}
            </>
          )}
        </div>
      ) : (
        <div
          key={'f:' + node.path}
          className={'tree-row tree-file' + (node.path === selected ? ' active' : '')}
          onClick={() => onSelect(node.path)}
          title={node.path}
        >
          {indent(depth)}
          <span className="twistie" />
          <span className="ficon">📄</span>
          <span className="tree-name">{node.page.title}</span>
        </div>
      ),
    )

  return (
    <aside className="sidebar">
      <div className="side-head" onClick={() => setPagesOpen((o) => !o)}>
        <span className="side-twistie">{pagesOpen ? '▾' : '▸'}</span>
        <strong>탐색기</strong>
        <span className="head-actions">
          <button
            title="새 페이지"
            onClick={(e) => {
              e.stopPropagation()
              onNew()
            }}
          >
            ＋
          </button>
          <button
            title="새 폴더"
            onClick={(e) => {
              e.stopPropagation()
              openNewDir('')
            }}
          >
            📁
          </button>
        </span>
      </div>

      {pagesOpen && (
        <>
          {pages.isLoading && <p className="side-msg muted">로딩…</p>}
          {pages.error && <p className="side-msg err">목록 오류: {String(pages.error)}</p>}
          {createDir.error && <p className="side-msg err">{String(createDir.error)}</p>}
          <div className="tree">
            {newDirInput('', 0)}
            {renderNodes(tree.children, 0)}
          </div>
        </>
      )}

      <div className="side-head" onClick={() => setRawOpen((o) => !o)}>
        <span className="side-twistie">{rawOpen ? '▾' : '▸'}</span>
        <strong>raw (불변)</strong>
      </div>
      {rawOpen && (
        <>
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
        </>
      )}
    </aside>
  )
}
