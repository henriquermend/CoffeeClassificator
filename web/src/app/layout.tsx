import type { Metadata } from "next";
import { JetBrains_Mono, Press_Start_2P, VT323 } from "next/font/google";
import "./globals.css";

const pressStart = Press_Start_2P({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-pixel",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

const vt323 = VT323({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-vt323",
});

export const metadata: Metadata = {
  title: "CoffeeDex // Scanner Retrô de Maturação",
  description:
    "Pokédex portátil de frutos e grãos de café com visão computacional YOLO e telemetria MLOps.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${pressStart.variable} ${jetbrainsMono.variable} ${vt323.variable}`}
    >
      <body className="min-h-screen bg-neutral-950 text-neutral-100 font-mono antialiased selection:bg-lcd-dark selection:text-lcd-bg">
        {children}
      </body>
    </html>
  );
}
