import type { Metadata } from "next";
import { Jost } from "next/font/google";
import "./globals.css";

const jost = Jost({ subsets: ["latin"], weight: ["600", "800"], variable: "--font-jost" });

export const metadata: Metadata = {
  title: "Dead Wrong",
  description: "A geek-trivia race where wrong answers kill you and the ghosts of the dead haunt the living.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={jost.variable}>
      <body>{children}</body>
    </html>
  );
}
