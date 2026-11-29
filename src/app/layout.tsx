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
  title: "AirAware AI — Urban Air Quality Intelligence & Exposure Assistant",
  description:
    "Context-aware urban air quality platform combining live Open-Meteo CAMS air quality telemetry, hourly forecasts, activity planning, pollutant guidance, and explainable exposure recommendations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-[#f4f7fb] text-slate-900 dark:bg-[#080d16] dark:text-slate-100">
        {children}
      </body>
    </html>
  );
}
