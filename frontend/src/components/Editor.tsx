import { useEffect, useState } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { markdown } from '@codemirror/lang-markdown'

import { useDeletePage, usePage, usePages, useSavePage } from '../hooks'
import Markdown from './Markdown'

interface Props {
  path: string | null // null => 새 페이지
  initialPath?: string // 새 페이지일 때 경로 입력 초기값 (폴더의 +페이지)
  onSaved: (path: string) => void
  onDeleted: () => void
  onCancel: () => void
  onNavigate: (path: string) => void
}

const NEW_TEMPLATE =
  '---\ntype: overview\nmodule: \naudience: newcomer\ntitle: \nstatus: draft\nupdated: 2026-06-08\n---\n\n'

export default function Editor({ path, initialPath, onSaved, onDeleted, onCancel, onNavigate }: Props) {
  const isNew = path === null
  const existing = usePage(path)
  const pages = usePages()
  const save = useSavePage()
  const del = useDeletePage()
  const [draftPath, setDraftPath] = useState(initialPath ?? 'modules//')
  const [content, setContent] = useState('')

  useEffect(() => {
    if (isNew) {
      setContent(NEW_TEMPLATE)
      setDraftPath(initialPath ?? 'modules//')
    } else if (existing.data) setContent(existing.data.source)
  }, [isNew, existing.data, initialPath])

  const targetPath = isNew ? draftPath : path!

  return (
    <section className="center">
      <div className="center-head">
        {isNew ? (
          <input
            className="path-input"
            value={draftPath}
            onChange={(e) => setDraftPath(e.target.value)}
            placeholder="modules/<module>/overview.md"
          />
        ) : (
          <code>{path}</code>
        )}
        <span className="spacer" />
        <button
          className="btn primary"
          onClick={() => save.mutate({ path: targetPath, content }, { onSuccess: () => onSaved(targetPath) })}
          disabled={save.isPending || !targetPath.endsWith('.md')}
        >
          저장
        </button>
        {!isNew && (
          <button className="btn" onClick={() => del.mutate(path!, { onSuccess: onDeleted })} disabled={del.isPending}>
            삭제
          </button>
        )}
        <button className="btn" onClick={onCancel}>
          취소
        </button>
      </div>
      {(save.error || del.error) && <p className="err">{String(save.error || del.error)}</p>}
      <div className="editor-split">
        <div className="editor-pane">
          <CodeMirror value={content} height="100%" extensions={[markdown()]} onChange={setContent} />
        </div>
        <div className="preview-pane markdown">
          <Markdown body={stripFrontmatter(content)} pages={pages.data ?? []} onNavigate={onNavigate} />
        </div>
      </div>
    </section>
  )
}

function stripFrontmatter(src: string): string {
  const m = src.match(/^---\n[\s\S]*?\n---\n?/)
  return m ? src.slice(m[0].length) : src
}
