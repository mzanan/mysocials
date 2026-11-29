'use client'

import { useImportContext } from './ImportProvider'
import { toast } from '@/lib/toast'

export function useInstagramImport(tabId: string) {
  const { activeTabId, progress, start } = useImportContext()
  const importing = activeTabId === tabId
  return {
    importing,
    progress: importing ? progress : null,
    start: () => start(tabId),
    afterConnect: (atCap: boolean) => {
      if (atCap) toast.info('Instagram connected. Delete some photos to import more.')
      else start(tabId)
    },
  }
}
