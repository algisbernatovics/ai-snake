import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Snake",
  description: "A modern Next.js snake game",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
