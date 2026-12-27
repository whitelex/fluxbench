import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FluxBench — Next-Gen Circuit Simulation Studio",
  description:
    "Interactive circuit simulation studio with SPICE analysis, live oscilloscope, thermal heatmap, 3D PCB sensor sandbox, MCP AI connector, and FluxBench Academy for kids.",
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
