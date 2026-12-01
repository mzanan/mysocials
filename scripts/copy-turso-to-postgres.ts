import { createClient, type Client, type InValue } from '@libsql/client'
import { config } from 'dotenv'
import { getTableColumns, getTableName, is, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/node-postgres'
import { PgTable } from 'drizzle-orm/pg-core'
import { Pool } from 'pg'

import * as schema from '../src/lib/db/schema'

config({ path: '.env.local' })
config()

const apply = process.argv.includes('--apply')
const replace = process.argv.includes('--replace')

const SKIPPED = new Set(['verification', 'rate_limits'])
const ORDER = [
  'user',
  'session',
  'account',
  'profiles',
  'tabs',
  'media',
  'links',
  'ig_connections',
  'import_jobs',
]
const OWNED = ['profiles', 'tabs', 'media', 'links', 'ig_connections', 'import_jobs']
const INSERT_BATCH = 200
const SOURCE_FILTER: Record<string, string> = {
  session: 'WHERE "userId" IN (SELECT id FROM "user")',
}

type Row = Record<string, unknown>

class CopyRejected extends Error {}
class DryRunDone extends Error {}

function chunk<T>(items: T[], size: number): T[][] {
  const batches: T[][] = []
  for (let i = 0; i < items.length; i += size) batches.push(items.slice(i, i + size))
  return batches
}

function tablesInOrder(): PgTable[] {
  const all: unknown[] = Object.values(schema)
  const byName = new Map(
    all.filter((value): value is PgTable => is(value, PgTable)).map((table) => [getTableName(table), table]),
  )
  const unknown = [...byName.keys()].filter((name) => !ORDER.includes(name) && !SKIPPED.has(name))
  if (unknown.length > 0) {
    throw new Error(`Tables missing from the copy order: ${unknown.join(', ')}`)
  }
  return ORDER.flatMap((name) => {
    const table = byName.get(name)
    return table ? [table] : []
  })
}

function convert(columnType: string, value: unknown): unknown {
  if (value === null || value === undefined) return null
  switch (columnType) {
    case 'PgBoolean':
      return value === true || Number(value) === 1
    case 'PgTimestamp':
      return new Date(Number(value))
    case 'PgBigInt53':
    case 'PgInteger':
      return Number(value)
    case 'PgText':
      return typeof value === 'string' ? value.replace(/\u0000/g, '') : String(value)
    default:
      return value
  }
}

async function tabOwners(source: Client): Promise<Map<string, string>> {
  const result = await source.execute('SELECT id, user_id FROM tabs')
  return new Map(result.rows.map((row) => [String(row.id), String(row.user_id)]))
}

async function sourceRows(source: Client, table: PgTable, owners: Map<string, string>): Promise<Row[]> {
  const name = getTableName(table)
  const columns = getTableColumns(table)
  const result = await source.execute(`SELECT * FROM "${name}" ${SOURCE_FILTER[name] ?? ''}`)
  return result.rows.map((raw) => {
    const row: Row = {}
    for (const [key, column] of Object.entries(columns)) {
      if (name === 'media' && column.name === 'user_id') {
        row[key] = owners.get(String(raw.tab_id)) ?? null
        continue
      }
      row[key] = convert(column.columnType, raw[column.name] as InValue)
    }
    return row
  })
}

async function sourceCounts(source: Client, tables: PgTable[]) {
  const counts = new Map<string, number>()
  for (const table of tables) {
    const name = getTableName(table)
    const result = await source.execute(`SELECT count(*) AS n FROM "${name}" ${SOURCE_FILTER[name] ?? ''}`)
    counts.set(name, Number(result.rows[0]?.n ?? 0))
  }
  return counts
}

async function reportSkipped(source: Client) {
  for (const [name, filter] of Object.entries(SOURCE_FILTER)) {
    const all = await source.execute(`SELECT count(*) AS n FROM "${name}"`)
    const kept = await source.execute(`SELECT count(*) AS n FROM "${name}" ${filter}`)
    const skipped = Number(all.rows[0]?.n ?? 0) - Number(kept.rows[0]?.n ?? 0)
    if (skipped > 0) console.log(`${name}: skipping ${skipped} rows whose user no longer exists`)
  }
}

const SOURCE_PER_USER: Record<string, string> = {
  media: 'SELECT t.user_id AS user_id, count(*) AS n FROM media m JOIN tabs t ON t.id = m.tab_id GROUP BY t.user_id',
}

function perUserQuery(name: string): string {
  return SOURCE_PER_USER[name] ?? `SELECT user_id, count(*) AS n FROM "${name}" GROUP BY user_id`
}

function countMap(rows: Array<Record<string, unknown>>): Map<string, number> {
  return new Map(rows.map((row) => [String(row.user_id), Number(row.n)]))
}

async function main() {
  const source = createClient({
    url: process.env.TURSO_DATABASE_URL!,
    authToken: process.env.TURSO_AUTH_TOKEN,
  })
  const targetPool = new Pool({ connectionString: process.env.DATABASE_URL_OWNER })
  const target = drizzle(targetPool)
  const existing = await target.execute<{ n: number }>(sql`SELECT count(*)::int AS n FROM "user"`)
  if ((existing.rows[0]?.n ?? 0) > 0 && !replace) {
    await targetPool.end()
    throw new Error('Target database already has users; pass --replace to overwrite it')
  }
  const tables = tablesInOrder()
  await reportSkipped(source)
  const before = await sourceCounts(source, tables)
  const owners = await tabOwners(source)
  const sourcePerUser = new Map<string, Map<string, number>>()
  for (const name of OWNED) {
    sourcePerUser.set(
      name,
      countMap((await source.execute(perUserQuery(name))).rows as unknown as Array<Record<string, unknown>>),
    )
  }

  try {
    await target.transaction(async (tx) => {
      const names = tables.map((table) => `"${getTableName(table)}"`).join(', ')
      await tx.execute(sql.raw(`TRUNCATE ${names} CASCADE`))
      for (const table of tables) {
        const rows = await sourceRows(source, table, owners)
        for (const batch of chunk(rows, INSERT_BATCH)) {
          await tx.insert(table).values(batch)
        }
        console.log(`${getTableName(table)}: ${rows.length}`)
      }

      const problems: string[] = []
      for (const table of tables) {
        const name = getTableName(table)
        const result = await tx.execute<{ n: number }>(sql.raw(`SELECT count(*)::int AS n FROM "${name}"`))
        const copied = result.rows[0]?.n ?? 0
        if (copied !== before.get(name)) {
          problems.push(`${name}: ${before.get(name)} in Turso, ${copied} copied`)
        }
      }
      for (const name of OWNED) {
        const copied = countMap(
          (await tx.execute(sql.raw(`SELECT user_id, count(*)::int AS n FROM "${name}" GROUP BY user_id`)))
            .rows as Array<Record<string, unknown>>,
        )
        const expected = sourcePerUser.get(name) ?? new Map()
        for (const user of new Set([...expected.keys(), ...copied.keys()])) {
          if (expected.get(user) !== copied.get(user)) {
            problems.push(`${name} for ${user}: ${expected.get(user)} in Turso, ${copied.get(user)} copied`)
          }
        }
      }
      const after = await sourceCounts(source, tables)
      for (const [name, total] of after) {
        if (total !== before.get(name)) {
          problems.push(`${name} changed in Turso during the copy`)
        }
      }

      if (problems.length > 0) {
        throw new CopyRejected(problems.join('\n'))
      }
      console.log('every table count and every per-user count matches')
      if (!apply) throw new DryRunDone()
    })
    console.log('COPY_COMMITTED')
  } catch (error) {
    if (error instanceof DryRunDone) {
      console.log('COPY_DRY_RUN_OK (rolled back)')
    } else if (error instanceof CopyRejected) {
      console.log(error.message)
      console.log('COPY_FAILED (rolled back)')
      process.exitCode = 1
    } else {
      throw error
    }
  } finally {
    source.close()
    await targetPool.end()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
