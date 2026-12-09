import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import AiAssistantWidget from "@/components/AiAssistantWidget";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ATLAS MINI — Sistem Armada, Geofencing & Tracking Logistik",
  description:
    "Portal monitoring armada live, geofencing radius gudang, absensi sopir, dan pelacakan resi pengiriman.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        {children}
        <AiAssistantWidget />
      </body>
    </html>
  );
}