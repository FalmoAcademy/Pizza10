import type { Metadata } from "next";
import { Pacifico, Fredoka } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const pacifico = Pacifico({
  variable: "--font-pacifico",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

const fredoka = Fredoka({
  variable: "--font-fredoka",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "¡A Cocinar la Pizza! - Juego Educativo para Niños",
  description: "Juego interactivo para niños donde aprenden a contar preparando una pizza. Arrastra ingredientes y cuenta hasta 10.",
  keywords: ["juego educativo", "niños", "aprender a contar", "pizza", "matemáticas", "educación"],
  authors: [{ name: "Educación Infantil" }],
  openGraph: {
    title: "¡A Cocinar la Pizza! - Juego Educativo",
    description: "Juego interactivo para niños donde aprenden a contar preparando una pizza",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body
        className={`${pacifico.variable} ${fredoka.variable} font-fredoka antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
