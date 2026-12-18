'use client'

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { useConnectInstagram } from './InstagramConnectProvider'
import { listTabMedia } from '../actions'
import { useDashboardStore } from './DashboardStore'
import { toast } from '@/lib/toast'
import type { DashMedia } from '@/types/dashboard'

const IMPORT_POLL_INTERVAL_MS = 1500
const TOAST_ID = 'ig-import'
const NO_PHOTOS_MESSAGE = 'No photos found on this Instagram account.'

type Progress = { imported: number; total: number }

type PollResult = {
  status: 'pending' | 'running' | 'processing' | 'done' | 'failed'
  total: number
  imported: number
  error: string | null
  reauth?: boolean
  added?: DashMedia[]
}

type ImportState = {
  activeTabId: string | null
  progress: Progress | null
  start: (tabId: string) => void
}

const ImportContext = createContext<ImportState | null>(null)

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        reject(new DOMException('Aborted', 'AbortError'))
      },
      { once: true },
    )
  })
}

export function ImportProvider({ children }: { children: ReactNode }) {
  const [activeTabId, setActiveTabId] = useState<string | null>(null)
  const [progress, setProgress] = useState<Progress | null>(null)
  const runningRef = useRef(false)
  const abortRef = useRef<AbortController | null>(null)
  const connectInstagram = useConnectInstagram()
  const router = useRouter()
  const { setTabMedia } = useDashboardStore()

  const runRef = useRef<(tabId: string, resumeJobId?: string) => Promise<void>>(async () => {})

  useEffect(() => () => abortRef.current?.abort(), [])

  function start(tabId: string) {
    void run(tabId)
  }

  async function run(tabId: string, resumeJobId?: string) {
    if (runningRef.current) return
    runningRef.current = true
    const ac = new AbortController()
    abortRef.current = ac
    setActiveTabId(tabId)
    setProgress(null)
    toast.loading('Fetching from Instagram. Keep this tab open.', { id: TOAST_ID })

    function stop() {
      runningRef.current = false
      abortRef.current = null
      setActiveTabId(null)
      setProgress(null)
    }

    try {
      let jobId = resumeJobId
      if (!jobId) {
        const res = await fetch('/api/import/instagram', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ tabId }),
          signal: ac.signal,
        })
        if (!res.ok) {
          const data = (await res.json().catch(() => null)) as { error?: string } | null
          toast.error(data?.error ?? 'Could not start the import', { id: TOAST_ID })
          stop()
          return
        }
        jobId = ((await res.json()) as { jobId: string }).jobId
      }

      while (true) {
        await sleep(IMPORT_POLL_INTERVAL_MS, ac.signal)
        const r = await fetch('/api/import/instagram/poll', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ jobId }),
          signal: ac.signal,
        })
        if (!r.ok) {
          toast.error('Import failed. Please try again.', { id: TOAST_ID })
          stop()
          return
        }
        const data = (await r.json()) as PollResult
        setProgress({ imported: data.imported, total: data.total })
        const added = data.added ?? []
        if (added.length > 0) {
          setTabMedia(tabId, (prev) => [
            ...prev,
            ...added.filter((a) => !prev.some((p) => p.id === a.id)),
          ])
        }
        if (data.status === 'done') {
          const fresh = await listTabMedia(tabId).catch(() => null)
          if (fresh) setTabMedia(tabId, () => fresh)
          else window.location.reload()
          if (data.total === 0) toast.info(NO_PHOTOS_MESSAGE, { id: TOAST_ID })
          else toast.success('Your Instagram photos are in.', { id: TOAST_ID })
          stop()
          return
        }
        if (data.status === 'failed') {
          if (data.reauth) {
            stop()
            router.refresh()
            toast.error('Reconnect Instagram to keep importing.', {
              id: TOAST_ID,
              duration: Infinity,
              action: {
                label: 'Reconnect',
                onClick: () => connectInstagram(() => start(tabId)),
              },
            })
            return
          }
          toast.error(data.error ?? 'Import failed', { id: TOAST_ID })
          stop()
          return
        }
        toast.loading(
          data.total > 0
            ? `Importing ${data.imported}/${data.total}. Keep this tab open.`
            : 'Fetching from Instagram. Keep this tab open.',
          { id: TOAST_ID },
        )
      }
    } catch {
      if (ac.signal.aborted) {
        runningRef.current = false
        toast.dismiss(TOAST_ID)
        return
      }
      toast.error('Import failed. Please try again.', { id: TOAST_ID })
      stop()
    }
  }

  useEffect(() => {
    runRef.current = run
  })

  useEffect(() => {
    let cancelled = false
    fetch('/api/import/instagram')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { job: { id: string; tabId: string } | null } | null) => {
        if (!cancelled && data?.job) void runRef.current(data.job.tabId, data.job.id)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <ImportContext.Provider value={{ activeTabId, progress, start }}>{children}</ImportContext.Provider>
  )
}

export function useImportContext() {
  const ctx = useContext(ImportContext)
  if (!ctx) throw new Error('useImportContext must be used within ImportProvider')
  return ctx
}
