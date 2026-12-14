import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

export function AuthCard({
  title,
  subtitle,
  hero = false,
  compact = false,
  children,
}: {
  title?: React.ReactNode;
  subtitle?: string;
  hero?: boolean;
  compact?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="relative w-full">
      <div
        aria-hidden
        className="absolute -inset-3 rounded-[34px] bg-app-bg/55 backdrop-blur-2xl ring-1 ring-white/[0.12] lg:hidden"
        style={{
          boxShadow:
            "0 24px 70px -24px color-mix(in oklab, var(--accent-glow) 45%, transparent), 0 18px 50px -20px rgba(0,0,0,0.6)",
        }}
      />
      <div
        className={cn(
          "relative text-center lg:p-0 lg:text-left",
          compact ? "px-5 py-5" : "px-7 py-9 sm:px-8 sm:py-10"
        )}
      >
        {title && (hero ? title : <Text as="h1" variant="title">{title}</Text>)}
        {subtitle && (
          <Text as="p" variant="caption" className="mt-2">
            {subtitle}
          </Text>
        )}
        {children}
      </div>
    </div>
  );
}
