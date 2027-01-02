import type { Metadata, Viewport } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/space-grotesk/500.css";
import "@fontsource/space-grotesk/600.css";
import "@fontsource/space-grotesk/700.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "./globals.css";
import "./site.css";
import "./admin.css";
import { ensureSeed } from "@/lib/seed";

ensureSeed();

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "HATSUKI – Instant Codes | Roblox Robux delivered in minutes",
    template: "%s | HATSUKI – Instant Codes",
  },
  description:
    "HATSUKI is a Philippine digital gaming store for instant Roblox Robux codes. Pay with GCash or Maya, tracked order references, manual payment verification, and fast delivery.",
  applicationName: "HATSUKI – Instant Codes",
  keywords: [
    "Robux Philippines",
    "buy Robux GCash",
    "Robux Maya",
    "instant Robux code",
    "HATSUKI",
    "Roblox digital store",
  ],
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  openGraph: {
    title: "HATSUKI – Instant Codes",
    description:
      "Instant Roblox Robux codes with GCash & Maya payment, manual verification and tracked order references.",
    url: siteUrl,
    siteName: "HATSUKI – Instant Codes",
    images: [{ url: "/brand/hatsuki-banner.png", width: 1200, height: 630, alt: "HATSUKI – Instant Codes" }],
    locale: "en_PH",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "HATSUKI – Instant Codes",
    description: "Instant Roblox Robux codes · GCash & Maya · Manual payment verification",
    images: ["/brand/hatsuki-banner.png"],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#05081a",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-PH">
      <body>{children}</body>
    </html>
  );
}
