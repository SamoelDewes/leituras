import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { AppSplashGate } from "@/components/layout/AppSplashGate";
import { LumiAmbientGlow } from "@/components/ui/LumiAmbientGlow";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "Lumi — Diário de Leitura",
  description:
    "Estante pessoal, avaliações de livros, estatísticas anuais e desafios do clube do livro.",
  applicationName: "Lumi",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Lumi",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#060608",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={plusJakarta.variable}>
      <body className="font-sans antialiased bg-[var(--bg-app)] text-[var(--text-primary)] min-h-dvh">
        <LumiAmbientGlow />
        <AppSplashGate />
        <div className="relative z-10 min-h-dvh">{children}</div>
      </body>
    </html>
  );
}
