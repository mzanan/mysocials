import type { Metadata } from 'next'
import { ContactEmailLink } from '@/components/legal/ContactEmailLink'
import { LegalPage, LegalSection } from '@/components/legal/LegalPage'
import { isDeletionCode } from '@/lib/ig/deletionCode'

export const metadata: Metadata = {
  title: 'Data Deletion',
  description: 'How to delete your data from Livemural.',
}

export default async function DataDeletionPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>
}) {
  const { code } = await searchParams
  return (
    <LegalPage title="Data Deletion" updated="June 15, 2026">
      {isDeletionCode(code) && (
        <LegalSection id="status" title="Your deletion request">
          <p>
            Request <span className="font-mono text-fg">{code}</span> is complete. We removed your
            Instagram connection: the access token, your Instagram ID and username, and any import in
            progress. Photos you imported stay on your page as your own content; you can delete them from
            your dashboard, or email <ContactEmailLink /> to delete your whole account.
          </p>
        </LegalSection>
      )}
      <p>You can remove your data from Livemural at any time. Here is how.</p>

      <LegalSection title="Delete specific content">
        <p>
          From your dashboard you can delete any photo, video or link, and unpublish your page so it is
          no longer public.
        </p>
      </LegalSection>

      <LegalSection title="Disconnect Instagram">
        <p>
          Disconnecting Instagram removes the access token we stored. You can also revoke access from
          Instagram under Settings, Apps and websites.
        </p>
      </LegalSection>

      <LegalSection title="Delete your account">
        <p>
          To delete your entire account and all associated data, email{' '}
          <ContactEmailLink />{' '}
          from your account email. We remove your profile, uploaded media and any stored Instagram token
          within 30 days.
        </p>
      </LegalSection>
    </LegalPage>
  )
}
