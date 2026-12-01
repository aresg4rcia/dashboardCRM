import { Suspense } from "react";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/layout/app-shell";
import { NotificationCenterServer } from "@/components/layout/notification-center-server";
import { TopbarFiltersServer } from "@/components/layout/topbar-filters-server";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "CRM Analytics — Nusa Retail",
    template: "%s — CRM Analytics",
  },
  description: "Dashboard Business Intelligence CRM Analytics",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${inter.variable} dark h-full antialiased`}>
      <body className="min-h-full bg-canvas text-ink font-sans">
        <AppShell
          topbarNotifications={
            <Suspense
              fallback={
                <div className="h-9 w-9 skeleton-shimmer rounded-control" />
              }
            >
              <NotificationCenterServer />
            </Suspense>
          }
          topbarRight={
            <Suspense
              fallback={
                <div className="h-9 w-56 skeleton-shimmer rounded-control" />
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
