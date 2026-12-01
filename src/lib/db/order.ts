import { asc, type AnyColumn } from 'drizzle-orm'

type Positioned = { position: AnyColumn; created_at: AnyColumn; id: AnyColumn }

export function byPosition(table: Positioned) {
  return [asc(table.position), asc(table.created_at), asc(table.id)]
}
