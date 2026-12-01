import { sql } from 'drizzle-orm'

import { db, type Database } from './index'

type RoleFacts = {
  is_super: boolean
  bypasses_rls: boolean
  in_neon_superuser: boolean
  owned_tables: number
  private_rows: number
}

export async function runtimeRoleProblems(executor: Database = db): Promise<string[]> {
  const result = await executor.execute<RoleFacts>(sql`
    SELECT
      r.rolsuper AS is_super,
      r.rolbypassrls AS bypasses_rls,
      EXISTS (
        SELECT 1 FROM pg_roles n
        WHERE n.rolname = 'neon_superuser'
          AND pg_has_role(current_user, n.oid, 'MEMBER')
      ) AS in_neon_superuser,
      (
        SELECT count(*)::int FROM pg_tables t
        WHERE t.schemaname = 'public'
          AND pg_has_role(current_user, t.tableowner, 'USAGE')
      ) AS owned_tables,
      (
        (SELECT count(*) FROM profiles WHERE NOT published)
        + (SELECT count(*) FROM ig_connections)
        + (SELECT count(*) FROM import_jobs)
      )::int AS private_rows
    FROM pg_roles r
    WHERE r.rolname = current_user`)
  const facts = result.rows[0]
  if (!facts) return ['current role not found']
  return [
    facts.is_super && 'role is a superuser',
    facts.bypasses_rls && 'role bypasses row level security',
    facts.in_neon_superuser && 'role is a member of neon_superuser',
    facts.owned_tables > 0 && `role owns ${facts.owned_tables} tables`,
    facts.private_rows > 0 && 'a query without a user sees private rows',
  ].filter((problem): problem is string => typeof problem === 'string')
}

export async function assertRuntimeRoleIsolated(): Promise<void> {
  const problems = await runtimeRoleProblems().catch((error: unknown) => {
    console.error('Database role check could not run', error)
    return []
  })
  if (problems.length > 0) {
    throw new Error(`Database role is not isolated: ${problems.join('; ')}`)
  }
}
