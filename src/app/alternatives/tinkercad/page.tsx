import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Minus, Sparkles, Zap } from "lucide-react";
import { SeoPageShell, type FaqItem } from "@/components/seo/SeoPageShell";

export const metadata: Metadata = {
  title: "Best Free Tinkercad Circuits Alternative (With SPICE & AI MCP)",
  description:
    "Looking for a Tinkercad Circuits alternative? Compare FluxBench vs Tinkercad: real MNA/SPICE physics, ESP32-S3 & Pi Pico, 4-ch oscilloscope, 3D PCB, and AI MCP.",
  keywords: [
    "tinkercad alternative",
    "tinkercad circuits alternative",
    "software like tinkercad",
    "websites like tinkercad",
    "apps like tinkercad",
    "best free circuit simulator",
    "best circuit simulator",
  ],
  alternates: {
    canonical: "/alternatives/tinkercad",
  },
  openGraph: {
    title: "FluxBench vs Tinkercad Circuits — Free Online Alternative",
    description:
      "Everything beginners love about browser breadboards, plus real SPICE/MNA physics, thermal heatmaps, ESP32-S3, Raspberry Pi Pico, 3D PCB view, and Claude/Cursor MCP.",
    url: "https://www.fluxbench.org/alternatives/tinkercad",
  },
};

const COMPARISON_ROWS = [
  {
    feature: "Browser-based virtual breadboard (no install)",
    fluxbench: "Yes — free & expandable",
    tinkercad: "Yes",
    advantage: false,
  },
  {
    feature: "AI Agent Integration (Claude / Cursor MCP Server)",
    fluxbench: "Yes — live MCP v2.0 (9 tools)",
    tinkercad: "No",
    advantage: true,
  },
  {
    feature: "Modified Nodal Analysis (MNA) SPICE Physics",
    fluxbench: "Yes — with ESR & thermal SOA",
    tinkercad: "Simplified behavioral model",
    advantage: true,
  },
  {
    feature: "Microcontrollers Supported",
    fluxbench: "ESP32-S3, Arduino Uno, Raspberry Pi Pico",
    tinkercad: "Arduino Uno, micro:bit, ATtiny",
    advantage: true,
  },
  {
    feature: "4-Channel Oscilloscope & AC Bode Plot",
    fluxbench: "Yes — built-in Pro Analysis Lab",
    tinkercad: "Basic single-channel scope only",
    advantage: true,
  },
  {
    feature: "Thermal Heatmap & Realistic Magic Smoke",
    fluxbench: "Yes (plus Kid-Safe toggle)",
    tinkercad: "Basic warning icons",
    advantage: true,
  },
  {
    feature: "3D PCB Visualization",
    fluxbench: "Yes — interactive 3D PCB Sandbox",
    tinkercad: "No (requires Autodesk Fusion export)",
    advantage: true,
  },
  {
    feature: "12V Automotive Parts (Car Battery, Relays, Fuses, Horn)",
    fluxbench: "Yes — built-in automotive & solar kit",
    tinkercad: "Limited",
    advantage: true,
  },
  {
    feature: "Guided Beginner Curriculum",
    fluxbench: "21+ hands-on Learning Academy labs",
    tinkercad: "Starter lessons",
    advantage: false,
  },
];

const FAQS: FaqItem[] = [
  {
    question: "Why switch from Tinkercad Circuits to FluxBench?",
    answer:
      "Makers, students, and engineers move to FluxBench when they outgrow Tinkercad's simplified physics and need ESP32-S3 or Raspberry Pi Pico support, real MNA/SPICE thermal analysis, AC Bode plots, 3D PCB preview, 12V automotive relay components, or AI circuit design via Claude and Cursor MCP.",
  },
  {
    question: "Is FluxBench still easy enough for kids and classroom beginners?",
    answer:
      "Yes! FluxBench starts in Simple Mode with a Kid-Safe toggle, a 90-second water-analogy guide, and 21+ step-by-step Build-Along Coach labs — then scales up to Pro Mode whenever you're ready.",
  },
  {
    question: "Is FluxBench free like Tinkercad?",
    answer:
      "Yes. You can build, simulate, run Learning Academy labs, inspect oscilloscope waveforms, and connect your AI client to the FluxBench MCP server directly in your browser for free.",
  },
];

export default function TinkercadAlternativePage() {
  return (
    <SeoPageShell
      currentPath="/alternatives/tinkercad"
      breadcrumbLabel="Tinkercad Alternative"
      launchHref="/?view=breadboard"
      launchLabel="Try FluxBench Free"
      faqs={FAQS}
    >
      <section className="space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-200 border border-emerald-400/35">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Browser Circuit Simulator Comparison • Beginner to Pro</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white max-w-4xl leading-[1.08]">
          The Modern{" "}
          <span className="bg-gradient-to-r from-emerald-400 via-cyan-400 to-violet-400 bg-clip-text text-transparent">
            Tinkercad Circuits Alternative
          </span>{" "}
          with SPICE, ESP32 &amp; AI MCP
        </h1>

        <p className="text-base sm:text-lg text-slate-300 max-w-3xl leading-relaxed">
          Love how fast Tinkercad is in the browser, but wish it had{" "}
          <strong>ESP32-S3 &amp; Raspberry Pi Pico</strong>, real{" "}
          <strong>MNA/SPICE physics</strong>, thermal heatmaps, AC Bode plots, 3D PCB view, and{" "}
          <strong>Claude / Cursor AI integration</strong>? Meet FluxBench — kid-friendly in Simple
          Mode, engineering-grade in Pro Mode.
        </p>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/?view=breadboard"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-sm sm:text-base shadow-lg shadow-cyan-500/25 transition"
          >
            <Zap className="w-4 h-4" />
            <span>Launch FluxBench Studio (No Sign-Up)</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/mcp"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-violet-500/20 hover:bg-violet-500/30 border border-violet-400/40 text-violet-200 font-bold text-sm sm:text-base transition"
          >
            <span>See AI / MCP Advantage</span>
          </Link>
        </div>
      </section>

      {/* Feature Comparison Table */}
      <section className="space-y-4">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
          FluxBench vs. Tinkercad Circuits
        </h2>
        <div className="overflow-x-auto rounded-2xl border border-[#263044] bg-[#121723]">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#263044] bg-[#171d2c] text-xs uppercase tracking-wider text-slate-300">
                <th className="py-3.5 px-5">Capability</th>
                <th className="py-3.5 px-5 text-cyan-300">FluxBench</th>
                <th className="py-3.5 px-5 text-slate-400">Tinkercad Circuits</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1f2738]">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.feature} className="hover:bg-white/[0.02]">
                  <td className="py-3.5 px-5 font-medium text-slate-200">{row.feature}</td>
                  <td className="py-3.5 px-5 text-emerald-300 font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      <Check className="w-4 h-4 shrink-0" />
                      <span>{row.fluxbench}</span>
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      {row.advantage && <Minus className="w-3.5 h-3.5 text-slate-500 shrink-0" />}
                      <span>{row.tinkercad}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </SeoPageShell>
  );
}
