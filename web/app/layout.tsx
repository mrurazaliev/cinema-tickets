import type { Metadata } from "next";
import { Inter, Oswald } from "next/font/google";
import "./globals.css";
import { Header } from "@/shared/layout/header";
import { Providers } from "./providers";
import { getLang } from "@/shared/lib/i18n/server";

const body = Inter({ subsets: ["latin", "cyrillic", "cyrillic-ext"], variable: "--font-body" });
const display = Oswald({ subsets: ["latin", "cyrillic", "cyrillic-ext"], variable: "--font-display-face" });

export const metadata: Metadata = {
  title: "KinoBilet",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();

  return (
    <html lang={lang === "tj" ? "tg" : lang} className={`dark ${body.variable} ${display.variable}`}>
      <body className="min-h-screen font-sans">
        <Providers>
          <Header />
          {children}
        </Providers>
      </body>
    </html>
  );
}
