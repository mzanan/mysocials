import { attachDatabasePool } from '@vercel/functions'
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'

import * as schema from './schema'

export type Database = ReturnType<typeof drizzle<typeof schema>>

const POOL_MAX = 5
const POOL_IDLE_MS = 5_000
const POOL_WAIT_MS = 10_000

let cachedPool: Pool | null = null
let cachedDb: Database | null = null

export function pool(): Pool {
  if (!cachedPool) {
    const connectionString = process.env.DATABASE_URL
    if (!connectionString) {
      throw new Error('DATABASE_URL is not set')
    }
    cachedPool = new Pool({
      connectionString,
      max: POOL_MAX,
      idleTimeoutMillis: POOL_IDLE_MS,
      connectionTimeoutMillis: POOL_WAIT_MS,
    })
    attachDatabasePool(cachedPool)
  }
  return cachedPool
}

export const db = new Proxy({} as Database, {
  get(_, prop) {
    if (!cachedDb) cachedDb = drizzle(pool(), { schema })
    return (cachedDb as unknown as Record<string | symbol, unknown>)[prop]
  },
})

export type DbTx = Parameters<Parameters<Database['transaction']>[0]>[0]

export { schema }
