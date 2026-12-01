import { sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/node-postgres'
import type { Pool, PoolClient, QueryConfig, QueryResult } from 'pg'

import { pool, type Database, type DbTx } from './index'
import * as schema from './schema'

export const USER_SETTING = 'app.user_id'
const LOCK_TIMEOUT = '10s'

function openStatement(client: PoolClient, userId: string): string {
  const user = client.escapeLiteral(userId)
  return `BEGIN; SELECT set_config('${USER_SETTING}', ${user}, true)`
}

class UserBoundClient {
  constructor(
    private readonly source: Pool,
    private readonly userId: string,
  ) {}

  async query(config: QueryConfig, values?: unknown[]): Promise<QueryResult> {
    const client = await this.source.connect()
    let broken = false
    try {
      await client.query(openStatement(client, this.userId))
      const result = await client.query(config, values)
      await client.query('COMMIT')
      return result
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {
        broken = true
      })
      throw error
    } finally {
      client.release(broken)
    }
  }
}

const userDatabases = new Map<string, Database>()
const USER_DATABASE_CACHE = 64

export function databaseForUser(userId: string): Database {
  const cached = userDatabases.get(userId)
  if (cached) return cached
  if (userDatabases.size >= USER_DATABASE_CACHE) userDatabases.clear()
  const database = drizzle(new UserBoundClient(pool(), userId) as unknown as Pool, { schema })
  userDatabases.set(userId, database)
  return database
}

export async function enterUserContext(tx: DbTx, userId: string): Promise<void> {
  await tx.execute(
    sql`SELECT set_config(${USER_SETTING}, ${userId}, true), set_config('lock_timeout', ${LOCK_TIMEOUT}, true), pg_advisory_xact_lock(hashtext(${userId}))`,
  )
}
