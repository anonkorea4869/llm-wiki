import { useSyncExternalStore } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import * as api from './api'

// 경로 기반 라우팅: /wiki(위키·관리) · /llm(질의). 그 외 경로는 wiki로 취급.
export type Route = 'wiki' | 'llm'

const routeFromPath = (): Route => (window.location.pathname.startsWith('/llm') ? 'llm' : 'wiki')

export function navigate(route: Route) {
  const path = `/${route}`
  if (window.location.pathname !== path) {
    window.history.pushState(null, '', path)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }
}

export function useRoute(): Route {
  return useSyncExternalStore((cb) => {
    window.addEventListener('popstate', cb)
    return () => window.removeEventListener('popstate', cb)
  }, routeFromPath)
}

export const usePages = () => useQuery({ queryKey: ['pages'], queryFn: api.listPages })

export const usePage = (path: string | null) =>
  useQuery({ queryKey: ['page', path], queryFn: () => api.getPage(path!), enabled: !!path })

export const useDirs = () => useQuery({ queryKey: ['dirs'], queryFn: api.listDirs })

export const useRaw = () => useQuery({ queryKey: ['raw'], queryFn: api.listRaw })

export function useCreateDir() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (path: string) => api.createDir(path),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['dirs'] }),
  })
}

export function useSavePage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ path, content }: { path: string; content: string }) => api.savePage(path, content),
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: ['pages'] })
      qc.invalidateQueries({ queryKey: ['page', v.path] })
    },
  })
}

export function useDeletePage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (path: string) => api.deletePage(path),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['pages'] }),
  })
}

export function useUploadRaw() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: { module: string; filename: string; content: string }) =>
      api.uploadRaw(v.module, v.filename, v.content),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['raw'] }),
  })
}
