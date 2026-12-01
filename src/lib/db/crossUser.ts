import { sql } from 'drizzle-orm'

import { db, type Database } from './index'

export const USERNAME_OWNER = 'user_id_for_username'
export const IG_USER_OWNERS = 'user_ids_for_ig_user'
export const ADMIN_USER_LIST = 'admin_user_list'

type PublishedTableName = 'profiles' | 'tabs' | 'media' | 'links'

export function publishedReader(): { query: Pick<Database['query'], PublishedTableName> } {
  return { query: db.query }
}

export async function findUsernameOwner(username: string): Promise<string | null> {
  const result = await db.execute<{ user_id: string | null }>(
    sql`SELECT ${sql.identifier(USERNAME_OWNER)}(${username}) AS user_id`,
  )
  return result.rows[0]?.user_id ?? null
}

export async function findUserIdsForInstagramUser(igUserId: string): Promise<string[]> {
  const result = await db.execute<{ user_id: string }>(
    sql`SELECT owner AS user_id FROM ${sql.identifier(IG_USER_OWNERS)}(${igUserId}) AS owner`,
  )
  return result.rows.map((row) => row.user_id)
}

export type AdminUserRow = {
  id: string
  email: string
  name: string | null
  role: string
  banned: boolean
  createdAt: Date
  username: string | null
  published: boolean | null
  subscriptionStatus: 'active' | 'canceled' | 'past_due' | 'revoked' | null
}

type AdminUserRecord = Omit<AdminUserRow, 'createdAt'> & { createdAt: Date | string }

export async function listUsersForAdmin(limit: number): Promise<AdminUserRow[]> {
  const result = await db.execute<AdminUserRecord>(
    sql`SELECT id, email, name, role, banned, created_at AS "createdAt", username, published,
      subscription_status AS "subscriptionStatus"
      FROM ${sql.identifier(ADMIN_USER_LIST)}(${limit})`,
  )
  return result.rows.map((row) => ({ ...row, createdAt: new Date(row.createdAt) }))
}
