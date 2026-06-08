export interface PageEntry {
  path: string
  type: string | null
  title: string
  module: string | null
  audience: string | null
  status: string | null
  tags: string[]
  updated: string | null
}

export interface PageDetail {
  path: string
  frontmatter: Record<string, unknown>
  body: string
  links: string[]
  source: string
}

export interface RawEntry {
  path: string
  size: number
}

export interface Citations {
  citations: string[]
  read_paths: string[]
}
