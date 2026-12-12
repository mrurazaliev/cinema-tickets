import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/shared/layout/header";
import { Providers } from "./providers";
import { getLang } from "@/shared/lib/i18n/server";

export const metadata: Metadata = {
  title: "KinoBilet",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();

  return (
    <html lang={lang === "tj" ? "tg" : lang}>
      <body className="min-h-screen text-gray-900">
        <Providers>
          <Header />
          {children}
        </Providers>
      </body>
    </html>
  );
}
