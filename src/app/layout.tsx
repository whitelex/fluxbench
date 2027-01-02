import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.fluxbench.org"),
  title: {
    default: "FluxBench — Free Online AI Circuit & Breadboard Simulator",
    template: "%s | FluxBench",
  },
  description:
    "Build, wire, and SPICE-simulate circuits in your browser. Features 56+ parts, ESP32/Arduino, 3D PCB, 21+ labs, and an MCP server for Claude & Cursor AI.",
  keywords: [
    "online circuit simulator",
    "ai circuit design",
    "ai schematic generator",
    "mcp server circuit simulator",
    "claude mcp",
    "cursor mcp",
    "virtual breadboard",
    "breadboard simulator online",
    "online spice simulator",
    "esp32 simulator",
    "tinkercad alternative",
    "ai pcb design",
    "free circuit simulator",
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/logo.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "FluxBench — Free Online AI Circuit & Breadboard Simulator",
    description:
      "Build, wire, and SPICE-simulate real circuits in your browser with 56+ parts, ESP32/Arduino, 3D PCB view, and a live MCP server for Claude & Cursor.",
    url: "https://www.fluxbench.org",
    siteName: "FluxBench",
    images: [{ url: "/logo.png", width: 512, height: 512, alt: "FluxBench AI Circuit Simulator Logo" }],
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "FluxBench — Free Online AI Circuit & Breadboard Simulator",
    description:
      "Free browser circuit & breadboard simulator with MNA/SPICE physics, ESP32/Arduino, 3D PCB, and a live MCP server for Claude & Cursor.",
    images: ["/logo.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen">{children}</body>
    </html>
  );
}
