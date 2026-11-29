import { CONTACT_EMAIL } from '@/lib/site'

export function ContactEmailLink() {
  return (
    <a className="text-accent underline-offset-4 hover:underline" href={`mailto:${CONTACT_EMAIL}`}>
      {CONTACT_EMAIL}
    </a>
  )
}
