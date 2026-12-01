import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "sonner";
import { QueryProvider } from "@/components/providers/QueryProvider";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title:
    "SIPATUH — Sistem Informasi Penjaminan Mutu Terpadu dan Holistik",
  description:
    "Portal Sistem Informasi Penjaminan Mutu Terpadu dan Holistik (SIPATUH) STMIK TIME Medan.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={plusJakartaSans.variable}>
      <body className="min-h-screen antialiased selection:bg-[#0B3B82]/15 selection:text-[#0B3B82]">
        <QueryProvider>{children}</QueryProvider>
        <Toaster richColors position="top-right" closeButton />
      </body>
    </html>
  );
}
