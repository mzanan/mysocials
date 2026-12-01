import { mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import EmbeddedPostgres from 'embedded-postgres'
import { Pool } from 'pg'

const OWNER = 'postgres'
const APP = 'app_test'
const DATABASE = 'livemural_test'

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer()
    server.once('error', reject)
    server.listen(0, () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      server.close(() => resolve(port))
    })
  })
}

export default async function setup() {
  const dir = mkdtempSync(join(tmpdir(), 'livemural-pg-'))
  const port = await freePort()
  const server = new EmbeddedPostgres({
    databaseDir: dir,
    user: OWNER,
    password: OWNER,
    port,
    persistent: false,
    onLog: () => {},
  })
  await server.initialise()
  await server.start()
  await server.createDatabase(DATABASE)

  const ownerUrl = `postgres://${OWNER}:${OWNER}@localhost:${port}/${DATABASE}`
  const owner = new Pool({ connectionString: ownerUrl })
  await migrate(drizzle(owner), { migrationsFolder: 'drizzle/postgres' })
  await owner.query(
    `CREATE ROLE ${APP} LOGIN PASSWORD '${APP}' IN ROLE app_rw`,
  )
  await owner.end()

  process.env.DATABASE_URL_OWNER = ownerUrl
  process.env.DATABASE_URL = `postgres://${APP}:${APP}@localhost:${port}/${DATABASE}`

  return async () => {
    await server.stop()
    rmSync(dir, { recursive: true, force: true })
  }
}
