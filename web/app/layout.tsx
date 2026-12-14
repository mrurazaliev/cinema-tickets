import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { getLang } from "@/shared/lib/i18n/server";

const body = Inter({ subsets: ["latin", "cyrillic", "cyrillic-ext"], variable: "--font-body" });

export const maxDuration = 60; // the free API may take up to a minute to wake up

export const metadata: Metadata = {
  title: "KINO — cinema tickets",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();

  return (
    <html lang={lang === "tj" ? "tg" : lang} className={`dark ${body.variable}`}>
      <body className="min-h-screen font-sans">
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
