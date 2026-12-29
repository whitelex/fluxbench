"use client";

import React from "react";
import {
  ArrowRight,
  Bot,
  Cpu,
  Droplets,
  Flame,
  GraduationCap,
  Layers,
  ShieldCheck,
  Sun,
  Zap,
} from "lucide-react";
import { TutorialVideoCard } from "./TutorialVideoCard";

interface WelcomeHomeViewProps {
  theme: "dark" | "light";
  onOpenStudio: () => void;
  onOpenAcademy: () => void;
  onOpenAcademyCourse: (presetId: string) => void;
  onOpenMcp: () => void;
  onOpenAnalysis: () => void;
}

const WATER_ANALOGY = [
  {
    emoji: "🔋",
    elec: "Battery (Voltage)",
    water: "Water Pump",
    desc: "Pushes electricity forward through the loop — higher voltage means stronger push.",
    accent: "from-rose-500/20 to-orange-500/10 border-rose-500/35",
  },
  {
    emoji: "〰️",
    elec: "Wires (Circuit)",
    water: "Water Pipes",
    desc: "Dropping parts alone isn't enough! Wires carry current from (+) all the way back to (−).",
    accent: "from-cyan-500/20 to-sky-500/10 border-cyan-500/35",
  },
  {
    emoji: "🚧",
    elec: "Resistor (Ohms)",
    water: "Narrow Valve",
    desc: "Slows down the rush of electricity so delicate LEDs stay bright and never burn out.",
    accent: "from-amber-500/20 to-yellow-500/10 border-amber-500/35",
  },
  {
    emoji: "💡",
    elec: "LED / Motor",
    water: "Water Wheel",
    desc: "Uses the moving flow to do real work — glowing with light, buzzing, or spinning!",
    accent: "from-emerald-500/20 to-teal-500/10 border-emerald-500/35",
  },
];

export function WelcomeHomeView({
  theme,
  onOpenStudio,
  onOpenAcademy,
  onOpenAcademyCourse,
  onOpenMcp,
  onOpenAnalysis,
}: WelcomeHomeViewProps) {
  const isLight = theme === "light";

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-12">
      {/* Hero Section */}
      <section className="text-center space-y-5 max-w-3xl mx-auto">
        <div
          className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
            isLight
              ? "bg-teal-50 border-teal-200 text-teal-800"
              : "bg-cyan-500/10 border-cyan-400/30 text-cyan-300"
          }`}
        >
          <Zap className="w-3.5 h-3.5" />
          <span>Interactive Browser Circuit Simulator • Free &amp; Kid-Safe</span>
        </div>

        <h1
          className={`text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.08] ${
            isLight ? "text-slate-900" : "text-white"
          }`}
        >
          Learn, Wire &amp; Simulate{" "}
          <span className="bg-gradient-to-r from-cyan-400 via-teal-400 to-emerald-400 bg-clip-text text-transparent">
            Real Circuits
          </span>{" "}
          Right in Your Browser
        </h1>

        <p
          className={`text-base sm:text-lg leading-relaxed max-w-2xl mx-auto ${
            isLight ? "text-slate-600" : "text-slate-300"
          }`}
        >
          Welcome to <strong>FluxBench</strong> — an electronics playground for learners,
          makers, and engineers. Drop <strong>56+ real components</strong> onto an expandable
          breadboard, connect wires, watch electrons flow live, or follow{" "}
          <strong>21 step-by-step Learning Academy labs</strong>.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onOpenStudio}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-sm sm:text-base shadow-lg shadow-cyan-500/25 transition cursor-pointer"
          >
            <Cpu className="w-4 h-4" />
            <span>Open Breadboard Studio</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenAcademy}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-sm sm:text-base shadow-lg shadow-teal-600/25 transition cursor-pointer"
          >
            <GraduationCap className="w-4 h-4" />
            <span>Learning Academy (21 Labs)</span>
          </button>

          <button
            type="button"
            onClick={onOpenMcp}
            className={`inline-flex items-center gap-2 px-5 py-3 rounded-2xl border font-semibold text-sm transition cursor-pointer ${
              isLight
                ? "bg-white hover:bg-violet-50 border-violet-300 text-violet-700"
                : "bg-violet-500/15 hover:bg-violet-500/25 border-violet-400/40 text-violet-200"
            }`}
          >
            <Bot className="w-4 h-4" />
            <span>AI / MCP Builder</span>
          </button>
        </div>
      </section>

      {/* Featured Live Tutorial Video */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2
              className={`text-xl sm:text-2xl font-extrabold tracking-tight ${
                isLight ? "text-slate-900" : "text-white"
              }`}
            >
              🎬 Watch First: How to Use FluxBench in 90 Seconds
            </h2>
            <p className={`text-sm ${isLight ? "text-slate-600" : "text-slate-400"}`}>
              Perfect for first-time builders — learn why circuits need wires, how a breadboard
              connects underneath, and how electricity flows like water.
            </p>
          </div>
        </div>

        <TutorialVideoCard
          theme={theme}
          onStartBuilding={onOpenStudio}
          onOpenAcademy={onOpenAcademy}
        />
      </section>

      {/* Electricity = Water Analogy Quick Guide */}
      <section className="space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-400 flex items-center justify-center">
            <Droplets className="w-5 h-5" />
          </div>
          <div>
            <h2
              className={`text-xl sm:text-2xl font-extrabold tracking-tight ${
                isLight ? "text-slate-900" : "text-white"
              }`}
            >
              Electricity Works Just Like Water!
            </h2>
            <p className={`text-sm ${isLight ? "text-slate-600" : "text-slate-400"}`}>
              One simple rule: electricity only flows when wires make a{" "}
              <strong>complete circle</strong> from the battery&apos;s (+) back to its (−).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {WATER_ANALOGY.map((card) => (
            <div
              key={card.elec}
              className={`rounded-2xl border p-4 bg-gradient-to-br ${card.accent} space-y-2`}
            >
              <div className="text-3xl">{card.emoji}</div>
              <div
                className={`text-xs font-mono font-semibold uppercase tracking-wide ${
                  isLight ? "text-slate-600" : "text-slate-300"
                }`}
              >
                {card.elec}
              </div>
              <div className={`text-base font-extrabold ${isLight ? "text-slate-900" : "text-white"}`}>
                = {card.water}
              </div>
              <p className={`text-xs leading-relaxed ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                {card.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Feature / Jump-In Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onOpenAcademyCourse("solar-sunbeam-lamp")}
          className={`text-left rounded-2xl border p-5 transition cursor-pointer group ${
            isLight
              ? "bg-white border-slate-200 hover:border-amber-400 hover:shadow-lg"
              : "bg-[#121723] border-[#263044] hover:border-amber-400/60"
          }`}
        >
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center mb-3">
            <Sun className="w-5 h-5" />
          </div>
          <h3 className={`font-bold text-base mb-1 ${isLight ? "text-slate-900" : "text-white"}`}>
            Solar &amp; Car Battery Quests
          </h3>
          <p className={`text-xs leading-relaxed ${isLight ? "text-slate-600" : "text-slate-400"}`}>
            Build from 0% with a live Guided Coach — Solar Sunbeam Garden Light, 12V Car Headlight
            Timed Delay, Logic Gates &amp; more.
          </p>
          <span className="inline-flex items-center gap-1 mt-3 text-xs font-bold text-amber-400 group-hover:translate-x-0.5 transition">
            Start Solar Quest <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenAnalysis}
          className={`text-left rounded-2xl border p-5 transition cursor-pointer group ${
            isLight
              ? "bg-white border-slate-200 hover:border-cyan-400 hover:shadow-lg"
              : "bg-[#121723] border-[#263044] hover:border-cyan-400/60"
          }`}
        >
          <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-400 flex items-center justify-center mb-3">
            <Flame className="w-5 h-5" />
          </div>
          <h3 className={`font-bold text-base mb-1 ${isLight ? "text-slate-900" : "text-white"}`}>
            Real Physics &amp; Pro Tools
          </h3>
          <p className={`text-xs leading-relaxed ${isLight ? "text-slate-600" : "text-slate-400"}`}>
            Modified Nodal Analysis solver, Thermal heatmaps, 4-channel Oscilloscope, Virtual
            Multimeter, AC Bode plot &amp; live C++/Python runner.
          </p>
          <span className="inline-flex items-center gap-1 mt-3 text-xs font-bold text-cyan-400 group-hover:translate-x-0.5 transition">
            Open Analysis Lab <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenStudio}
          className={`text-left rounded-2xl border p-5 transition cursor-pointer group ${
            isLight
              ? "bg-white border-slate-200 hover:border-emerald-400 hover:shadow-lg"
              : "bg-[#121723] border-[#263044] hover:border-emerald-400/60"
          }`}
        >
          <div className="flex items-center gap-2 mb-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="w-10 h-10 rounded-xl bg-violet-500/15 text-violet-400 flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
          </div>
          <h3 className={`font-bold text-base mb-1 ${isLight ? "text-slate-900" : "text-white"}`}>
            Kid-Safe Mode &amp; Cloud Saves
          </h3>
          <p className={`text-xs leading-relaxed ${isLight ? "text-slate-600" : "text-slate-400"}`}>
            Switch safely between Kid-Safe and Realistic Magic Smoke, Dark/Light lab themes, cloud
            saves on MongoDB Atlas, and MCP v2.0 AI builder.
          </p>
          <span className="inline-flex items-center gap-1 mt-3 text-xs font-bold text-emerald-400 group-hover:translate-x-0.5 transition">
            Launch Sandbox <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </button>
      </section>
    </div>
  );
}
