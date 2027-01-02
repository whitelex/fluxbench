import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Box, Cpu, Flame, Layers, Sparkles } from "lucide-react";
import { SeoPageShell, type FaqItem } from "@/components/seo/SeoPageShell";

export const metadata: Metadata = {
  title: "AI PCB Design & 3D Circuit Board Prototyping Online",
  description:
    "Prototype circuit boards faster with AI-assisted netlists, live SPICE thermal checks, and interactive 3D PCB visualization right in your browser on FluxBench.",
  keywords: [
    "ai pcb design",
    "ai circuit board design",
    "ai pcb layout",
    "ai pcb routing",
    "3d pcb viewer online",
    "browser pcb prototype",
  ],
  alternates: {
    canonical: "/ai-pcb-design",
  },
  openGraph: {
    title: "AI PCB Design & 3D Board Prototyping — FluxBench",
    description:
      "Validate schematics with SPICE/MNA physics and thermal heatmaps, generate hardware with Claude or Cursor MCP, and inspect your board in 3D right in the browser.",
    url: "https://www.fluxbench.org/ai-pcb-design",
  },
};

const FAQS: FaqItem[] = [
  {
    question: "Can I preview my circuit as a 3D PCB in the browser?",
    answer:
      "Yes. Switch to Pro mode (or open FluxBench directly in 3D PCB view) to inspect your circuit layout in interactive 3D alongside live breadboard and schematic views — no desktop CAD install required.",
  },
  {
    question: "How does AI help before laying out a PCB?",
    answer:
      "Most PCB respins happen because of schematic, power-budget, or thermal mistakes. FluxBench lets AI agents like Claude and Cursor design the circuit via MCP and validate every node with Modified Nodal Analysis (MNA) and thermal dissipation checks before you commit to fabrication.",
  },
  {
    question: "Does FluxBench check component heating and safe operating areas?",
    answer:
      "Yes. FluxBench models component power dissipation, junction temperatures (RθJA), MOSFET RDS(on) losses, and fuse blow thresholds with a live thermal heatmap so you spot hotspots early.",
  },
];

export default function AiPcbDesignPage() {
  return (
    <SeoPageShell
      currentPath="/ai-pcb-design"
      breadcrumbLabel="AI PCB Design"
      launchHref="/?view=pcb3d"
      launchLabel="Open 3D PCB Sandbox"
      faqs={FAQS}
    >
      <section className="space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-200 border border-emerald-400/35">
          <Box className="w-3.5 h-3.5" />
          <span>Browser 3D PCB Preview • AI-Verified Netlists &amp; Thermal Checks</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white max-w-4xl leading-[1.08]">
          AI PCB Design &amp;{" "}
          <span className="bg-gradient-to-r from-emerald-400 via-cyan-400 to-violet-400 bg-clip-text text-transparent">
            3D Circuit Board Prototyping
          </span>{" "}
          in Your Browser
        </h1>

        <p className="text-base sm:text-lg text-slate-300 max-w-3xl leading-relaxed">
          Catch electrical and thermal bugs before ordering boards. FluxBench combines{" "}
          <strong>AI agent circuit synthesis via MCP</strong>, real-time{" "}
          <strong>MNA / SPICE physics</strong>, thermal hotspot mapping, and an interactive{" "}
          <strong>3D PCB sandbox</strong> — all running smoothly in your browser.
        </p>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/?view=pcb3d&preset=esp32-pwm-workbench"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm sm:text-base shadow-lg shadow-emerald-500/25 transition"
          >
            <Box className="w-4 h-4" />
            <span>Launch 3D PCB View</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/mcp"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#161c2b] hover:bg-[#1e2639] border border-[#2c3650] text-slate-100 font-bold text-sm sm:text-base transition"
          >
            <Sparkles className="w-4 h-4 text-violet-400" />
            <span>Connect AI Agent via MCP</span>
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-2xl border border-[#263044] bg-[#121723] p-6 space-y-3">
          <Sparkles className="w-6 h-6 text-violet-400" />
          <h2 className="text-lg font-bold text-white">AI-Assisted Netlist Authoring</h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Use Claude or Cursor over FluxBench&apos;s{" "}
            <Link href="/mcp" className="text-cyan-300 hover:underline">
              MCP server
            </Link>{" "}
            to assemble power stages, MCU pinouts, pull-ups, and decoupling networks in seconds.
          </p>
        </div>
        <div className="rounded-2xl border border-[#263044] bg-[#121723] p-6 space-y-3">
          <Flame className="w-6 h-6 text-amber-400" />
          <h2 className="text-lg font-bold text-white">Pre-Fabrication Thermal Verification</h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Run live{" "}
            <Link href="/online-spice-simulator" className="text-cyan-300 hover:underline">
              SPICE / MNA simulation
            </Link>{" "}
            to verify MOSFET heating, resistor wattage ratings, and power rail stability before
            committing to copper traces.
          </p>
        </div>
        <div className="rounded-2xl border border-[#263044] bg-[#121723] p-6 space-y-3">
          <Layers className="w-6 h-6 text-emerald-400" />
          <h2 className="text-lg font-bold text-white">Unified Breadboard &amp; 3D Board View</h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Move seamlessly between interactive breadboard testing, schematic &amp; firmware tabs,
            oscilloscope probing, and 3D PCB visualization in a single project.
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-[#263044] bg-[#121723] p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-mono text-cyan-300">
            <Cpu className="w-3.5 h-3.5" />
            <span>FEATURED PRO WORKBENCH</span>
          </div>
          <h2 className="text-xl font-extrabold text-white">
            Inspect the 12V Power MOSFET Motor Driver Thermal Lab
          </h2>
          <p className="text-sm text-slate-300">
            Load our pre-wired MOSFET switching stage to test gate drive, thermal SOA, and 3D PCB
            layout directly in your browser.
          </p>
        </div>
        <Link
          href="/?view=pcb3d&preset=buck-thermal-lab"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm transition"
        >
          <span>Open MOSFET Board</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </section>
    </SeoPageShell>
  );
}
