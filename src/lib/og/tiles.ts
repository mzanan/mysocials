import { readFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

export const OG_SIZE = { width: 1200, height: 630 }
export const OG_COLS = 6
export const OG_ROWS = 3
export const OG_GAP = 6
export const OG_TILE = {
  width: Math.ceil((OG_SIZE.width - OG_GAP * (OG_COLS - 1)) / OG_COLS),
  height: Math.ceil((OG_SIZE.height - OG_GAP * (OG_ROWS - 1)) / OG_ROWS),
}

async function readSource(src: string): Promise<Buffer> {
  if (src.startsWith('/')) return readFile(path.join(process.cwd(), 'public', src))
  const res = await fetch(src, { signal: AbortSignal.timeout(5000) })
  if (!res.ok) throw new Error(`fetch ${res.status}`)
  return Buffer.from(await res.arrayBuffer())
}

export async function toJpegDataUrl(src: string, width: number, height: number): Promise<string> {
  const jpeg = await sharp(await readSource(src))
    .resize(width, height, { fit: 'cover' })
    .jpeg({ quality: 70 })
    .toBuffer()
  return `data:image/jpeg;base64,${jpeg.toString('base64')}`
}

export async function toPngDataUrl(src: string, size: number): Promise<string> {
  const png = await sharp(await readSource(src)).resize(size, size, { fit: 'cover' }).png().toBuffer()
  return `data:image/png;base64,${png.toString('base64')}`
}

export async function loadMuralTiles(sources: string[]): Promise<string[]> {
  if (sources.length === 0) return []
  const count = OG_COLS * OG_ROWS
  const unique = sources.slice(0, count)
  const settled = await Promise.allSettled(
    unique.map((s) => toJpegDataUrl(s, OG_TILE.width, OG_TILE.height)),
  )
  const loaded = settled.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))
  if (loaded.length === 0) return []
  return Array.from({ length: count }, (_, i) => loaded[i % loaded.length])
}
