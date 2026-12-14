"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { DisplayTitle } from "@/components/ui/DisplayTitle";
import { Input } from "@/components/ui/input";
import { toast } from "@/lib/toast";
import { Text } from "@/components/ui/text";
import { AuthCard } from "./AuthCard";
import { AuthSubmit } from "./AuthSubmit";

export function ResetPasswordForm() {
  const router = useRouter();
  const token = useSearchParams().get("token");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }
    if (!token) {
      setError("Invalid or missing reset token");
      return;
    }
    setLoading(true);
    const { error } = await authClient.resetPassword({
      newPassword: password,
      token,
    });
    setLoading(false);
    if (error) {
      setError(error.message ?? "Could not reset password");
      return;
    }
    toast.success("Password updated. Sign in with your new password");
    router.push("/");
  }

  return (
    <AuthCard
      hero
      title={<DisplayTitle lead="Set a new" accent="password." size="md" />}
      subtitle="Choose a strong password you don’t use elsewhere"
    >
      {token ? (
        <form onSubmit={handleSubmit} className="mt-7 flex flex-col gap-3">
          <Input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            placeholder="New password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-11 px-4"
          />
          <Input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            placeholder="Confirm new password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="h-11 px-4"
          />
          {error && <Text variant="error">{error}</Text>}
          <AuthSubmit disabled={loading}>
            {loading ? "…" : "Update password"}
          </AuthSubmit>
        </form>
      ) : (
        <Text variant="error" className="mt-7 text-center">
          This reset link is invalid or has expired.
        </Text>
      )}

      <p className="mt-6 text-center text-sm text-fg-subtle">
        <Link
          href="/"
          className="text-fg-muted underline-offset-4 hover:underline"
        >
          Back to sign in
        </Link>
      </p>
    </AuthCard>
  );
}
