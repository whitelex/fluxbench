import type { Metadata } from "next";
import Link from "next/link";
import { Activity, ArrowRight, Flame, Gauge, Zap } from "lucide-react";
import { SeoPageShell, type FaqItem } from "@/components/seo/SeoPageShell";

export const metadata: Metadata = {
  title: "Online SPICE & MNA Circuit Simulator (No Download)",
  description:
    "Run real Modified Nodal Analysis (MNA) SPICE simulations, 4-channel oscilloscope waveforms, AC Bode plots, and thermal heatmaps directly in your browser.",
  keywords: [
    "online spice simulator",
    "spice simulator",
    "online ltspice",
    "circuit simulation software",
    "best electronic simulation software",
    "mna circuit solver",
    "ac bode plot simulator",
  ],
  alternates: {
    canonical: "/online-spice-simulator",
  },
  openGraph: {
    title: "Online SPICE & MNA Circuit Simulator — FluxBench",
    description:
      "Fast browser-based alternative to desktop LTspice. Includes live MNA physics, thermal heatmaps, 4-channel oscilloscope, AC Bode frequency sweeps, and MCP API access.",
    url: "https://www.fluxbench.org/online-spice-simulator",
  },
};

const FAQS: FaqItem[] = [
  {
    question: "What physics engine powers FluxBench's online SPICE simulator?",
    answer:
      "FluxBench runs a live Modified Nodal Analysis (MNA) solver directly in your browser and over its MCP API, modeling battery internal ESR, diode forward drops, MOSFET RDS(on), thermal dissipation (RθJA), RC time constants, and AC Bode cutoff response.",
  },
  {
    question: "Can I use FluxBench instead of installing LTspice on Windows or Mac?",
    answer:
      "For rapid analog/digital prototyping, power stage checks, RC filters, relay timing, thermal SOA inspection, and classroom labs, FluxBench gives you instant browser-based MNA simulation, a 4-channel scope, and AC Bode plots with zero desktop installation.",
  },
  {
    question: "Can AI agents call FluxBench's SPICE engine programmatically?",
    answer:
      "Yes! The run_spice_check and read_oscilloscope tools on FluxBench's MCP server (/api/mcp) let Claude, Cursor, and Windsurf execute real SPICE checks and read sampled waveforms automatically.",
  },
];

export default function OnlineSpiceSimulatorPage() {
  return (
    <SeoPageShell
      currentPath="/online-spice-simulator"
      breadcrumbLabel="Online SPICE Simulator"
      launchHref="/?view=analysis&preset=buck-thermal-lab"
      launchLabel="Open SPICE Analysis Lab"
      faqs={FAQS}
    >
      <section className="space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-200 border border-amber-400/35">
          <Activity className="w-3.5 h-3.5" />
          <span>Modified Nodal Analysis (MNA) • Oscilloscope • AC Bode • Thermal SOA</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white max-w-4xl leading-[1.08]">
          Free{" "}
          <span className="bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 bg-clip-text text-transparent">
            Online SPICE Simulator
          </span>{" "}
          with Live Oscilloscope &amp; Thermal Heatmaps
        </h1>

        <p className="text-base sm:text-lg text-slate-300 max-w-3xl leading-relaxed">
          Skip heavy desktop installs when you need fast, trustworthy circuit math. FluxBench runs{" "}
          <strong>Modified Nodal Analysis (MNA)</strong> directly in your browser — giving you
          node voltages, branch currents, <strong>4-channel oscilloscope traces</strong>,{" "}
          <strong>AC Bode plots</strong>, and real-time component temperature modeling in one tab.
        </p>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/?view=analysis&preset=buck-thermal-lab"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm sm:text-base shadow-lg shadow-amber-500/25 transition"
          >
            <Zap className="w-4 h-4" />
            <span>Launch 12V MOSFET Thermal Lab</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/mcp"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#161c2b] hover:bg-[#1e2639] border border-[#2c3650] text-slate-100 font-bold text-sm sm:text-base transition"
          >
            <span>Call SPICE Engine via MCP API</span>
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-2xl border border-[#263044] bg-[#121723] p-6 space-y-2.5">
          <Activity className="w-6 h-6 text-cyan-400" />
          <h2 className="text-lg font-bold text-white">4-Channel Oscilloscope &amp; Bode Plot</h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Inspect CH1 PWM signals, CH2 analog voltages, CH3 load current, and I2C traffic
            alongside AC magnitude/phase Bode plots for filters and power stages.
          </p>
        </div>
        <div className="rounded-2xl border border-[#263044] bg-[#121723] p-6 space-y-2.5">
          <Flame className="w-6 h-6 text-rose-400" />
          <h2 className="text-lg font-bold text-white">Thermal Heatmap &amp; Magic Smoke DRC</h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Visualize real power dissipation and junction temperature rise across resistors,
            MOSFETs, regulators, and fuses — catching overloads instantly.
          </p>
        </div>
        <div className="rounded-2xl border border-[#263044] bg-[#121723] p-6 space-y-2.5">
          <Gauge className="w-6 h-6 text-amber-400" />
          <h2 className="text-lg font-bold text-white">Battery ESR &amp; Realistic Faults</h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Simulates real-world internal resistance on CR2032 coin cells, AA packs, LiPo packs,
            solar panels, and 12V 75Ah car batteries so voltage sag behaves like real hardware.
          </p>
        </div>
      </section>
    </SeoPageShell>
  );
}
