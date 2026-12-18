import type { Metadata } from "next";
import { Cormorant_Garamond, Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const jakartaSans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "La Correspondencia de Santa — North Pole Express",
  description:
    "Oficina postal mágica del Polo Norte. Envía tu carta a Santa Claus y recibe una postal navideña personalizada, imprimible y descargable.",
  keywords: [
    "Santa Claus",
    "Navidad",
    "North Pole Express",
    "Carta a Santa",
    "Postal Navideña",
  ],
  openGraph: {
    title: "La Correspondencia de Santa — North Pole Express",
    description:
      "Envía tu carta a la oficina postal del Polo Norte y recibe una postal personalizada de Santa Claus.",
    type: "website",
    locale: "es_ES",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="scroll-smooth">
      <body
        className={`${cormorant.variable} ${jakartaSans.variable} ${geistMono.variable} min-h-screen bg-[#081827] text-[#F5E8D0] font-sans antialiased selection:bg-[#D4AF37]/30 selection:text-[#F5E8D0]`}
      >
        {children}
      </body>
    </html>
  );
}
