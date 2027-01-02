import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Bot, CheckCircle2, Cpu, Flame, Layers, Sparkles } from "lucide-react";
import { SeoPageShell, type FaqItem } from "@/components/seo/SeoPageShell";

export const metadata: Metadata = {
  title: "AI Circuit Design & SPICE-Verified Schematic Generator",
  description:
    "Generate, wire, and SPICE-verify real electronic circuits with AI. FluxBench pairs Claude and Cursor MCP agents with a live MNA physics engine in your browser.",
  keywords: [
    "ai circuit design",
    "ai schematic generator",
    "ai circuit generator",
    "ai circuit builder",
    "ai hardware design",
    "ai circuit simulator",
    "ai electronics design",
  ],
  alternates: {
    canonical: "/ai-circuit-design",
  },
  openGraph: {
    title: "AI Circuit Design & Schematic Generator — FluxBench",
    description:
      "Stop debugging hallucinated AI schematics. Build circuits with Claude or Cursor and verify node voltages, current draw, and thermal limits live in your browser.",
    url: "https://www.fluxbench.org/ai-circuit-design",
  },
};

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Describe Your Hardware Goal",
    desc: "Prompt inside FluxBench's AI Studio or from Claude Desktop / Cursor / Windsurf — e.g., a 12V timed headlight relay, ESP32 PWM motor driver, or solar supercapacitor charger.",
  },
  {
    step: "02",
    title: "AI Picks Real Catalog Parts & Pins",
    desc: "The AI queries 56+ real FluxBench components with exact electrical parameters (forward voltage, RDS(on), ESR, coil specs, and pinouts) instead of inventing imaginary parts.",
  },
  {
    step: "03",
    title: "Automatic MNA / SPICE Verification",
    desc: "Every generated netlist is solved with Modified Nodal Analysis (MNA), checking node voltages, LED/MOSFET currents, thermal dissipation, and Magic Smoke DRC rules.",
  },
  {
    step: "04",
    title: "Inspect Live on Breadboard, Schematic & 3D PCB",
    desc: "Open the verified circuit directly in the browser to probe voltages with the digital multimeter, inspect 4-channel oscilloscope waveforms, or switch to 3D PCB preview.",
  },
];

const FAQS: FaqItem[] = [
  {
    question: "How is FluxBench different from asking ChatGPT for a circuit schematic?",
    answer:
      "Plain text LLMs frequently swap pins, omit current-limiting resistors, or wire shorts without knowing. FluxBench connects AI agents to a real Modified Nodal Analysis (MNA) SPICE solver and component catalog so the AI verifies voltages, currents, and thermal safety before presenting the circuit.",
  },
  {
    question: "Can FluxBench generate both circuits and microcontroller code?",
    answer:
      "Yes. FluxBench supports ESP32-S3, Arduino Uno, and Raspberry Pi Pico with both Arduino C++ and MicroPython firmware tabs, so AI agents can generate and save the hardware netlist alongside the firmware.",
  },
  {
    question: "Can I edit an AI-generated circuit manually on a breadboard?",
    answer:
      "Yes. Every AI-generated or MCP-saved circuit opens as a normal interactive FluxBench project where you can drag parts, rewire connections, change component values, and run live physics.",
  },
  {
    question: "Is FluxBench AI circuit design free to try?",
    answer:
      "Yes. You can test the interactive AI / MCP sandbox, run SPICE checks, and connect your own Claude, Cursor, Windsurf, or Antigravity client to FluxBench's MCP server for free.",
  },
];

export default function AiCircuitDesignPage() {
  return (
    <SeoPageShell
      currentPath="/ai-circuit-design"
      breadcrumbLabel="AI Circuit Design"
      launchHref="/?view=mcp"
      launchLabel="Try AI Circuit Builder"
      faqs={FAQS}
    >
      {/* Hero */}
      <section className="space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-cyan-500/15 text-cyan-200 border border-cyan-400/35">
          <Sparkles className="w-3.5 h-3.5" />
          <span>AI Circuit Generator • SPICE-Verified Hardware Prototyping</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white max-w-4xl leading-[1.08]">
          AI Circuit Design &amp;{" "}
          <span className="bg-gradient-to-r from-cyan-400 via-teal-300 to-violet-400 bg-clip-text text-transparent">
            SPICE-Verified Schematic Generator
          </span>
        </h1>

        <p className="text-base sm:text-lg text-slate-300 max-w-3xl leading-relaxed">
          Turn natural-language hardware ideas into working, physics-verified breadboard circuits
          and schematics in seconds. FluxBench bridges modern AI coding assistants (Claude, Cursor,
          Windsurf, Antigravity) with a real browser-based <strong>MNA / SPICE physics engine</strong>{" "}
          — eliminating hallucinated pinouts and burned components.
        </p>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/?view=mcp"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-sm sm:text-base shadow-lg shadow-cyan-500/25 transition"
          >
            <Bot className="w-4 h-4" />
            <span>Launch AI / MCP Studio</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/mcp"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-violet-500/20 hover:bg-violet-500/30 border border-violet-400/40 text-violet-200 font-bold text-sm sm:text-base transition"
          >
            <span>Connect Claude or Cursor via MCP</span>
          </Link>
        </div>
      </section>

      {/* 4-Step Pipeline */}
      <section className="space-y-5">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
          How SPICE-Verified AI Hardware Design Works
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {WORKFLOW_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-[#263044] bg-[#121723] p-5 space-y-2.5"
            >
              <span className="text-xs font-mono font-bold text-cyan-400">STEP {item.step}</span>
              <h3 className="font-bold text-base text-white">{item.title}</h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Why Engineers Use FluxBench for AI Electronics */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-2xl border border-[#263044] bg-[#121723] p-6 space-y-3">
          <Flame className="w-6 h-6 text-rose-400" />
          <h3 className="text-lg font-bold text-white">Zero Hallucinated Shorts</h3>
          <p className="text-sm text-slate-300 leading-relaxed">
            Built-in DRC and Magic Smoke thermal analysis catch missing current-limiting resistors,
            reversed diodes, and overloaded MOSFETs before you ever touch real hardware.
          </p>
        </div>
        <div className="rounded-2xl border border-[#263044] bg-[#121723] p-6 space-y-3">
          <Cpu className="w-6 h-6 text-cyan-400" />
          <h3 className="text-lg font-bold text-white">56+ Real Parts + MCUs</h3>
          <p className="text-sm text-slate-300 leading-relaxed">
            Generate circuits using ESP32-S3, Arduino Uno, Raspberry Pi Pico, NE555 timers,
            LM358 op-amps, buck converters, 12V SPDT relays, logic gates, OLEDs, and automotive loads.
          </p>
        </div>
        <div className="rounded-2xl border border-[#263044] bg-[#121723] p-6 space-y-3">
          <Layers className="w-6 h-6 text-emerald-400" />
          <h3 className="text-lg font-bold text-white">Breadboard → Schematic → 3D PCB</h3>
          <p className="text-sm text-slate-300 leading-relaxed">
            Review AI-generated prototypes across interactive breadboard wiring, schematic &amp;
            firmware code, AC Bode / oscilloscope analysis, and{" "}
            <Link href="/ai-pcb-design" className="text-emerald-300 hover:underline">
              3D PCB visualization
            </Link>
            .
          </p>
        </div>
      </section>

      {/* Supported Use Cases */}
      <section className="rounded-2xl border border-[#263044] bg-[#121723] p-6 sm:p-8 space-y-4">
        <h2 className="text-xl sm:text-2xl font-extrabold text-white">
          What You Can Build with FluxBench AI
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-200">
          {[
            "ESP32-S3 & Arduino IoT sensor nodes with OLED displays and C++/MicroPython code",
            "12V automotive relay harnesses, timed delay modules, blade fuses, and door alarms",
            "Power electronics prototypes: DC-DC buck converters, MOSFET drivers, and supercapacitors",
            "Digital logic circuits using 74HC AND, OR, NOT, and XOR gates plus NE555 oscillators",
            "Solar-powered garden lights and low-power battery circuits with ESR modeling",
            "Interactive classroom labs and guided electronics assignments saved to cloud",
          ].map((item) => (
            <div key={item} className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </section>
    </SeoPageShell>
  );
}
