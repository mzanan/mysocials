import { and, Column, eq, is, type SQL } from 'drizzle-orm'
import type { PgInsertValue, PgUpdateSetSource, SelectedFields } from 'drizzle-orm/pg-core'

import { db, type Database, type DbTx } from './index'
import { ig_connections, import_jobs, links, media, profiles, tabs } from './schema'
import { databaseForUser, enterUserContext } from './userContext'
import { withoutNul } from '@/lib/text'

type Executor = Database | DbTx

export const TENANT_TABLES = [profiles, tabs, media, links, ig_connections, import_jobs] as const

export type TenantTable = (typeof TENANT_TABLES)[number]

export type TenantTableName = 'profiles' | 'tabs' | 'media' | 'links' | 'ig_connections' | 'import_jobs'

type TenantQuery = Pick<Database['query'], TenantTableName>

type OwnedInsert<T extends TenantTable> = Omit<T['$inferInsert'], 'user_id'>

type OwnedSet<T extends TenantTable> = Omit<PgUpdateSetSource<T>, 'user_id'>

const JOIN_METHODS = new Set(['innerJoin', 'leftJoin', 'rightJoin', 'fullJoin', 'crossJoin'])

function owns(table: TenantTable, userId: string): SQL {
  return eq(table.user_id, userId)
}

function ownerColumn(table: unknown): Column | null {
  if (typeof table !== 'object' || table === null) return null
  const column = (table as Record<string, unknown>).user_id
  return is(column, Column) ? column : null
}

function assertNoOwnerChange(set: object) {
  if (Object.hasOwn(set, 'user_id')) {
    throw new Error('A scoped write cannot change user_id')
  }
}

function guarded<B extends object>(builder: B, ownerFilter: (column: Column) => SQL): B {
  return new Proxy(builder, {
    get(target, prop) {
      const value: unknown = Reflect.get(target, prop, target)
      if (prop === '$dynamic') {
        throw new Error('Scoped queries cannot be made dynamic')
      }
      if (typeof value !== 'function') return value
      if (typeof prop === 'string' && JOIN_METHODS.has(prop)) {
        return (table: unknown, on?: SQL) => {
          const column = ownerColumn(table)
          const condition = column ? and(on, ownerFilter(column)) : on
          return guarded(value.call(target, table, condition), ownerFilter)
        }
      }
      if (prop === 'onConflictDoUpdate') {
        return (config: { set: object }) => {
          assertNoOwnerChange(config.set)
          return guarded(value.call(target, config), ownerFilter)
        }
      }
      return (...args: unknown[]) => {
        const result: unknown = value.apply(target, args)
        return result === target ? guarded(target, ownerFilter) : result
      }
    },
  })
}

function withOwner<T extends TenantTable>(values: OwnedInsert<T>, userId: string): PgInsertValue<T> {
  return { ...withoutNul(values), user_id: userId } as PgInsertValue<T>
}

function scopeFor(userId: string, executor: Executor) {
  const scoped = <B extends object>(builder: B) => guarded(builder, (column) => eq(column, userId))
  return {
    userId,
    query: executor.query as TenantQuery,
    owns: (table: TenantTable) => owns(table, userId),
    selectFrom: <T extends TenantTable>(table: T, where?: SQL) =>
      scoped(
        executor
          .select()
          .from<T>(table as never)
          .where(and(owns(table, userId), where)),
      ),
    select: <F extends SelectedFields>(fields: F) => ({
      from: <T extends TenantTable>(table: T, where?: SQL) =>
        scoped(
          executor
            .select(fields)
            .from<T>(table as never)
            .where(and(owns(table, userId), where)),
        ),
    }),
    insert: <T extends TenantTable>(table: T, values: OwnedInsert<T> | OwnedInsert<T>[]) => {
      const query = executor.insert(table)
      return scoped(
        Array.isArray(values)
          ? query.values(values.map((value) => withOwner(value, userId)))
          : query.values(withOwner(values, userId)),
      )
    },
    update: <T extends TenantTable>(table: T, set: OwnedSet<T>, where?: SQL) => {
      assertNoOwnerChange(set)
      return scoped(
        executor
          .update(table)
          .set(withoutNul(set) as PgUpdateSetSource<T>)
          .where(and(owns(table, userId), where)),
      )
    },
    delete: <T extends TenantTable>(table: T, where?: SQL) =>
      scoped(executor.delete(table).where(and(owns(table, userId), where))),
  }
}

export type UserScope = ReturnType<typeof scopeFor> & {
  transaction: <R>(run: (scope: UserScope) => Promise<R>) => Promise<R>
  atomic: <R>(run: (scope: UserScope) => Promise<R>) => Promise<R>
}

function buildScope(userId: string, executor: Executor, inTransaction: boolean): UserScope {
  const scope: UserScope = {
    ...scopeFor(userId, executor),
    transaction: (run) =>
      inTransaction
        ? executor.transaction((tx) => run(buildScope(userId, tx, true)))
        : db.transaction(async (tx) => {
            await enterUserContext(tx, userId)
            return run(buildScope(userId, tx, true))
          }),
    atomic: (run) => (inTransaction ? run(scope) : scope.transaction(run)),
  }
  return scope
}

export function forUser(userId: string): UserScope {
  if (!userId) throw new Error('forUser requires a user id')
  return buildScope(userId, databaseForUser(userId), false)
}
