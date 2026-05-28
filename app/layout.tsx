import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Draw Animation",
  description: "Create fluid vector animations directly in your browser. Features freehand drawing, layers, node interpolation, and high-quality export.",
  keywords: ["animation", "drawing", "canvas", "vector", "motion graphics", "web", "react", "nextjs"],
  authors: [{ name: "Draw Animation Team" }],
  openGraph: {
    title: "Draw Animation Editor",
    description: "Powerful and intuitive vector animation editor running natively in the browser.",
    type: "website",
    locale: "en_US",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
