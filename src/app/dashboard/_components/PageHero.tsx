"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SettingRow } from "@/components/ui/SettingRow";
import { Switch } from "@/components/ui/switch";
import { Text } from "@/components/ui/text";
import { PLAN_LIMITS, PRO_PRICE } from "@/lib/plan/limits";
import { SITE_NAME } from "@/lib/site";
import { cn } from "@/lib/utils";
import type { DashboardData } from "@/types/dashboard";
import { usePageHero } from "./usePageHero";

export function PageHero({
  data,
  billingEnabled,
}: {
  data: DashboardData;
  billingEnabled: boolean;
}) {
  const hero = usePageHero(data, billingEnabled);

  return (
    <Card className="p-5 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <Badge>
              <span
                aria-hidden
                className={cn(
                  "size-1.5 rounded-full",
                  hero.published ? "bg-success" : "bg-fg-faint",
                )}
              />
              {hero.published ? "Live" : "Draft"}
            </Badge>
            <Text
              as="h1"
              variant="display"
              className="mt-4 truncate text-[length:clamp(2.2rem,7vw,3.4rem)]! leading-none!"
            >
              <span className="text-accent">/</span>
              {data.username}
            </Text>
            <Text variant="caption" className="mt-3">
              {hero.published
                ? "Your page is live. Share the link anywhere."
                : "Only you can see this page until you publish it."}
            </Text>
            {hero.error && (
              <Text variant="error" className="mt-2">{hero.error}</Text>
            )}
          </div>
          <div className="flex shrink-0 gap-2">
            {hero.published ? (
              <Button asChild variant="secondary" size="lg" className="flex-1 sm:flex-none">
                <Link href={`/${data.username}`} target="_blank">
                  View page <ArrowUpRight />
                </Link>
              </Button>
            ) : (
              <Button asChild variant="secondary" size="lg" className="flex-1 sm:flex-none lg:hidden">
                <Link href="/preview" target="_blank">
                  Preview <ArrowUpRight />
                </Link>
              </Button>
            )}
            <Button
              variant="primary"
              size="lg"
              onClick={hero.togglePublished}
              disabled={hero.pending}
              className="flex-1 sm:flex-none"
            >
              {hero.published ? "Unpublish" : "Publish page"}
            </Button>
          </div>
        </div>

        <div className="border-hairline-subtle mt-6 flex flex-col gap-3 border-t pt-6">
          {hero.showUpgrade && (
            <SettingRow
              title={`Remove ${SITE_NAME} branding`}
              description={`Pro hides the ${SITE_NAME} badge and footer and raises your limits to ${PLAN_LIMITS.pro.images} photos and ${PLAN_LIMITS.pro.videos} videos.`}
              control={
                <Button
                  variant="primary"
                  size="sm"
                  onClick={hero.checkout}
                  disabled={hero.checkoutLoading}
                  className="shrink-0"
                >
                  {hero.checkoutLoading ? <Spinner className="size-4" /> : `Go Pro, ${PRO_PRICE}`}
                </Button>
              }
            />
          )}
          <SettingRow
            title="Hide from search engines"
            description="Your page still works for anyone with the link, but Google and other search engines won't list it."
            control={
              <Switch
                checked={hero.hideFromSearch}
                onCheckedChange={hero.toggleHideFromSearch}
                disabled={hero.pending}
              />
            }
          />
        </div>
      </Card>
  );
}
