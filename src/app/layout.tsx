import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ImpersonationBanner } from "@/components/account/ImpersonationBanner";
import { SITE_URL } from "@/lib/site";
import { JsonLd } from "@/components/ui/JsonLd";
import { siteJsonLd } from "@/lib/seo";
import { CookieConsent } from "@/components/consent/CookieConsent";
import "./globals.css";

const SITE_NAME = "Livemural";
const SITE_DESCRIPTION = "One beautiful page for all your links.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
  icons: {
    icon: "/icon.svg",
    apple: "/app-icon-1024.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('ms-theme');if(t){document.documentElement.dataset.theme=t}}catch(e){}`,
          }}
        />
      </head>
      <body
        suppressHydrationWarning
        className={`${GeistSans.variable} ${GeistMono.variable} antialiased`}
      >
        <JsonLd data={siteJsonLd} />
        <ImpersonationBanner />
        <TooltipProvider delayDuration={200}>{children}</TooltipProvider>
        <Toaster />
        <CookieConsent />
      </body>
    </html>
  );
}
