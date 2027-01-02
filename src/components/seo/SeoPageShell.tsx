import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Bot, Cpu, Layers, Zap } from "lucide-react";

export interface FaqItem {
  question: string;
  answer: string;
}

interface SeoPageShellProps {
  currentPath: string;
  breadcrumbLabel: string;
  launchHref?: string;
  launchLabel?: string;
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
  faqs?: FaqItem[];
  children: React.ReactNode;
}

const DIRECTORY_LINKS = [
  { href: "/mcp", label: "MCP Server for Claude & Cursor", tag: "AI / MCP" },
  { href: "/ai-circuit-design", label: "AI Circuit & Schematic Generator", tag: "AI Design" },
  { href: "/ai-pcb-design", label: "AI PCB & 3D Board Design", tag: "3D PCB" },
  { href: "/breadboard-simulator", label: "Virtual Breadboard Simulator", tag: "Breadboard" },
  { href: "/online-spice-simulator", label: "Online SPICE & MNA Simulator", tag: "SPICE" },
  { href: "/esp32-simulator", label: "ESP32, Arduino & Pico Simulator", tag: "Embedded" },
  { href: "/alternatives/tinkercad", label: "Tinkercad Circuits Alternative", tag: "Compare" },
  { href: "/labs", label: "21+ Electronics Learning Labs", tag: "Academy" },
];

export function SeoPageShell({
  currentPath,
  breadcrumbLabel,
  launchHref = "/?view=breadboard",
  launchLabel = "Launch FluxBench Free",
  jsonLd,
  faqs,
  children,
}: SeoPageShellProps) {
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "FluxBench",
        item: "https://www.fluxbench.org/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: breadcrumbLabel,
        item: `https://www.fluxbench.org${currentPath}`,
      },
    ],
  };

  const faqJsonLd =
    faqs && faqs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((item) => ({
            "@type": "Question",
            name: item.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: item.answer,
            },
          })),
        }
      : null;

  const extraScripts = Array.isArray(jsonLd) ? jsonLd : jsonLd ? [jsonLd] : [];

  return (
    <div className="min-h-screen bg-[#0f1117] text-slate-100 dot-grid flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      )}
      {extraScripts.map((schema, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}

      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#232b3b] bg-[#131720]/95 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2.5 group">
              <Image
                src="/logo.png"
                alt="FluxBench logo"
                width={32}
                height={32}
                className="rounded-lg"
              />
              <span className="font-black text-lg tracking-tight text-white group-hover:text-cyan-300 transition">
                FluxBench
              </span>
            </Link>

            <nav aria-label="Primary" className="hidden md:flex items-center gap-1 text-xs font-semibold">
              <Link
                href="/mcp"
                className={`px-3 py-1.5 rounded-lg transition ${
                  currentPath === "/mcp"
                    ? "bg-violet-500/20 text-violet-200 border border-violet-400/40"
                    : "text-slate-300 hover:text-white hover:bg-white/5"
                }`}
              >
                MCP Server
              </Link>
              <Link
                href="/ai-circuit-design"
                className={`px-3 py-1.5 rounded-lg transition ${
                  currentPath === "/ai-circuit-design"
                    ? "bg-cyan-500/20 text-cyan-200 border border-cyan-400/40"
                    : "text-slate-300 hover:text-white hover:bg-white/5"
                }`}
              >
                AI Circuit Design
              </Link>
              <Link
                href="/online-spice-simulator"
                className={`px-3 py-1.5 rounded-lg transition ${
                  currentPath === "/online-spice-simulator"
                    ? "bg-amber-500/20 text-amber-200 border border-amber-400/40"
                    : "text-slate-300 hover:text-white hover:bg-white/5"
                }`}
              >
                SPICE Lab
              </Link>
              <Link
                href="/esp32-simulator"
                className={`px-3 py-1.5 rounded-lg transition ${
                  currentPath === "/esp32-simulator"
                    ? "bg-sky-500/20 text-sky-200 border border-sky-400/40"
                    : "text-slate-300 hover:text-white hover:bg-white/5"
                }`}
              >
                ESP32 / Arduino
              </Link>
              <Link
                href="/alternatives/tinkercad"
                className={`px-3 py-1.5 rounded-lg transition ${
                  currentPath === "/alternatives/tinkercad"
                    ? "bg-emerald-500/20 text-emerald-200 border border-emerald-400/40"
                    : "text-slate-300 hover:text-white hover:bg-white/5"
                }`}
              >
                vs Tinkercad
              </Link>
              <Link
                href="/labs"
                className={`px-3 py-1.5 rounded-lg transition ${
                  currentPath === "/labs"
                    ? "bg-teal-500/20 text-teal-200 border border-teal-400/40"
                    : "text-slate-300 hover:text-white hover:bg-white/5"
                }`}
              >
                Labs
              </Link>
            </nav>
          </div>

          <Link
            href={launchHref}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs sm:text-sm shadow-lg shadow-cyan-500/20 transition"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>{launchLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-14">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-400">
          <Link href="/" className="hover:text-cyan-300 transition">
            Home
          </Link>
          <span>/</span>
          <span className="text-slate-200 font-medium">{breadcrumbLabel}</span>
        </nav>

        {children}

        {/* FAQ Section (if provided) */}
        {faqs && faqs.length > 0 && (
          <section className="space-y-5">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Frequently Asked Questions
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {faqs.map((faq) => (
                <div
                  key={faq.question}
                  className="rounded-2xl border border-[#263044] bg-[#121723] p-5 space-y-2"
                >
                  <h3 className="font-bold text-base text-white">{faq.question}</h3>
                  <p className="text-sm leading-relaxed text-slate-300">{faq.answer}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Bottom CTA Banner */}
        <section className="rounded-3xl border border-cyan-500/30 bg-gradient-to-br from-cyan-950/40 via-[#121723] to-violet-950/40 p-6 sm:p-10 text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-cyan-500/15 text-cyan-300 border border-cyan-400/30">
            <Cpu className="w-3.5 h-3.5" />
            <span>100% Browser-Based • No Install • Free to Start</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white">
            Ready to Wire, Simulate &amp; Build with AI?
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto">
            Launch FluxBench right in your browser with 56+ real electronic components, live
            SPICE/MNA analysis, 3D PCB preview, and an MCP v2.0 server for Claude and Cursor.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              href={launchHref}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-sm sm:text-base shadow-lg shadow-cyan-500/25 transition"
            >
              <span>{launchLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/?view=mcp"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-violet-500/20 hover:bg-violet-500/30 border border-violet-400/40 text-violet-200 font-bold text-sm sm:text-base transition"
            >
              <Bot className="w-4 h-4" />
              <span>Open AI / MCP Studio</span>
            </Link>
          </div>
        </section>
      </main>

      {/* Cross-Linked SEO Footer */}
      <footer className="border-t border-[#232b3b] bg-[#10141d]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Layers className="w-4 h-4 text-cyan-400" />
              <span>Explore FluxBench Tools &amp; Guides</span>
            </div>
            <Link href="/" className="text-xs text-cyan-400 hover:underline">
              Back to FluxBench App →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {DIRECTORY_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs sm:text-sm transition ${
                  currentPath === item.href
                    ? "bg-cyan-500/15 border-cyan-400/40 text-cyan-200 font-semibold"
                    : "bg-[#141a26] border-[#232b3b] hover:border-cyan-400/50 text-slate-200"
                }`}
              >
                <span>{item.label}</span>
                <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-white/5 text-slate-400">
                  {item.tag}
                </span>
              </Link>
            ))}
          </div>
          <p className="text-xs text-slate-500">
            FluxBench — Interactive AI Circuit Simulator, Virtual Breadboard, SPICE/MNA Physics
            Engine &amp; Model Context Protocol (MCP) Server.
          </p>
        </div>
      </footer>
    </div>
  );
}
