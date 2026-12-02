import type { Metadata } from "next";
import { Suspense } from "react";
import { googleAuthEnabled } from "@/lib/auth";
import { AuthForm } from "@/components/auth/AuthForm";
import { AuthErrorToast } from "@/components/auth/AuthErrorToast";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: `${SITE_NAME} | Your whole world, one link` },
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return (
    <>
      <Suspense fallback={null}>
        <AuthErrorToast />
      </Suspense>
      <AuthForm googleEnabled={googleAuthEnabled} />
    </>
  );
}
