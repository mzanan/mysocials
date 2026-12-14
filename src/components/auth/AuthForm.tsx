"use client";

import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";
import { AuthCard } from "./AuthCard";
import { AuthSubmit } from "./AuthSubmit";
import { useAuthForm } from "./useAuthForm";
import { useLandingIntro } from "./useLandingIntro";
import { EmailStep } from "./EmailStep";

export function AuthForm({
  googleEnabled = false,
}: {
  googleEnabled?: boolean;
}) {
  const f = useAuthForm();
  const intro = useLandingIntro();

  if (f.step === "email") {
    return <EmailStep form={f} googleEnabled={googleEnabled} intro={intro} />;
  }

  const isSignup = f.mode === "signup";

  return (
    <AuthCard
      title={isSignup ? "Create your page" : "Welcome back"}
      subtitle={f.email}
    >
      <form
        onSubmit={f.submitPassword}
        noValidate
        className="mt-7 flex flex-col gap-3"
      >
        {isSignup && (
          <Input
            type="text"
            autoComplete="name"
            placeholder="Display name"
            value={f.name}
            onChange={(e) => f.setName(e.target.value)}
            className="h-11 px-4"
          />
        )}
        <div className="flex flex-col gap-1.5">
          <Input
            type="password"
            autoFocus
            autoComplete={isSignup ? "new-password" : "current-password"}
            placeholder="Password"
            value={f.password}
            onChange={(e) => f.setPassword(e.target.value)}
            aria-invalid={!!f.passwordError}
            className={cn(
              "h-11 px-4",
              f.passwordError && "border-danger-strong focus:border-danger-strong"
            )}
          />
          {f.passwordError && (
            <Text variant="fieldError">{f.passwordError}</Text>
          )}
        </div>

        {!isSignup && (
          <Link
            href="/forgot-password"
            className="-mt-1 self-end text-xs text-fg-subtle underline-offset-4 hover:text-fg-muted hover:underline"
          >
            Forgot password?
          </Link>
        )}

        {f.error && <Text variant="error">{f.error}</Text>}

        <AuthSubmit disabled={f.loading}>
          {f.loading ? "…" : isSignup ? "Create account" : "Sign in"}
        </AuthSubmit>
      </form>

      <Button
        type="button"
        variant="ghost"
        onClick={f.useDifferentEmail}
        className="mt-6 w-full text-fg-subtle hover:text-fg-muted"
      >
        ← Use a different email
      </Button>
    </AuthCard>
  );
}
