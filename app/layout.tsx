import type { Metadata, Viewport } from "next";
import { Geist, Cairo, Nunito } from "next/font/google";
import "./globals.css";
import { BottomNav } from "@/components/BottomNav";
import { AppShell } from "@/components/AppShell";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const cairo = Cairo({ subsets: ["arabic", "latin"], variable: "--font-cairo" });
const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito", weight: ["400", "700", "800", "900"] });

export const metadata: Metadata = {
  title: "Habba",
  description: "Build habits as addicting as a casino",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Habba",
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
      <body className={`${geist.variable} ${cairo.variable} ${nunito.variable}`} style={{ minHeight: "100vh", fontFamily: "var(--font-geist), Arial, sans-serif" }}>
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
