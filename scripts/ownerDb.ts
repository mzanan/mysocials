import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'

import * as schema from '../src/lib/db/schema'

type OwnerDatabase = ReturnType<typeof drizzle<typeof schema>>

let cached: OwnerDatabase | null = null

function connect(): OwnerDatabase {
  const connectionString = process.env.DATABASE_URL_OWNER
  if (!connectionString) throw new Error('DATABASE_URL_OWNER is not set')
  return drizzle(new Pool({ connectionString }), { schema })
}

export const db = new Proxy({} as OwnerDatabase, {
  get(_, prop) {
    if (!cached) cached = connect()
    return (cached as unknown as Record<string | symbol, unknown>)[prop]
  },
})

export { schema }
