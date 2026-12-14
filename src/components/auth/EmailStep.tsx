"use client";

import Link from "next/link";
import { LazyMotion, domAnimation, m } from "motion/react";
import { Check, Sparkles } from "lucide-react";
import { PRO_PRICE } from "@/lib/plan/limits";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";
import { useMeasuredHeight } from "@/hooks/useMeasuredHeight";
import { GoogleSignInButton } from "./GoogleSignInButton";
import { AuthCard } from "./AuthCard";
import { AuthSubmit } from "./AuthSubmit";
import { HeroHeadline } from "./HeroHeadline";
import type { useAuthForm } from "./useAuthForm";
import type { IntroPhase } from "./useLandingIntro";

export function EmailStep({
  form: f,
  googleEnabled,
  phase,
}: {
  form: ReturnType<typeof useAuthForm>;
  googleEnabled: boolean;
  phase: IntroPhase;
}) {
  const { ref: contentRef, height: contentHeight } =
    useMeasuredHeight<HTMLDivElement>();

  return (
    <AuthCard compact>
      <LazyMotion features={domAnimation}>
        <m.div
          className="max-lg:overflow-hidden"
          animate={contentHeight === null ? undefined : { height: contentHeight }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <div ref={contentRef}>
            <div
              className={cn(
                "transition-[opacity,scale] duration-300",
                phase === "leaving" && "max-lg:scale-95 max-lg:opacity-0",
                phase === "login" && "max-lg:hidden"
              )}
            >
              <HeroHeadline />
            </div>

            <div
              className={cn(
                "flex flex-col gap-4 lg:mt-6 lg:gap-5",
                phase === "login"
                  ? "transition-[opacity,scale] duration-500 max-lg:starting:scale-95 max-lg:starting:opacity-0"
                  : "max-lg:hidden"
              )}
            >
              <div className="flex flex-col items-center gap-2 max-lg:order-1 lg:items-start">
                <div className="flex items-center gap-2.5">
                  <Badge variant="accent">
                    <Check className="size-3.5" />
                    Free to publish
                  </Badge>
                  <Badge variant="accent">
                    <Sparkles className="size-3.5" />
                    Pro {PRO_PRICE}
                  </Badge>
                </div>
                <Text variant="caption" className="max-lg:hidden lg:text-left">
                  Build and publish your page for free. Go Pro to remove the branding.
                </Text>
              </div>

              <div className="flex flex-col gap-4 lg:gap-5">
                {googleEnabled && (
                  <>
                    <GoogleSignInButton label="Continue with Google" />
                    <div className="flex items-center gap-3 text-xs text-fg-subtle">
                      <span className="h-px flex-1 bg-hairline-strong" />
                      or
                      <span className="h-px flex-1 bg-hairline-strong" />
                    </div>
                  </>
                )}

                <form
                  onSubmit={f.continueWithEmail}
                  noValidate
                  className="flex flex-col gap-3"
                >
                  <div className="flex flex-col gap-1.5">
                    <Input
                      type="email"
                      autoComplete="email"
                      placeholder="Email"
                      value={f.email}
                      onChange={(e) => f.setEmail(e.target.value)}
                      aria-invalid={!!f.emailError}
                      className={cn(
                        "h-11 px-4",
                        f.emailError && "border-danger-strong focus:border-danger-strong"
                      )}
                    />
                    {f.emailError && (
                      <p className="text-xs text-danger">{f.emailError}</p>
                    )}
                  </div>

                  {f.error && <p className="text-sm text-danger">{f.error}</p>}

                  <AuthSubmit disabled={f.loading}>
                    {f.loading ? "…" : "Continue"}
                  </AuthSubmit>
                </form>
              </div>

              <Text variant="caption" className="text-center max-lg:order-2 lg:text-left">
                By continuing, you agree to our{" "}
                <Link href="/terms" className="underline-offset-4 hover:underline">
                  Terms
                </Link>{" "}
                and{" "}
                <Link href="/privacy" className="underline-offset-4 hover:underline">
                  Privacy Policy
                </Link>
                .
              </Text>
            </div>
          </div>
        </m.div>
      </LazyMotion>
    </AuthCard>
  );
}
