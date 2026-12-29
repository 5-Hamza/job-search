import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Header } from "@/components/header";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "JobSearch — Recherche d'emploi",
  description:
    "Plateforme de recherche d'emploi pour candidats et recruteurs.",
};

/** Layout racine : polices, session et en-tête commun. */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body className={`${geistSans.variable} font-[family-name:var(--font-geist-sans)]`}>
        <Providers>
          <Header />
          <main className="mx-auto min-h-[calc(100vh-4rem)] max-w-6xl overflow-x-hidden px-4 py-8">
            {children}
          </main>
        </Providers>
      </body>
    </html>
  );
}
