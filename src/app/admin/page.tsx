import { listUsersForAdmin } from '@/lib/db/crossUser'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { DisplayTitle } from '@/components/ui/DisplayTitle'
import { UserRow } from './_components/UserRow'
import { requireAdmin } from './_helpers'

export const dynamic = 'force-dynamic'

const ADMIN_LIST_LIMIT = 200

export default async function AdminPage() {
  await requireAdmin()
  const rows = await listUsersForAdmin(ADMIN_LIST_LIMIT)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-start gap-4">
        <Badge>{rows.length} total</Badge>
        <DisplayTitle lead="Users" size="md" />
      </div>

      <Card padded={false} className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface text-xs uppercase tracking-wide text-fg-subtle">
              <tr>
                <th className="px-4 py-3 font-medium">User</th>
                <th className="hidden px-4 py-3 font-medium sm:table-cell">Page</th>
                <th className="hidden px-4 py-3 font-medium md:table-cell">Subscription</th>
                <th className="hidden px-4 py-3 font-medium md:table-cell">Role</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {rows.map((r) => (
                <UserRow key={r.id} user={r} />
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
