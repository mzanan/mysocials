import type { DashMedia } from '@/types/dashboard'

export function toDashMedia(row: {
  id: string
  kind: 'image' | 'video'
  url: string
  poster_url: string | null
}): DashMedia {
  return { id: row.id, kind: row.kind, url: row.url, posterUrl: row.poster_url }
}
