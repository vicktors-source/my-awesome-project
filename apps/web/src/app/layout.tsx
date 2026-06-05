import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SGLT2 QSP Simulator",
  description: "Browser-based Rosenbrock ODE solver for SGLT2 renal glucose model",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
