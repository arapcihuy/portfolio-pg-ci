import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Application Tracker — portfolio-pg-ci",
  description:
    "Fullstack job application tracker built with Next.js 15, PostgreSQL 16, Playwright and GitHub Actions.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
