import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

import { preprocessWikilinks } from '../wikilink'
import type { PageEntry } from '../types'

interface Props {
  body: string
  pages: PageEntry[]
  onNavigate: (path: string) => void
}

// react-markdown 렌더 + [[위키링크]] 클릭 네비게이션
export default function Markdown({ body, pages, onNavigate }: Props) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      urlTransform={(u) => u} // wiki: 스킴 보존
      components={{
        a({ href, children }) {
          if (href?.startsWith('wiki:')) {
            const path = href.slice(5)
            if (path === '#dangling') return <span className="wikilink dangling">{children}</span>
            return (
              <a
                className="wikilink"
                href="#"
                onClick={(e) => {
                  e.preventDefault()
                  onNavigate(path)
                }}
              >
                {children}
              </a>
            )
          }
          return (
            <a href={href} target="_blank" rel="noreferrer">
              {children}
            </a>
          )
        },
      }}
    >
      {preprocessWikilinks(body, pages)}
    </ReactMarkdown>
  )
}
