import type { IgMedia, IgProfile } from './types'

const IG_GRAPH = 'https://graph.instagram.com'
const IG_API_VERSION = 'v23.0'

export function officialConfigured(): boolean {
  return Boolean(process.env.INSTAGRAM_APP_ID && process.env.INSTAGRAM_APP_SECRET)
}

function redirectUri(): string {
  return `${process.env.BETTER_AUTH_URL ?? ''}/api/import/instagram/callback`
}

export class IgAuthError extends Error {
  constructor(message = 'Instagram access was revoked. Reconnect Instagram to import.') {
    super(message)
    this.name = 'IgAuthError'
  }
}

async function igGet<T = unknown>(url: string): Promise<T> {
  const res = await fetch(url)
  const json = (await res.json().catch(() => null)) as
    | (T & { error?: { code?: number; message?: string } })
    | null
  if (!res.ok || json?.error) {
    const err = json?.error
    if (err?.code === 190) throw new IgAuthError()
    throw new Error(err?.message ? `Instagram: ${err.message}` : `Instagram request failed: ${res.status}`)
  }
  return json as T
}

export function getAuthorizationUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: process.env.INSTAGRAM_APP_ID ?? '',
    redirect_uri: redirectUri(),
    response_type: 'code',
    scope: 'instagram_business_basic',
    state,
  })
  return `https://www.instagram.com/oauth/authorize?${params.toString()}`
}

export async function exchangeCodeForToken(
  code: string,
): Promise<{ accessToken: string; userId: string }> {
  const res = await fetch('https://api.instagram.com/oauth/access_token', {
    method: 'POST',
    body: new URLSearchParams({
      client_id: process.env.INSTAGRAM_APP_ID ?? '',
      client_secret: process.env.INSTAGRAM_APP_SECRET ?? '',
      grant_type: 'authorization_code',
      redirect_uri: redirectUri(),
      code,
    }),
  })
  if (!res.ok) throw new Error(`IG token exchange failed: ${res.status}`)
  const json = (await res.json()) as { access_token: string; user_id: number | string }
  return { accessToken: json.access_token, userId: String(json.user_id) }
}

export async function getLongLivedToken(
  shortToken: string,
): Promise<{ accessToken: string; expiresAt: Date | null }> {
  const params = new URLSearchParams({
    grant_type: 'ig_exchange_token',
    client_secret: process.env.INSTAGRAM_APP_SECRET ?? '',
    access_token: shortToken,
  })
  const res = await fetch(`${IG_GRAPH}/access_token?${params.toString()}`)
  if (!res.ok) throw new Error(`IG long-lived token failed: ${res.status}`)
  const json = (await res.json()) as { access_token: string; expires_in?: number }
  return {
    accessToken: json.access_token,
    expiresAt: json.expires_in ? new Date(Date.now() + json.expires_in * 1000) : null,
  }
}

export async function fetchProfile(token: string): Promise<IgProfile> {
  const params = new URLSearchParams({
    fields: 'id,username,profile_picture_url,account_type',
    access_token: token,
  })
  const json = await igGet<{
    id: string
    username?: string
    profile_picture_url?: string
    account_type?: string
  }>(`${IG_GRAPH}/${IG_API_VERSION}/me?${params.toString()}`)
  return {
    id: json.id,
    username: json.username ?? null,
    profilePictureUrl: json.profile_picture_url ?? null,
    accountType: json.account_type ?? null,
  }
}

type GraphMediaNode = {
  id: string
  media_type: IgMedia['mediaType']
  media_url?: string
  thumbnail_url?: string
}

type GraphPost = GraphMediaNode & { children?: { data?: GraphMediaNode[] } }

const MAX_MEDIA_PAGES = 20

function toIgMedia(node: GraphMediaNode): IgMedia {
  return {
    id: node.id,
    mediaType: node.media_type,
    mediaUrl: node.media_url ?? null,
    thumbnailUrl: node.thumbnail_url ?? null,
  }
}

function flattenPost(post: GraphPost): IgMedia[] {
  const children = post.media_type === 'CAROUSEL_ALBUM' ? (post.children?.data ?? []) : []
  return (children.length > 0 ? children : [post]).map(toIgMedia)
}

function countPhotos(items: IgMedia[]): number {
  return items.filter((m) => m.mediaType !== 'VIDEO').length
}

export async function fetchOfficialMedia(token: string, photoLimit = 60): Promise<IgMedia[]> {
  const out: IgMedia[] = []
  let url: string | null = `${IG_GRAPH}/${IG_API_VERSION}/me/media?${new URLSearchParams({
    fields: 'id,media_type,media_url,thumbnail_url,children{id,media_type,media_url,thumbnail_url}',
    access_token: token,
    limit: '50',
  }).toString()}`
  let pages = 0

  while (url && countPhotos(out) < photoLimit && pages < MAX_MEDIA_PAGES) {
    pages += 1
    const json = (await igGet(url)) as { data: GraphPost[]; paging?: { next?: string } }
    for (const post of json.data) out.push(...flattenPost(post))
    url = json.paging?.next ?? null
  }
  return out
}
