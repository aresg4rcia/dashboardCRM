import { Suspense } from "react";
import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/layout/app-shell";
import { NotificationCenterServer } from "@/components/layout/notification-center-server";
import { TopbarFiltersServer } from "@/components/layout/topbar-filters-server";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Dashboard CRM BI",
  description: "Dashboard Business Intelligence CRM",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${plusJakartaSans.variable} h-full antialiased`}>
      <body className="min-h-full bg-canvas text-ink font-sans">
        <AppShell
          topbarNotifications={
            <Suspense
              fallback={
                <div className="h-8 w-8 animate-pulse rounded-control bg-surface-muted" />
              }
            >
              <NotificationCenterServer />
            </Suspense>
          }
          topbarRight={
            <Suspense
              fallback={
                <div className="h-8 w-56 animate-pulse rounded-control bg-surface-muted" />
              }
            >
              <TopbarFiltersServer />
            </Suspense>
          }
        >
          {children}
        </AppShell>
      </body>
    </html>
  );
}
