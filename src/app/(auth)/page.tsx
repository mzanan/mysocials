import type { Metadata } from "next";
import { Suspense } from "react";
import { googleAuthEnabled } from "@/lib/auth";
import { AuthForm } from "@/components/auth/AuthForm";
import { AuthErrorToast } from "@/components/auth/AuthErrorToast";

export const metadata: Metadata = {
  title: { absolute: "Livemural | Your whole world, one link" },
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
