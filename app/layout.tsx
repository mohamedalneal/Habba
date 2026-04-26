import type { Metadata, Viewport } from "next";
import { Geist, Cairo } from "next/font/google";
import "./globals.css";
import { BottomNav } from "@/components/BottomNav";
import { AppShell } from "@/components/AppShell";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const cairo = Cairo({ subsets: ["arabic", "latin"], variable: "--font-cairo" });

export const metadata: Metadata = {
  title: "Casino Habits",
  description: "A habit tracker as addicting as a casino",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Casino Habits",
  },
};

export const viewport: Viewport = {
  themeColor: "#0d0d1a",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${geist.variable} ${cairo.variable}`} style={{ minHeight: "100vh", fontFamily: "var(--font-geist), Arial, sans-serif" }}>
        <AppShell>
          <main className="max-w-lg mx-auto pb-24 min-h-screen">
            {children}
          </main>
          <BottomNav />
        </AppShell>
      </body>
    </html>
  );
}
