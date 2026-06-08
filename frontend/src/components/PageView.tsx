import { usePage, usePages } from '../hooks'
import Markdown from './Markdown'

interface Props {
  path: string
  onNavigate: (path: string) => void
  onEdit: () => void
}

export default function PageView({ path, onNavigate, onEdit }: Props) {
  const page = usePage(path)
  const pages = usePages()

  return (
    <section className="center">
      <div className="center-head">
        <code>{path}</code>
        <button onClick={onEdit}>편집</button>
      </div>
      {page.isLoading && <p className="muted">로딩…</p>}
      {page.error && <p className="err">{String(page.error)}</p>}
      {page.data && (
        <div className="markdown">
          <Markdown body={page.data.body} pages={pages.data ?? []} onNavigate={onNavigate} />
        </div>
      )}
    </section>
  )
}
