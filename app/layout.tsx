import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Self-hosted brand fonts (SIL OFL, licences in app/fonts). Inter for Latin; Cairo only loads when Arabic text appears.
const inter = localFont({
  src: "./fonts/Inter-Variable.woff2",
  weight: "100 900",
  variable: "--font-inter",
  display: "swap",
});
const cairo = localFont({
  src: "./fonts/Cairo-Arabic.woff2",
  weight: "200 1000",
  variable: "--font-cairo",
  display: "swap",
  preload: false,
  declarations: [{ prop: "unicode-range", value: "U+0600-06FF, U+0750-077F, U+08A0-08FF, U+200C-200F, U+FB50-FDFF, U+FE70-FEFF" }],
});

export const metadata: Metadata = {
  title: "Sahla Planner",
  description: "Projects, tasks, plans, log and metrics for Sahla",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Planner", statusBarStyle: "black-translucent" },
  icons: { apple: "/apple-touch-icon.png" },
};
// resizes-content: the on-screen keyboard shrinks the page, so bottom sheets (New task) stay above it on Android
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0A0A0A", interactiveWidget: "resizes-content" };
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${cairo.variable}`}>
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
