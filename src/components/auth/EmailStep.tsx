"use client";

import Link from "next/link";
import { LazyMotion, MotionConfig, domAnimation, m } from "motion/react";
import { Check, Sparkles } from "lucide-react";
import { PRO_PRICE } from "@/lib/plan/limits";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";
import { EASE_OUT_SOFT } from "@/lib/motion";
import { INTRO_GROW_MS, INTRO_LEAVE_MS } from "@/lib/landingIntro";
import { useMeasuredHeight } from "@/hooks/useMeasuredHeight";
import { GoogleSignInButton } from "./GoogleSignInButton";
import { AuthCard } from "./AuthCard";
import { AuthSubmit } from "./AuthSubmit";
import { HeroHeadline } from "./HeroHeadline";
import type { useAuthForm } from "./useAuthForm";
import type { useLandingIntro } from "./useLandingIntro";

export function EmailStep({
  form: f,
  googleEnabled,
  intro,
}: {
  form: ReturnType<typeof useAuthForm>;
  googleEnabled: boolean;
  intro: ReturnType<typeof useLandingIntro>;
}) {
  const { ref: contentRef, height: contentHeight } =
    useMeasuredHeight<HTMLDivElement>();

  return (
    <AuthCard compact>
      <LazyMotion features={domAnimation}>
        <MotionConfig reducedMotion="user">
          <m.div
            className={cn(
              "lg:h-auto!",
              !intro.settled && "max-lg:overflow-hidden"
            )}
            initial={false}
            animate={{
              height:
                intro.settled || contentHeight === null
                  ? "auto"
                  : contentHeight,
            }}
            transition={{ duration: INTRO_GROW_MS / 1000, ease: EASE_OUT_SOFT }}
          >
            <div ref={contentRef}>
              <div
                className={cn(
                  "transition-[opacity,scale] motion-reduce:transition-none",
                  intro.headlineLeaving && "max-lg:scale-95 max-lg:opacity-0",
                  intro.headlineHidden && "max-lg:sr-only"
                )}
                style={{ transitionDuration: `${INTRO_LEAVE_MS}ms` }}
              >
                <HeroHeadline />
              </div>

              <div
                className={cn(
                  "flex flex-col gap-4 lg:mt-6 lg:gap-5",
                  intro.loginShown
                    ? "transition-[opacity,scale] motion-reduce:transition-none max-lg:starting:scale-95 max-lg:starting:opacity-0"
                    : "max-lg:hidden"
                )}
                style={{ transitionDuration: `${INTRO_GROW_MS}ms` }}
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
                  <Text
                    variant="caption"
                    className="max-lg:hidden lg:text-left"
                  >
                    Build and publish your page for free. Go Pro to remove the
                    branding.
                  </Text>
                </div>

                <div className="flex flex-col gap-4 lg:gap-5">
                  {googleEnabled && (
                    <>
                      <GoogleSignInButton label="Continue with Google" />
                      <div className="text-fg-subtle flex items-center gap-3 text-xs">
                        <span className="bg-hairline-strong h-px flex-1" />
                        or
                        <span className="bg-hairline-strong h-px flex-1" />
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
                          f.emailError &&
                            "border-danger-strong focus:border-danger-strong"
                        )}
                      />
                      {f.emailError && (
                        <Text variant="fieldError">{f.emailError}</Text>
                      )}
                    </div>

                    {f.error && <Text variant="error">{f.error}</Text>}

                    <AuthSubmit disabled={f.loading}>
                      {f.loading ? "…" : "Continue"}
                    </AuthSubmit>
                  </form>
                </div>

                <Text
                  variant="caption"
                  className="text-center max-lg:order-2 lg:text-left"
                >
                  By continuing, you agree to our{" "}
                  <Link
                    href="/terms"
                    className="underline-offset-4 hover:underline"
                  >
                    Terms
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/privacy"
                    className="underline-offset-4 hover:underline"
                  >
                    Privacy Policy
                  </Link>
                  .
                </Text>
              </div>
            </div>
          </m.div>
        </MotionConfig>
      </LazyMotion>
    </AuthCard>
  );
}
