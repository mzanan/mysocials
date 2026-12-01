import { config } from 'dotenv'
import { Client } from 'pg'

config({ path: '.env.local' })
config()

const ROLE_NAME = /^[a-z_][a-z0-9_]*$/

async function main() {
  const name = process.env.APP_ROLE_NAME
  const password = process.env.APP_ROLE_PASSWORD
  if (!name || !ROLE_NAME.test(name) || !password) {
    console.error(
      'usage: APP_ROLE_NAME=<name> APP_ROLE_PASSWORD=<secret> tsx scripts/create-app-role.ts',
    )
    process.exitCode = 2
    return
  }
  const client = new Client({ connectionString: process.env.DATABASE_URL_OWNER })
  await client.connect()
  try {
    const exists = await client.query('SELECT 1 FROM pg_roles WHERE rolname = $1', [name])
    const secret = client.escapeLiteral(password)
    const statement =
      exists.rowCount === 0
        ? `CREATE ROLE ${name} LOGIN PASSWORD ${secret} NOSUPERUSER NOBYPASSRLS IN ROLE app_rw`
        : `ALTER ROLE ${name} LOGIN PASSWORD ${secret} NOSUPERUSER NOBYPASSRLS`
    await client.query(statement)
    if (exists.rowCount !== 0) await client.query(`GRANT app_rw TO ${name}`)
    console.log(`role ${name} ready as a member of app_rw`)
  } finally {
    await client.end()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
