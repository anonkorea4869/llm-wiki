import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import * as api from './api'

export const usePages = () => useQuery({ queryKey: ['pages'], queryFn: api.listPages })

export const usePage = (path: string | null) =>
  useQuery({ queryKey: ['page', path], queryFn: () => api.getPage(path!), enabled: !!path })

export const useRaw = () => useQuery({ queryKey: ['raw'], queryFn: api.listRaw })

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
