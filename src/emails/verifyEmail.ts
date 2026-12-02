import { emailLayout } from "./layout";
import { SITE_NAME } from "@/lib/site";

export function verifyEmail({ url }: { url: string }) {
  return {
    subject: `Verify your email · ${SITE_NAME}`,
    html: emailLayout({
      heading: "Welcome",
      intro: `Confirm your email address to secure your ${SITE_NAME} account.`,
      ctaLabel: "Verify email",
      ctaUrl: url,
      outro:
        "If you didn't create this account, you can safely ignore this email.",
    }),
  };
}
