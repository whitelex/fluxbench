import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Bot, CheckCircle2, ShieldCheck, Terminal, Wrench } from "lucide-react";
import { SeoPageShell, type FaqItem } from "@/components/seo/SeoPageShell";

export const metadata: Metadata = {
  title: "Circuit Simulator MCP Server for Claude, Cursor & Windsurf",
  description:
    "Connect Claude Desktop, Cursor, Windsurf, or Antigravity to the FluxBench Model Context Protocol (MCP) server to design, SPICE-simulate, and save circuits.",
  keywords: [
    "mcp server",
    "claude mcp",
    "cursor mcp",
    "mcp tools",
    "model context protocol",
    "ai mcp",
    "circuit simulator mcp server",
    "electronics mcp server",
    "spice mcp server",
  ],
  alternates: {
    canonical: "/mcp",
  },
  openGraph: {
    title: "FluxBench MCP Server — Electronics & SPICE Tools for Claude & Cursor",
    description:
      "Streamable HTTP Model Context Protocol (MCP v2.0) server with 9 hardware engineering tools: SPICE/MNA verification, oscilloscope capture, and cloud circuit saves.",
    url: "https://www.fluxbench.org/mcp",
  },
};

const MCP_TOOL_DOCS = [
  {
    name: "list_components",
    auth: "Public",
    summary:
      "Returns all 56+ FluxBench components (ESP32-S3, Arduino Uno, Raspberry Pi Pico, NE555, MOSFETs, relays, sensors, 12V car battery, displays) with exact pin names and defaults.",
  },
  {
    name: "list_templates",
    auth: "Public",
    summary:
      "Lists starter circuit presets and Learning Academy projects so AI agents can fork or extend tested hardware baselines.",
  },
  {
    name: "run_spice_check",
    auth: "Public",
    summary:
      "Runs Modified Nodal Analysis (MNA), thermal power dissipation, Magic Smoke / DRC safety checks, and AC Bode cutoff analysis on any netlist.",
  },
  {
    name: "read_oscilloscope",
    auth: "Public",
    summary:
      "Samples live CH1 PWM, CH2 Analog, CH3 Current, and I2C frames so your AI agent can inspect real waveforms instead of guessing.",
  },
  {
    name: "propose_prototype_patch",
    auth: "Public",
    summary:
      "Synthesizes and SPICE-verifies hardware additions (relays, timed delays, RC filters, alarms, NeoPixels, LCDs) on top of an existing circuit.",
  },
  {
    name: "save_circuit",
    auth: "API Key",
    summary:
      "SPICE-verifies and saves custom components, wires, and Arduino C++ / MicroPython firmware straight into your FluxBench cloud library.",
  },
  {
    name: "list_my_simulations",
    auth: "API Key",
    summary:
      "Lists all circuits saved in your FluxBench account so Claude or Cursor can pick up previous prototypes.",
  },
  {
    name: "get_simulation",
    auth: "API Key",
    summary:
      "Loads a saved simulation's full netlist, breadboard coordinates, and firmware so your AI agent can inspect, debug, or refactor it.",
  },
  {
    name: "draw_annotations",
    auth: "API Key",
    summary:
      "Adds vector outlines (enclosures, vehicle layouts, wiring zones) and text callouts directly onto a saved FluxBench canvas.",
  },
];

const CONFIG_SNIPPET = `{
  "mcpServers": {
    "fluxbench": {
      "url": "https://www.fluxbench.org/api/mcp",
      "transport": "http",
      "headers": {
        "Authorization": "Bearer fbk_live_YOUR_API_KEY"
      }
    }
  }
}`;

const FAQS: FaqItem[] = [
  {
    question: "Which AI clients work with the FluxBench MCP server?",
    answer:
      "Any Model Context Protocol client that supports Streamable HTTP (JSON-RPC 2.0) works out of the box, including Claude Desktop, Cursor, Windsurf, and Google Antigravity.",
  },
  {
    question: "Do I need an API key to test the FluxBench MCP tools?",
    answer:
      "Read and simulation tools like list_components, list_templates, run_spice_check, and read_oscilloscope work without an API key. Creating a free FluxBench account lets you mint a personal fbk_live_ Bearer key so agents can save, load, and annotate circuits in your cloud library.",
  },
  {
    question: "How does FluxBench stop LLMs from hallucinating broken circuits?",
    answer:
      "Instead of outputting unverified ASCII diagrams, your AI agent calls list_components for exact pin names and then runs run_spice_check to execute real Modified Nodal Analysis (MNA), checking node voltages, current draw, thermal limits, and DRC faults before saving the circuit.",
  },
  {
    question: "What is the FluxBench MCP server endpoint URL?",
    answer:
      "The live production endpoint is https://www.fluxbench.org/api/mcp using Streamable HTTP transport (protocol version 2025-03-26, JSON-RPC 2.0).",
  },
];

const TECH_ARTICLE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "TechArticle",
  headline: "FluxBench Model Context Protocol (MCP) Server for Circuit Simulation",
  description:
    "Connect Claude Desktop, Cursor, Windsurf, and Antigravity to FluxBench's live Streamable HTTP MCP server for SPICE-verified AI hardware design.",
  url: "https://www.fluxbench.org/mcp",
  author: {
    "@type": "Organization",
    name: "FluxBench",
  },
};

export default function McpServerPage() {
  return (
    <SeoPageShell
      currentPath="/mcp"
      breadcrumbLabel="MCP Server"
      launchHref="/?view=mcp"
      launchLabel="Open AI / MCP Studio"
      jsonLd={TECH_ARTICLE_JSON_LD}
      faqs={FAQS}
    >
      {/* Hero */}
      <section className="space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-violet-500/15 text-violet-200 border border-violet-400/35">
          <Bot className="w-3.5 h-3.5" />
          <span>Model Context Protocol (MCP v2.0) • Streamable HTTP JSON-RPC</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white max-w-4xl leading-[1.08]">
          The Live{" "}
          <span className="bg-gradient-to-r from-violet-400 via-cyan-400 to-emerald-400 bg-clip-text text-transparent">
            MCP Server
          </span>{" "}
          for SPICE-Verified Circuit Design in Claude &amp; Cursor
        </h1>

        <p className="text-base sm:text-lg text-slate-300 max-w-3xl leading-relaxed">
          Give Claude Desktop, Cursor, Windsurf, or Antigravity direct access to an interactive
          electronics lab. FluxBench exposes <strong>9 Model Context Protocol (MCP) tools</strong>{" "}
          at <code className="px-2 py-0.5 rounded bg-[#182032] text-cyan-300 text-sm">https://www.fluxbench.org/api/mcp</code>{" "}
          so AI agents can pick real parts, run MNA/SPICE physics checks, inspect oscilloscope
          waveforms, and save working breadboard circuits straight into your account.
        </p>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/?view=mcp"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-violet-600 hover:bg-violet-500 text-white font-extrabold text-sm sm:text-base shadow-lg shadow-violet-600/25 transition"
          >
            <Bot className="w-4 h-4" />
            <span>Generate API Key &amp; Test in MCP Studio</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/ai-circuit-design"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#161c2b] hover:bg-[#1e2639] border border-[#2c3650] text-slate-100 font-bold text-sm sm:text-base transition"
          >
            <span>Explore AI Circuit Design Workflow</span>
          </Link>
        </div>
      </section>

      {/* Quickstart Config */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="rounded-2xl border border-[#263044] bg-[#121723] p-6 space-y-4">
          <div className="flex items-center gap-2 text-cyan-300 text-xs font-mono font-bold uppercase tracking-wider">
            <Terminal className="w-4 h-4" />
            <span>Quickstart • Claude Desktop / Cursor / Windsurf</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white">
            Connect in 60 Seconds
          </h2>
          <ol className="space-y-3 text-sm text-slate-300 list-decimal list-inside">
            <li>
              Open{" "}
              <Link href="/?view=mcp" className="text-cyan-300 hover:underline font-semibold">
                FluxBench AI / MCP Studio
              </Link>{" "}
              and sign in to mint a scoped <code className="text-violet-300">fbk_live_…</code> key.
            </li>
            <li>
              Paste the JSON configuration block into your MCP client&apos;s{" "}
              <code className="text-slate-200">mcpServers</code> config.
            </li>
            <li>
              Ask Claude or Cursor to call <code className="text-emerald-300">list_components</code>{" "}
              and design your first SPICE-verified circuit.
            </li>
          </ol>
          <div className="pt-2 space-y-2 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Revocable per-agent Bearer keys — never share your password.</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>Zero local Docker or Python setup — hosted Streamable HTTP endpoint.</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#263044] bg-[#0b0e15] p-5 space-y-3">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>mcp.json</span>
            <span className="text-emerald-400">Streamable HTTP • JSON-RPC 2.0</span>
          </div>
          <pre className="text-xs sm:text-sm text-cyan-200 overflow-x-auto leading-relaxed">
            <code>{CONFIG_SNIPPET}</code>
          </pre>
        </div>
      </section>

      {/* All 9 MCP Tools */}
      <section className="space-y-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-violet-300">
            <Wrench className="w-3.5 h-3.5" />
            <span>MCP Tool Reference</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
            All 9 Live FluxBench MCP Tools
          </h2>
          <p className="text-sm text-slate-400 max-w-2xl">
            Every tool is discoverable automatically via standard MCP{" "}
            <code className="text-slate-200">tools/list</code> and documented with strict JSON
            schemas.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {MCP_TOOL_DOCS.map((tool) => (
            <div
              key={tool.name}
              className="rounded-2xl border border-[#263044] bg-[#121723] p-5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <code className="text-sm font-bold text-cyan-300">{tool.name}</code>
                <span
                  className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border ${
                    tool.auth === "API Key"
                      ? "bg-violet-500/15 border-violet-400/30 text-violet-200"
                      : "bg-emerald-500/15 border-emerald-400/30 text-emerald-200"
                  }`}
                >
                  {tool.auth}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{tool.summary}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Example Prompts */}
      <section className="space-y-4">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
          Example Prompts for Claude &amp; Cursor
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          {[
            "Design a 12V car headlight timed-delay relay with a 3-second shutoff, run run_spice_check to verify zero overcurrent faults, and save it to my FluxBench library.",
            "Build an ESP32-S3 PWM MOSFET LED dimmer with an I2C OLED status display and MicroPython code, check MOSFET junction temperature, and save the circuit.",
            "Load my saved van door alarm simulation with get_simulation, add a 500mA protection fuse on the 12V rail, verify with SPICE, and annotate the cab/cargo zones.",
          ].map((example) => (
            <div
              key={example}
              className="rounded-2xl border border-[#263044] bg-[#141a27] p-5 text-slate-200 leading-relaxed"
            >
              &ldquo;{example}&rdquo;
            </div>
          ))}
        </div>
      </section>
    </SeoPageShell>
  );
}
