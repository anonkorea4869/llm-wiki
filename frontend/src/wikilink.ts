import type { PageEntry } from './types'

// [[target]] → 실제 페이지 경로 (best-effort). 미해결이면 null(= dangling).
export function resolveWikilink(target: string, pages: PageEntry[]): string | null {
  const t = target.trim().replace(/\.md$/, '')
  const set = new Set(pages.map((p) => p.path))
  const cands = t.includes('/')
    ? [`${t}.md`, `modules/${t}.md`]
    : [`modules/${t}/overview.md`, `_shared/concepts/${t}.md`, `${t}.md`]
  for (const c of cands) if (set.has(c)) return c
  return null
}

// 본문의 [[target]] 을 커스텀 링크(wiki:경로)로 치환. 미해결은 wiki:#dangling.
export function preprocessWikilinks(md: string, pages: PageEntry[]): string {
  return md.replace(/\[\[([^\]\n]+)\]\]/g, (_m, raw: string) => {
    const path = resolveWikilink(raw, pages)
    return `[${raw}](wiki:${path ?? '#dangling'})`
  })
}
