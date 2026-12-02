import { emailLayout } from "./layout";
import { SITE_NAME } from "@/lib/site";

export function resetPassword({ url }: { url: string }) {
  return {
    subject: `Reset your password · ${SITE_NAME}`,
    html: emailLayout({
      heading: "Reset your password",
      intro: `We received a request to reset your ${SITE_NAME} password. This link expires in 1 hour.`,
      ctaLabel: "Reset password",
      ctaUrl: url,
      outro:
        "If you didn't request this, you can safely ignore this email — your password stays the same.",
    }),
  };
}
