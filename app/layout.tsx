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

export const metadata: Metadata = {
  title: "WinterWise: a winter safety plan for cancer patients",
  description:
    "Pick your treatment side effects and get a gentle winter safety plan based on live local weather. Nothing leaves your device.",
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
