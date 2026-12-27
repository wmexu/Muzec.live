import type { Metadata, Viewport } from "next";
import { Geist, Inter } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "muzec — Native Music & 4K Video Player",
  description:
    "Pure, 120Hz native music and 4K video player for Windows, macOS, Linux, and Android. Syllable-synced lyrics across 10 engines, 6-service playlist import, offline playback, zero subscriptions.",
  metadataBase: new URL("https://muzec.live"),
  openGraph: {
    title: "muzec — Music, played without noise.",
    description:
      "Available for Windows, macOS, Linux, and Android. Syllable-synced lyrics, 4K video, instant playlist import.",
    siteName: "muzec",
    type: "website",
    images: [{ url: "/stills/lyrics.png", width: 1920, height: 1080, alt: "muzec" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "muzec — Native Music & 4K Video Player",
    description:
      "Available for Windows, macOS, Linux, and Android. Pure black, 120Hz native speed.",
    images: ["/stills/lyrics.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${inter.variable} dark h-full bg-black antialiased`}
    >
      <body className="min-h-full bg-black font-sans text-white antialiased">
        {children}
      </body>
    </html>
  );
}
