import type { Metadata, Viewport } from "next";
import { Outfit, Atkinson_Hyperlegible } from "next/font/google";
import RegisterSW from "@/components/RegisterSW";
import "./globals.css";

const display = Outfit({ variable: "--font-display", subsets: ["latin"], display: "swap" });
const body = Atkinson_Hyperlegible({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

const SITE = "https://winterwise2026.vercel.app";
const TITLE = "WinterWise: a winter safety plan for cancer patients";
const DESC = "Pick your treatment side effects and get a gentle GO, CAUTION or STAY IN winter plan from live local weather. No account. Your health details stay on your device.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: TITLE,
  description: DESC,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website", url: SITE, siteName: "WinterWise", title: TITLE, description: DESC,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "WinterWise: GO, CAUTION or STAY IN over a snowy forest" }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESC, images: ["/og.png"] },
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
};

export const viewport: Viewport = { themeColor: "#08111d" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        {children}
        <RegisterSW />
      </body>
    </html>
  );
}
