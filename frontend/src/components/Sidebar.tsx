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

// 페이지 타입별 액센트 색 (디자인 시안 TYPE_COLOR)
const TYPE_COLOR: Record<string, string> = {
  overview: 'var(--info)', interface: 'var(--violet)', guide: 'var(--ok)',
  case: 'var(--rose)', feature: 'var(--teal)', concept: 'var(--warn)', raw: 'var(--ink-4)',
}
const TypeDot = ({ t }: { t: string | null }) => (
  <span className="type-dot" style={{ background: TYPE_COLOR[t ?? ''] || 'var(--ink-4)' }} />
)

// 액션 아이콘 — "새 파일"·"새 폴더" 모두 +가 붙은 단색 라인 아이콘으로 통일(VSCode식)
const iconProps = {
  viewBox: '0 0 16 16',
  width: 14,
  height: 14,
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.1,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}
const NewFileIcon = () => (
  <svg {...iconProps}>
    <path d="M8.5 1.75H4A.75.75 0 0 0 3.25 2.5v11a.75.75 0 0 0 .75.75h8a.75.75 0 0 0 .75-.75V6L8.5 1.75Z" />
    <path d="M8.5 1.75V6h4.25" />
    <path d="M8 8.25v3.5M6.25 10h3.5" />
  </svg>
)
const NewFolderIcon = () => (
  <svg {...iconProps}>
    <path d="M1.75 12.75V4a.75.75 0 0 1 .75-.75h3.4l1.5 1.5h6.35a.75.75 0 0 1 .75.75v7.25a.5.5 0 0 1-.5.5H2.25a.5.5 0 0 1-.5-.5Z" />
    <path d="M8 7.5v3.5M6.25 9.25h3.5" />
  </svg>
)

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
        <span className="dir-glyph open">▽</span>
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
          <div className="tree-row tree-dir" onClick={() => toggle(node.path)} title={node.path}>
            {indent(depth)}
            <span className="twistie">{collapsed.has(node.path) ? '▸' : '▾'}</span>
            <span className={'dir-glyph' + (collapsed.has(node.path) ? '' : ' open')}>
              {collapsed.has(node.path) ? '▷' : '▽'}
            </span>
            <span className="tree-name">{node.name}</span>
            <span className="tree-actions">
              <button
                title="이 폴더에 새 페이지"
                onClick={(e) => {
                  e.stopPropagation()
                  onNew(node.path + '/')
                }}
              >
                <NewFileIcon />
              </button>
              <button
                title="이 폴더에 새 폴더"
                onClick={(e) => {
                  e.stopPropagation()
                  openNewDir(node.path)
                }}
              >
                <NewFolderIcon />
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
          <TypeDot t={node.page.type} />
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
            <NewFileIcon />
          </button>
          <button
            title="새 폴더"
            onClick={(e) => {
              e.stopPropagation()
              openNewDir('')
            }}
          >
            <NewFolderIcon />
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
