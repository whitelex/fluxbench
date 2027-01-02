import type { Metadata } from "next";
import { FluxBenchApp } from "@/components/fluxbench/FluxBenchApp";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

const HOME_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://www.fluxbench.org/#website",
      url: "https://www.fluxbench.org/",
      name: "FluxBench",
      description:
        "Free browser-based AI circuit simulator, virtual breadboard, SPICE/MNA physics engine, and Model Context Protocol (MCP) server for hardware prototyping.",
    },
    {
      "@type": "SoftwareApplication",
      "@id": "https://www.fluxbench.org/#app",
      name: "FluxBench",
      applicationCategory: "DeveloperApplication",
      applicationSubCategory: "Electronic Circuit Simulator",
      operatingSystem: "Web",
      url: "https://www.fluxbench.org/",
      image: "https://www.fluxbench.org/logo.png",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      featureList: [
        "Interactive virtual breadboard with 56+ real electronic components",
        "Modified Nodal Analysis (MNA) SPICE physics engine with thermal heatmap and Magic Smoke DRC",
        "Live Model Context Protocol (MCP v2.0) server for Claude Desktop, Cursor, Windsurf, and Antigravity",
        "ESP32-S3, Raspberry Pi Pico, and Arduino Uno simulation with live C++ and MicroPython runner",
        "4-channel oscilloscope, handheld digital multimeter, AC Bode plot, and 3D PCB preview",
        "21+ guided hands-on Learning Academy electronics labs",
      ],
    },
    {
      "@type": "FAQPage",
      "@id": "https://www.fluxbench.org/#faq",
      mainEntity: [
        {
          "@type": "Question",
          name: "Can AI agents like Claude and Cursor design and verify circuits in FluxBench?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. FluxBench hosts a live Streamable HTTP Model Context Protocol (MCP v2.0) server at https://www.fluxbench.org/api/mcp with 9 tools including list_components, run_spice_check, read_oscilloscope, and save_circuit so Claude Desktop, Cursor, Windsurf, and Antigravity can build, SPICE-verify, and save circuits directly to your cloud library.",
          },
        },
        {
          "@type": "Question",
          name: "Is FluxBench a free online alternative to Tinkercad Circuits and LTspice?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. FluxBench runs free in your browser with no download required. It combines a kid-safe virtual breadboard and 21+ Learning Academy labs with pro tools like Modified Nodal Analysis (MNA) SPICE simulation, thermal heatmaps, 4-channel oscilloscope, AC Bode plots, ESP32-S3/Arduino/Pi Pico firmware execution, 3D PCB view, and AI MCP integration.",
          },
        },
      ],
    },
  ],
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(HOME_JSON_LD) }}
      />
      <FluxBenchApp />
    </>
  );
}
