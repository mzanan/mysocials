import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { byPosition } from "@/lib/db/order";
import { forUser } from "@/lib/db/scope";
import { ig_connections, profiles } from "@/lib/db/schema";
import { importEnabled, igMode } from "@/lib/ig";
import { billingEnabled, planFor } from "@/lib/subscription";
import { syncSubscriptionFromPolar } from "@/lib/polar";
import { agentEnabled } from "@/lib/agent/planner";
import { toDashMedia } from "@/lib/media/toDashMedia";
import { DashboardEditor } from "./_components/DashboardEditor";
import type { DashboardData } from "@/types/dashboard";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/");

  const justCheckedOut = (await searchParams).checkout === "success";
  if (justCheckedOut) {
    await syncSubscriptionFromPolar(session.user.id, {
      downgrade: false,
      publishOnActivate: true,
    });
  }

  const profile = await forUser(session.user.id).query.profiles.findFirst({
    where: eq(profiles.user_id, session.user.id),
    with: {
      tabs: {
        orderBy: byPosition,
        with: { media: { orderBy: byPosition } },
      },
      links: { orderBy: byPosition },
    },
  });
  if (!profile) redirect("/");

  const igConn = importEnabled()
    ? await forUser(session.user.id).query.ig_connections.findFirst({
        where: eq(ig_connections.user_id, session.user.id),
      })
    : null;

  const data: DashboardData = {
    username: profile.username,
    displayName: profile.display_name,
    bio: profile.bio,
    accent: profile.accent,
    theme: profile.theme,
    avatarUrl: profile.avatar_url,
    published: profile.published,
    hideFromSearch: profile.hide_from_search,
    subscriptionStatus: profile.subscription_status,
    plan: planFor(profile),
    instagramConnected: Boolean(igConn),
    instagramUsername: igConn?.username ?? null,
    tabs: profile.tabs.map((t) => ({
      id: t.id,
      label: t.label,
      type: t.type,
      media: t.media.map(toDashMedia),
    })),
    links: profile.links.map((l) => ({
      id: l.id,
      tabId: l.tab_id,
      network: l.network,
      handle: l.handle,
      title: l.title,
      url: l.url,
      icon: l.icon,
    })),
  };

  return (
    <DashboardEditor
      data={data}
      billingEnabled={billingEnabled()}
      instagramEnabled={importEnabled()}
      igUsesUsername={igMode() === "apify"}
      agentEnabled={agentEnabled}
      justCheckedOut={justCheckedOut}
    />
  );
}
