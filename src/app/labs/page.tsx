import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, Cpu, GraduationCap } from "lucide-react";
import { SeoPageShell, type FaqItem } from "@/components/seo/SeoPageShell";
import { CIRCUIT_PRESETS } from "@/lib/sim/presets";

export const metadata: Metadata = {
  title: "Interactive Electronics Labs & Arduino Coding Projects Online",
  description:
    "Explore 20+ free hands-on browser electronics labs: Arduino C++ coding, ESP32 PWM, NE555 timers, solar lights, 12V car relays, and logic gates on FluxBench.",
  keywords: [
    "learning electronics",
    "electronics labs online",
    "arduino coding projects online",
    "breadboard projects for beginners",
    "ne555 timer circuit simulator",
    "interactive circuit projects",
  ],
  alternates: {
    canonical: "/labs",
  },
  openGraph: {
    title: "21+ Interactive Electronics & Arduino Labs — FluxBench Academy",
    description:
      "Build real circuits step by step in your browser with a guided coach — from coin-cell flashlights and Arduino C++ to 12V automotive relays and ESP32 PWM.",
    url: "https://www.fluxbench.org/labs",
  },
};

const FAQS: FaqItem[] = [
  {
    question: "Are the FluxBench Learning Academy labs completely free?",
    answer:
      "Yes. All guided electronics labs, Arduino C++ coding quests, and pro engineering workbenches run free right in your browser with no hardware kit required.",
  },
  {
    question: "Which topics do the FluxBench labs cover?",
    answer:
      "Labs cover breadboard fundamentals, Ohm's law and resistors, Arduino Uno C++ coding (blink, button if/else, PWM), ESP32-S3 PWM and OLED displays, NE555 timers, 74HC digital logic gates, solar supercapacitors, ultrasonic radar, PIR motion detectors, and 12V automotive relay harnesses.",
  },
  {
    question: "Can students build circuits from scratch with guided feedback?",
    answer:
      "Yes. Every academy lab pairs with FluxBench's live Build-Along Coach, verifying breadboard placement, wire continuity, and real electrical output step by step.",
  },
];

export default function LabsCatalogPage() {
  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "FluxBench Interactive Electronics Labs",
    itemListElement: CIRCUIT_PRESETS.map((project, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: project.name,
      description: project.subtitle,
      url: `https://www.fluxbench.org/?view=breadboard&preset=${project.id}`,
    })),
  };

  return (
    <SeoPageShell
      currentPath="/labs"
      breadcrumbLabel="Learning Labs"
      launchHref="/?view=academy"
      launchLabel="Open Learning Academy"
      jsonLd={itemListJsonLd}
      faqs={FAQS}
    >
      <section className="space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-teal-500/15 text-teal-200 border border-teal-400/35">
          <GraduationCap className="w-3.5 h-3.5" />
          <span>{CIRCUIT_PRESETS.length} Interactive Browser Projects • Guided Coach</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white max-w-4xl leading-[1.08]">
          Hands-On{" "}
          <span className="bg-gradient-to-r from-teal-400 via-cyan-300 to-emerald-400 bg-clip-text text-transparent">
            Electronics Labs &amp; Arduino Projects
          </span>{" "}
          You Can Wire Live
        </h1>

        <p className="text-base sm:text-lg text-slate-300 max-w-3xl leading-relaxed">
          Learn real electronics by wiring interactive circuits right in your browser. Every lab
          runs on FluxBench&apos;s live MNA physics engine with real breadboard strips, optional
          Kid-Safe mode, Arduino C++ / MicroPython code, and step-by-step coaching.
        </p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {CIRCUIT_PRESETS.map((project) => (
          <article
            key={project.id}
            className="rounded-2xl border border-[#263044] bg-[#121723] p-5 flex flex-col justify-between gap-4 hover:border-cyan-400/50 transition"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-400/30 uppercase">
                  {project.difficulty ?? project.category}
                </span>
                {project.durationMin && (
                  <span className="inline-flex items-center gap-1 text-slate-400">
                    <Clock className="w-3 h-3" />
                    <span>{project.durationMin} min</span>
                  </span>
                )}
              </div>

              <h2 className="text-lg font-extrabold text-white leading-snug">{project.name}</h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {project.subtitle}
              </p>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {project.tags.slice(0, 4).map((tag) => (
                  <span
                    key={tag}
                    className="text-[11px] px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-slate-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#1e2638] text-xs">
              <span className="inline-flex items-center gap-1 text-slate-400">
                <Cpu className="w-3.5 h-3.5" />
                <span>{project.components.length} parts</span>
              </span>
              <Link
                href={`/?view=breadboard&preset=${project.id}`}
                className="inline-flex items-center gap-1 font-bold text-cyan-300 hover:text-cyan-200 transition"
              >
                <span>Open Lab</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </article>
        ))}
      </section>
    </SeoPageShell>
  );
}
