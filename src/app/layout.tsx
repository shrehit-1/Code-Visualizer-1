import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { PrefsProvider } from "@/lib/settings";

export const metadata: Metadata = {
  title: { default: "StepViz — Watch your code run, one step at a time", template: "%s · StepViz" },
  description:
    "StepViz runs your JavaScript, Python, C/C++ and Java code and shows every step: the active line, variables, call frames and data-structure diagrams.",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#0F1226", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap"
        />
      </head>
      <body>
        <PrefsProvider>
          <Header />
          <main>{children}</main>
          <Footer />
        </PrefsProvider>
      </body>
    </html>
  );
}
