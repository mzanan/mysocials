import { randomUUID } from 'node:crypto'

import sharp from 'sharp'

import {
  insertImageWithinCap,
  insertVideoRowWithinCap,
  type CappedImage,
  type CappedVideo,
} from '@/lib/db/cappedWrites'
import { toDecodableImage } from '@/lib/media/decode'
import { storage } from '@/lib/storage'

export type IngestedImage = CappedImage

export async function ingestImageBuffer(
  input: Buffer,
  opts: { userId: string; tabId: string; maxImages: number; position?: number },
): Promise<IngestedImage | null> {
  const { data, info } = await sharp(await toDecodableImage(input))
    .rotate()
    .resize({ width: 720, withoutEnlargement: true })
    .webp({ quality: 72 })
    .toBuffer({ resolveWithObject: true })

  const key = `media/${opts.userId}/${opts.tabId}/${randomUUID()}.webp`
  await storage.put(key, data, 'image/webp')

  const row = await insertImageWithinCap({
    id: randomUUID(),
    userId: opts.userId,
    tabId: opts.tabId,
    key,
    url: storage.publicUrl(key),
    width: info.width,
    height: info.height,
    position: opts.position ?? null,
    maxImages: opts.maxImages,
  })

  if (!row) {
    await storage.delete(key).catch(() => {})
    return null
  }
  return row
}

export type InsertedVideo = CappedVideo

export async function insertVideoWithinCap(opts: {
  userId: string
  tabId: string
  maxVideos: number
  clipKey: string
  posterKey: string | null
  width: number | null
  height: number | null
}): Promise<InsertedVideo | null> {
  const posterUrl = opts.posterKey ? storage.publicUrl(opts.posterKey) : null
  return insertVideoRowWithinCap({
    id: randomUUID(),
    userId: opts.userId,
    tabId: opts.tabId,
    clipKey: opts.clipKey,
    url: storage.publicUrl(opts.clipKey),
    posterKey: opts.posterKey,
    posterUrl,
    width: opts.width,
    height: opts.height,
    maxVideos: opts.maxVideos,
  })
}
