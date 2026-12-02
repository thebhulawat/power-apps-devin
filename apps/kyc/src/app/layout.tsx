import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "@platform/sdk/components/ui/sonner";
import { AppHeader } from "@platform/sdk/ui/app-header";

export const metadata: Metadata = { title: "KYC review · Internal Tools", description: "KYC case review" };
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <AppHeader current={{ label: "KYC review" }} />
        <main className="mx-auto max-w-7xl px-6 py-5">{children}</main>
        <Toaster position="bottom-right" richColors />
      </body>
    </html>
  );
}
