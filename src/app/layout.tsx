import type { Metadata } from "next";
import "./globals.css";
import { AppHeader } from "@/platform/ui/app-header";

export const metadata: Metadata = { title: "Internal Tools", description: "Internal tools platform prototype" };
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
        <AppHeader />
        <main className="mx-auto max-w-6xl px-6 py-6">{children}</main>
      </body>
    </html>
  );
}
