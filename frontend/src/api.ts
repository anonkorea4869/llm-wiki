import type { Citations, PageDetail, PageEntry, RawEntry } from './types'

const BASE = '/api'

async function jsonOrThrow(r: Response) {
  if (!r.ok) {
    let msg = `HTTP ${r.status}`
    try {
      const d = await r.json()
      msg = (d as { detail?: string }).detail ?? msg
    } catch {
      /* ignore */
    }
    throw new Error(msg)
  }
  return r.json()
}

export async function listPages(): Promise<PageEntry[]> {
  return (await jsonOrThrow(await fetch(`${BASE}/pages`))).pages
}

export async function getPage(path: string): Promise<PageDetail> {
  return jsonOrThrow(await fetch(`${BASE}/pages/${path}`))
}

export async function savePage(path: string, content: string) {
  return jsonOrThrow(
    await fetch(`${BASE}/pages/${path}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content }),
    }),
  )
}

export async function deletePage(path: string) {
  return jsonOrThrow(await fetch(`${BASE}/pages/${path}`, { method: 'DELETE' }))
}

export async function listDirs(): Promise<string[]> {
  return (await jsonOrThrow(await fetch(`${BASE}/dirs`))).dirs
}

export async function createDir(path: string) {
  return jsonOrThrow(
    await fetch(`${BASE}/dirs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path }),
    }),
  )
}

export async function listRaw(): Promise<RawEntry[]> {
  return (await jsonOrThrow(await fetch(`${BASE}/raw`))).raw
}

export async function uploadRaw(module: string, filename: string, content: string) {
  return jsonOrThrow(
    await fetch(`${BASE}/raw`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ module, filename, content }),
    }),
  )
}

// --- SSE over fetch (POST /api/query 는 EventSource 불가) ---
export interface QueryHandlers {
  onDelta: (t: string) => void
  onCitations: (c: Citations) => void
  onError: (m: string) => void
}

export async function streamQuery(question: string, h: QueryHandlers, signal?: AbortSignal) {
  const r = await fetch(`${BASE}/query`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question }),
    signal,
  })
  if (!r.ok || !r.body) {
    h.onError(`HTTP ${r.status}`)
    return
  }
  const reader = r.body.getReader()
  const dec = new TextDecoder()
  let buf = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    buf += dec.decode(value, { stream: true })
    let idx: number
    while ((idx = buf.indexOf('\n\n')) >= 0) {
      dispatch(buf.slice(0, idx), h)
      buf = buf.slice(idx + 2)
    }
  }
}

function dispatch(chunk: string, h: QueryHandlers) {
  let ev = ''
  let data = ''
  for (const line of chunk.split('\n')) {
    if (line.startsWith('event: ')) ev = line.slice(7)
    else if (line.startsWith('data: ')) data = line.slice(6)
  }
  if (!ev) return
  let d: Record<string, unknown> = {}
  try {
    d = data ? JSON.parse(data) : {}
  } catch {
    return
  }
  if (ev === 'delta') h.onDelta(d.text as string)
  else if (ev === 'citations') h.onCitations(d as unknown as Citations)
  else if (ev === 'error') h.onError(d.message as string)
}
