import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.fluxbench.org"),
  title: "FluxBench — Interactive Circuit Simulator & Kids Academy",
  description:
    "Interactive browser-based circuit simulator with 56+ components, live MNA physics, thermal heatmap, oscilloscope, 21 hands-on Kids Academy quests, and MCP v2.0 AI builder.",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/logo.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "FluxBench — Interactive Circuit Simulator & Kids Academy",
    description:
      "Build, wire & simulate real circuits in your browser with 56+ components, 21 Kids Academy quests, and an MCP v2.0 AI agent connector.",
    url: "https://www.fluxbench.org",
    siteName: "FluxBench",
    images: [{ url: "/logo.png", width: 512, height: 512, alt: "FluxBench LED Spark Logo" }],
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
