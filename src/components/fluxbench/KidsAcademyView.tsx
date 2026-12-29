"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Eye,
  HelpCircle,
  Lightbulb,
  PlayCircle,
  Plus,
  RotateCcw,
  RotateCw,
  Trash2,
  Wand2,
  Waypoints,
  X,
} from "lucide-react";
import { ACADEMY_CURRICULUM, type AcademyBuildStep } from "@/lib/sim/academyCurriculum";
import { playStepSuccessChime, playTone } from "@/lib/sim/audio";
import { COMPONENT_KNOWLEDGE } from "@/lib/sim/knowledge";
import { CIRCUIT_PRESETS, KIDS_GALLERY_CARDS } from "@/lib/sim/presets";
import { isBatteryOrSource } from "@/lib/sim/solver";
import type {
  CanvasDrawing,
  CanvasLabel,
  CircuitComponent,
  CircuitProject,
  CircuitWire,
  ComponentKind,
  EnvironmentState,
  SimTelemetry,
} from "@/lib/sim/types";
import { BreadboardCanvas } from "./BreadboardCanvas";
import { ComponentThumbnail } from "./ComponentThumbnail";
import { TutorialVideoCard } from "./TutorialVideoCard";

export interface AcademyPaletteOption {
  kind: ComponentKind;
  label: string;
  badge: string;
  ledColor?: string;
}

interface KidsAcademyViewProps {
  activeProject: CircuitProject;
  components: CircuitComponent[];
  wires: CircuitWire[];
  telemetry: SimTelemetry;
  env: EnvironmentState;
  isSimulating: boolean;
  selectedId: string | null;
  selectedWireId: string | null;
  wireMode: boolean;
  orthogonalWires: boolean;
  activeWireColor: string;
  allPaletteOptions: AcademyPaletteOption[];
  onSelectComponent: (id: string | null) => void;
  onSelectWire: (id: string | null) => void;
  onToggleWireMode: () => void;
  onToggleOrthogonalWires: () => void;
  onChangeWireColor: (hex: string) => void;
  onStartBlankQuest: (presetId: string) => void;
  onLoadFinishedPreset: (presetId: string) => void;
  onAddBlueprintComponent: (blueprint: CircuitComponent) => void;
  onAddGenericKind: (kind: ComponentKind) => void;
  onApplyStepHelper: (
    compsToAdd: CircuitComponent[],
    wiresToAdd: CircuitWire[]
  ) => void;
  onMoveComponent: (id: string, x: number, y: number) => void;
  onConnectPins: (
    from: { compId: string; pin: string },
    to: { compId: string; pin: string },
    waypoints?: { x: number; y: number }[]
  ) => void;
  onToggleInteractive: (id: string) => void;
  onRotateSelected: () => void;
  onDeleteSelected: () => void;
  onUpdateCompValue: (id: string, val: number) => void;
  onUpdateCompParam: (
    id: string,
    patch: Partial<NonNullable<CircuitComponent["params"]>>
  ) => void;
  onChangeEnv: (patch: Partial<EnvironmentState>) => void;
  onChangePsuVoltage: (v: number) => void;
  onToggleSim: () => void;
  onLaunchMcp: () => void;
  breadboardCols?: number;
  onChangeBreadboardCols?: (cols: number) => void;
  drawings?: CanvasDrawing[];
  labels?: CanvasLabel[];
  onAddDrawing?: (d: CanvasDrawing) => void;
  onAddLabel?: (l: CanvasLabel) => void;
}

const BANANA_KEYS = [
  { idx: 0, note: "C4", hz: 261.63, label: "Do" },
  { idx: 1, note: "E4", hz: 329.63, label: "Mi" },
  { idx: 2, note: "G4", hz: 392.0, label: "Sol" },
  { idx: 3, note: "C5", hz: 523.25, label: "Do!" },
];

const WIRE_SWATCHES = [
  { name: "Red (+)", hex: "#ef4444" },
  { name: "Blue (−)", hex: "#3b82f6" },
  { name: "Cyan", hex: "#22d3ee" },
  { name: "Amber", hex: "#f59e0b" },
  { name: "Green", hex: "#10b981" },
  { name: "Violet", hex: "#8b5cf6" },
];

const DIFFICULTY_RANK: Record<string, number> = {
  Starter: 0,
  Beginner: 1,
  Intermediate: 2,
  Advanced: 3,
  Pro: 4,
};

const LEVEL_META: Record<string, { label: string; short: string; badge: string }> = {
  Starter: { label: "Level 1 · Starter", short: "L1", badge: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  Beginner: { label: "Level 2 · Beginner", short: "L2", badge: "bg-sky-100 text-sky-800 border-sky-200" },
  Intermediate: { label: "Level 3 · Intermediate", short: "L3", badge: "bg-amber-100 text-amber-800 border-amber-200" },
  Advanced: { label: "Level 4 · Advanced", short: "L4", badge: "bg-rose-100 text-rose-800 border-rose-200" },
  Pro: { label: "Level 5 · Pro Lab", short: "L5", badge: "bg-violet-100 text-violet-800 border-violet-200" },
};

/** Clear concept-taught labels so learners immediately know what each lesson covers. */
const COURSE_CONCEPTS: Record<string, string[]> = {
  "van-cargo-door-alarm": ["12V SPDT 30/87a", "One-Shot Timer", "Dual Isolated Reed"],
  "breadboard-basics-quest": ["Breadboard", "Power Rails", "5-Hole Strips"],
  "coin-flashlight-quest": ["Series Loop", "Switch Control", "No Breadboard"],
  "solar-sunbeam-lamp": ["Solar Power", "DC Loop", "Current Limiting"],
  "solar-supercap-bank": ["Energy Storage", "Blocking Diode", "RC Charging"],
  "traffic-light-quest": ["Digital Output", "Sequential Timing", "Multi-LED"],
  "car-horn-button-quest": ["Digital Input", "Overcurrent Fuse", "12V Power"],
  "car-headlight-delay": ["Relay Switching", "Timed Delay", "12V Load"],
  "car-usb-buck-charger": ["Voltage Regulation", "Buck Converter", "I2C Display"],
  "laser-tripwire-quest": ["Analog Input", "Voltage Divider", "Light Sensing"],
  "banana-piano-quest": ["Touch Input", "Tone / PWM", "Audio Output"],
  "smart-plant-mcp": ["Moisture Sensing", "MOSFET Driver", "Automation"],
  "buck-thermal-lab": ["Thermal Physics", "MOSFET Gate", "Motor Driver"],
};

function deriveConcepts(presetId: string, tags: string[]): string[] {
  if (COURSE_CONCEPTS[presetId]) return COURSE_CONCEPTS[presetId];
  const lower = `${presetId} ${tags.join(" ")}`.toLowerCase();
  const out: string[] = [];
  if (lower.includes("and") || lower.includes("or") || lower.includes("xor") || lower.includes("not") || lower.includes("logic")) out.push("Logic Gates");
  if (lower.includes("pwm") || lower.includes("dimmer") || lower.includes("servo")) out.push("PWM Output");
  if (lower.includes("pot") || lower.includes("ldr") || lower.includes("temp") || lower.includes("ultrasonic") || lower.includes("moisture") || lower.includes("pir")) out.push("Sensor Input");
  if (lower.includes("555") || lower.includes("timer") || lower.includes("delay") || lower.includes("cap")) out.push("Timing / RC");
  if (lower.includes("motor") || lower.includes("relay") || lower.includes("l293")) out.push("Motor / Relay");
  if (lower.includes("led") || lower.includes("matrix") || lower.includes("rgb") || lower.includes("neopixel")) out.push("Digital Output");
  if (lower.includes("buzzer") || lower.includes("horn") || lower.includes("sound") || lower.includes("mic")) out.push("Audio");
  if (lower.includes("solar") || lower.includes("buck") || lower.includes("battery")) out.push("Power Systems");
  if (lower.includes("lcd") || lower.includes("oled") || lower.includes("7-seg")) out.push("Display / I2C");
  if (out.length === 0) out.push("Circuit Fundamentals");
  return out.slice(0, 3);
}

export function KidsAcademyView({
  activeProject,
  components,
  wires,
  telemetry,
  env,
  isSimulating,
  selectedId,
  selectedWireId,
  wireMode,
  orthogonalWires,
  activeWireColor,
  allPaletteOptions,
  onSelectComponent,
  onSelectWire,
  onToggleWireMode,
  onToggleOrthogonalWires,
  onChangeWireColor,
  onStartBlankQuest,
  onLoadFinishedPreset,
  onAddBlueprintComponent,
  onAddGenericKind,
  onApplyStepHelper,
  onMoveComponent,
  onConnectPins,
  onToggleInteractive,
  onRotateSelected,
  onDeleteSelected,
  onUpdateCompValue,
  onUpdateCompParam,
  onChangeEnv,
  onChangePsuVoltage,
  onToggleSim,
  onLaunchMcp,
  breadboardCols = 22,
  onChangeBreadboardCols,
  drawings = [],
  labels = [],
  onAddDrawing,
  onAddLabel,
}: KidsAcademyViewProps) {
  const [subView, setSubView] = useState<"hub" | "quest">("hub");
  const [filter, setFilter] = useState<string>("All");
  const [showTutorialVideo, setShowTutorialVideo] = useState(true);
  const [codeTab, setCodeTab] = useState<"blocks" | "arduino" | "python">("blocks");
  const [trayTab, setTrayTab] = useState<"course" | "all">("course");
  const [traySearch, setTraySearch] = useState("");
  const [showGhosts, setShowGhosts] = useState(true);
  const [drawMode, setDrawMode] = useState(false);
  const [labelMode, setLabelMode] = useState(false);
  const [infoKind, setInfoKind] = useState<ComponentKind | null>(null);
  const [pianoPlayed, setPianoPlayed] = useState(false);
  const [thresholdVal, setThresholdVal] = useState<number>(
    activeProject.blocks.thresholdValue ?? 300
  );

  const startQuest = (presetId: string) => {
    setPianoPlayed(false);
    setTrayTab("course");
    onStartBlankQuest(presetId);
    setSubView("quest");
  };

  const buildSteps: AcademyBuildStep[] = useMemo(
    () => ACADEMY_CURRICULUM[activeProject.id] ?? ACADEMY_CURRICULUM["traffic-light-quest"],
    [activeProject.id]
  );

  const hottestTemp = useMemo(
    () =>
      Math.max(
        ...Object.values(telemetry.componentStats).map((s) => s.tempC),
        env.ambientTempC
      ),
    [telemetry.componentStats, env.ambientTempC]
  );

  const checkCtx = useMemo(
    () => ({
      components,
      wires,
      telemetry,
      env,
      isSimulating,
      pianoPlayed,
      hottestTemp,
    }),
    [components, wires, telemetry, env, isSimulating, pianoPlayed, hottestTemp]
  );

  const stepStatuses = useMemo(
    () => buildSteps.map((s) => s.check(checkCtx)),
    [buildSteps, checkCtx]
  );

  const completedCount = stepStatuses.filter(Boolean).length;
  const pct = Math.round((completedCount / Math.max(1, buildSteps.length)) * 100);
  const activeStepIdx = stepStatuses.findIndex((done) => !done);
  const activeStep = activeStepIdx >= 0 ? buildSteps[activeStepIdx] : null;

  const selectedComp = useMemo(
    () => components.find((c) => c.id === selectedId) ?? null,
    [components, selectedId]
  );
  const selectedWire = useMemo(
    () => wires.find((w) => w.id === selectedWireId) ?? null,
    [wires, selectedWireId]
  );

  // Subtle visual ghost targets on the breadboard for the CURRENT step's unplaced parts
  const guideGhosts = useMemo(() => {
    if (!showGhosts || !activeStep) return [];
    const existingIds = new Set(components.map((c) => c.id));
    const kindCounts = new Map<ComponentKind, number>();
    for (const c of components) {
      if (c.placed !== false) kindCounts.set(c.kind, (kindCounts.get(c.kind) ?? 0) + 1);
    }
    const blueprintSeenByKind = new Map<ComponentKind, number>();
    const ghosts: { id: string; label: string; x: number; y: number }[] = [];

    for (const bpId of activeStep.blueprintCompIds) {
      if (existingIds.has(bpId)) continue;
      const bp = activeProject.components.find((c) => c.id === bpId);
      if (!bp) continue;
      const seenSoFar = blueprintSeenByKind.get(bp.kind) ?? 0;
      blueprintSeenByKind.set(bp.kind, seenSoFar + 1);
      // If the kid already added enough of this kind freely, don't clutter with a ghost
      if ((kindCounts.get(bp.kind) ?? 0) > seenSoFar) continue;
      ghosts.push({ id: bp.id, label: bp.label, x: bp.x, y: bp.y });
    }
    return ghosts;
  }, [showGhosts, activeStep, components, activeProject.components]);

  // Optional gentle helper: place & wire ONLY the current step's missing blueprint parts/wires
  const handleHelpWithActiveStep = (step: AcademyBuildStep) => {
    const existingCompIds = new Set(components.map((c) => c.id));
    const compsToAdd: CircuitComponent[] = [];
    for (const bpId of step.blueprintCompIds) {
      if (existingCompIds.has(bpId)) continue;
      const bp = activeProject.components.find((c) => c.id === bpId);
      if (bp) {
        compsToAdd.push({
          ...bp,
          placed: true,
          optionalDropZone: false,
          params: bp.params ? { ...bp.params } : undefined,
        });
        existingCompIds.add(bp.id);
      }
    }

    // Also make sure any endpoint component referenced by step wires exists (e.g. if user renamed/added freely)
    const wiresToAdd: CircuitWire[] = [];
    const existingWireIds = new Set(wires.map((w) => w.id));
    for (const wId of step.blueprintWireIds) {
      if (existingWireIds.has(wId)) continue;
      const bw = activeProject.wires.find((w) => w.id === wId);
      if (!bw) continue;
      // Ensure referenced components exist on board
      for (const endId of [bw.fromComp, bw.toComp]) {
        if (endId === "__breadboard__" || existingCompIds.has(endId)) continue;
        const bp = activeProject.components.find((c) => c.id === endId);
        if (bp) {
          compsToAdd.push({
            ...bp,
            placed: true,
            optionalDropZone: false,
            params: bp.params ? { ...bp.params } : undefined,
          });
          existingCompIds.add(bp.id);
        }
      }
      wiresToAdd.push({ ...bw });
    }

    onApplyStepHelper(compsToAdd, wiresToAdd);
    if (env.soundEnabled) playStepSuccessChime();
  };

  const triggerBananaKey = (idx: number, hz: number) => {
    setPianoPlayed(true);
    onChangeEnv({ activePianoKey: idx });
    playTone(hz, 280, "triangle");
    setTimeout(() => {
      onChangeEnv({ activePianoKey: null });
    }, 300);
  };

  if (subView === "hub") {
    const filters = ["All", "Starter", "Beginner", "Intermediate", "Advanced", "Pro"];
    const sortedCards = [...KIDS_GALLERY_CARDS].sort(
      (a, b) => (DIFFICULTY_RANK[a.difficulty] ?? 9) - (DIFFICULTY_RANK[b.difficulty] ?? 9)
    );
    const cards =
      filter === "All"
        ? sortedCards
        : sortedCards.filter((c) => c.difficulty === filter);

    return (
      <div className="space-y-5 text-slate-900">
        {/* Hero Banner (Learning Academy — open to all ages) */}
        <div className="rounded-3xl bg-gradient-to-r from-teal-700 via-cyan-700 to-slate-900 p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-xs font-semibold">
              <span>FluxBench Learning Academy</span>
              <span>•</span>
              <span>{KIDS_GALLERY_CARDS.length} Guided Labs</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Learn Electronics Step by Step
            </h2>
            <p className="text-sm text-white/90 leading-relaxed">
              Ordered from simple starter loops to sensors, motors, logic gates, and power systems.
              Every lab starts cleanly at <strong>0%</strong> so you place, wire, and verify every
              component yourself.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                onClick={() => startQuest("coin-flashlight-quest")}
                className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm shadow cursor-pointer"
              >
                Start #1: Flashlight Loop
              </button>
              <button
                onClick={() => startQuest("van-cargo-door-alarm")}
                className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-sm shadow cursor-pointer"
              >
                L4 Advanced: Van Door Alarm
              </button>
              <button
                onClick={() => startQuest("breadboard-basics-quest")}
                className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-semibold text-sm cursor-pointer"
              >
                Optional: Breadboard Basics
              </button>
              <button
                onClick={() => startQuest("solar-sunbeam-lamp")}
                className="px-4 py-2 rounded-xl bg-white text-teal-900 hover:bg-teal-50 font-bold text-sm shadow cursor-pointer"
              >
                Solar Panel Lab
              </button>
              <button
                onClick={() => startQuest("car-headlight-delay")}
                className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-semibold text-sm cursor-pointer"
              >
                12V Delay Relay Lab
              </button>
            </div>
          </div>

          {/* Clean preview of core starter components */}
          <div className="hidden md:grid grid-cols-2 gap-2.5 bg-slate-950/35 border border-white/15 rounded-2xl p-3">
            <ComponentThumbnail kind="battery_9v" className="w-16 h-12" />
            <ComponentThumbnail kind="resistor" className="w-16 h-12" />
            <ComponentThumbnail kind="led" ledColor="emerald" className="w-16 h-12" />
            <ComponentThumbnail kind="solar_panel" className="w-16 h-12" />
          </div>
        </div>

        {/* Getting Started Video Tutorial (Water Analogy, Breadboard & Wiring) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <PlayCircle className="w-4 h-4 text-teal-600" />
              <span>Start Here: How to Wire &amp; Use a Breadboard (Water Analogy Video)</span>
            </div>
            <button
              type="button"
              onClick={() => setShowTutorialVideo((v) => !v)}
              className="text-xs font-semibold text-teal-700 hover:underline cursor-pointer"
            >
              {showTutorialVideo ? "Hide video" : "Show video"}
            </button>
          </div>
          {showTutorialVideo && (
            <TutorialVideoCard
              theme="light"
              compact
              onStartBuilding={() => startQuest("coin-flashlight-quest")}
            />
          )}
        </div>

        {/* Multi-Tier Level Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {filters.map((f) => {
              const count =
                f === "All"
                  ? sortedCards.length
                  : sortedCards.filter((c) => c.difficulty === f).length;
              if (f !== "All" && count === 0) return null;
              const label = f === "All" ? `All ${count} Labs` : `${LEVEL_META[f]?.label ?? f} (${count})`;
              return (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                    filter === f
                      ? "bg-teal-700 text-white shadow-sm"
                      : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <button
            onClick={() => setSubView("quest")}
            className="text-xs font-semibold text-teal-700 hover:underline cursor-pointer"
          >
            Resume Current Workbench →
          </button>
        </div>

        {/* Learning Academy Labs Grid — real component previews & concept tags */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cards.map((card) => {
            const stepCount = (ACADEMY_CURRICULUM[card.presetId] ?? []).length;
            const preset = CIRCUIT_PRESETS.find((p) => p.id === card.presetId);
            const previewParts = (preset?.components ?? []).slice(0, 4);
            const concepts = deriveConcepts(card.presetId, preset?.tags ?? []);
            return (
              <div
                key={card.id}
                onClick={() => startQuest(card.presetId)}
                className="group rounded-2xl bg-white border border-slate-200 hover:border-teal-500 hover:shadow-lg transition p-4 flex flex-col justify-between gap-3 cursor-pointer"
              >
                {/* Real primary-component schematic strip instead of generic emoji tiles */}
                <div className="relative h-28 rounded-xl bg-[#0e1524] border border-slate-800 flex items-center justify-center gap-2 px-3 overflow-hidden group-hover:border-cyan-500/50 transition">
                  <div
                    className="absolute inset-0 opacity-20 pointer-events-none"
                    style={{
                      backgroundImage: "radial-gradient(#475569 1px, transparent 1px)",
                      backgroundSize: "14px 14px",
                    }}
                  />
                  {previewParts.length > 0 ? (
                    previewParts.map((part, i) => (
                      <React.Fragment key={part.id}>
                        <div className="relative z-10 flex flex-col items-center gap-0.5 min-w-0">
                          <ComponentThumbnail
                            kind={part.kind}
                            ledColor={part.params?.ledColor}
                            className="w-12 h-10 drop-shadow"
                          />
                        </div>
                        {i < previewParts.length - 1 && (
                          <span className="relative z-10 w-3 h-[2px] bg-cyan-400/60 shrink-0 rounded-full" />
                        )}
                      </React.Fragment>
                    ))
                  ) : (
                    <span className="text-4xl">{card.emoji}</span>
                  )}
                  <span className="absolute bottom-1.5 right-2 text-[10px] font-mono text-slate-400 bg-slate-950/70 px-1.5 py-0.5 rounded">
                    {preset?.components.length ?? 0} parts • {preset?.wires.length ?? 0} wires
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                    <span
                      className={`px-2 py-0.5 rounded-full border ${
                        LEVEL_META[card.difficulty]?.badge ?? "bg-slate-100 text-slate-700 border-slate-200"
                      }`}
                    >
                      {LEVEL_META[card.difficulty]?.short ?? card.difficulty} • {card.difficulty} • {card.time}
                    </span>
                    <span className="text-teal-700 font-mono">{stepCount} steps</span>
                  </div>
                  <h3 className="font-bold text-base text-slate-900">{card.title}</h3>
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {concepts.map((tag) => (
                      <span
                        key={tag}
                        className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                  <span className="text-xs font-semibold text-teal-700 group-hover:translate-x-0.5 transition">
                    Build From Scratch →
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">Starts at 0%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const hasLdr =
    activeProject.id === "laser-tripwire-quest" || components.some((c) => c.kind === "ldr");
  const isBananaPiano = activeProject.id === "banana-piano-quest";
  const isSmartPlant = activeProject.id === "smart-plant-mcp";
  const isTraffic = activeProject.id === "traffic-light-quest";
  const isThermalQuest = activeProject.id === "buck-thermal-lab";
  const hasSolar =
    activeProject.id.startsWith("solar-") || components.some((c) => c.kind === "solar_panel");
  const micComp = components.find((c) => c.kind === "sound_sensor");
  const pirComp = components.find((c) => c.kind === "pir_sensor");
  const joyComp = components.find((c) => c.kind === "joystick");
  const btnComp = components.find((c) => c.kind === "button");
  const delayComp = components.find((c) => c.kind === "delay_timer");
  const ultraComp = components.find((c) => c.kind === "ultrasonic");
  const matrixComp = components.find((c) => c.kind === "led_matrix");

  const dynamicPython = activeProject.firmwarePython.replace(
    /300|35/g,
    String(thresholdVal)
  );

  // Course-specific blueprint parts (exact parts needed for this course, highlighted when needed next)
  const usesBreadboard =
    activeProject.id === "breadboard-basics-quest" ||
    activeProject.wires.some(
      (w) => w.fromComp === "__breadboard__" || w.toComp === "__breadboard__"
    );
  const courseBlueprintParts = usesBreadboard &&
    !activeProject.components.some((c) => c.kind === "breadboard")
    ? [
        {
          id: "breadboard_1",
          kind: "breadboard" as ComponentKind,
          label: "Breadboard",
          x: 340,
          y: 196,
          schX: 340,
          schY: 196,
          value: 22,
          unit: "cols",
          pins: ["RAIL_TOP_POS@0"],
        },
        ...activeProject.components,
      ]
    : activeProject.components;
  const filteredAllParts = allPaletteOptions.filter(
    (p) =>
      p.label.toLowerCase().includes(traySearch.toLowerCase()) ||
      p.badge.toLowerCase().includes(traySearch.toLowerCase())
  );

  return (
    <div className="space-y-4 text-slate-900">
      {/* Quest Header Bar */}
      <div className="rounded-2xl bg-white border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSubView("hub")}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            ← All Courses
          </button>
          <div>
            <div className="font-bold text-sm flex items-center gap-2">
              <span>{activeProject.name}</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-teal-100 text-teal-800">
                Hands-On Build
              </span>
            </div>
            <div className="text-xs text-slate-500">{activeProject.subtitle}</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 text-xs mr-1">
            <div className="w-24 h-2.5 rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="font-mono font-bold text-emerald-700">
              {completedCount}/{buildSteps.length} ({pct}%)
            </span>
          </div>

          <button
            onClick={() => startQuest(activeProject.id)}
            title="Clear board and restart this course at 0%"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restart Blank</span>
          </button>

          <button
            onClick={() => onLoadFinishedPreset(activeProject.id)}
            title="Load the complete example circuit to see how everything connects"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-xs font-semibold text-sky-700 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>See Finished Example</span>
          </button>

          <button
            onClick={onToggleSim}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold text-white shadow-sm cursor-pointer ${
              isSimulating
                ? "bg-rose-500 hover:bg-rose-600"
                : "bg-emerald-500 hover:bg-emerald-600"
            }`}
          >
            {isSimulating ? "■ Stop Test" : "▶ Test My Circuit!"}
          </button>
        </div>
      </div>

      {/* Main Quest Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Step-by-Step Guided Coach (No Voice, Plain-English Visual Coach) */}
        <aside className="lg:col-span-4 space-y-3">
          {activeProject.kidExplainer && (
            <div className="rounded-2xl bg-sky-50 border border-sky-200 p-3.5 space-y-1 shadow-sm">
              <div className="text-[11px] font-bold text-sky-700 flex items-center gap-1.5">
                <span>🎯</span>
                <span>Friendly Coach: What We&apos;re Building</span>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">
                {activeProject.kidExplainer}
              </p>
            </div>
          )}
          <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-1.5">
                <Lightbulb className="w-4 h-4 text-amber-500" />
                <span>Step-by-Step Build Coach</span>
              </h3>
              <span
                className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${
                  pct === 100
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {pct === 100 ? "🎉 COURSE COMPLETE!" : `Step ${Math.min(buildSteps.length, (activeStepIdx < 0 ? buildSteps.length - 1 : activeStepIdx) + 1)} of ${buildSteps.length}`}
              </span>
            </div>

            <div className="space-y-2">
              {buildSteps.map((step, idx) => {
                const done = stepStatuses[idx];
                const isCurrent = idx === activeStepIdx;
                return (
                  <div
                    key={step.id}
                    className={`p-3 rounded-xl border text-xs space-y-1.5 transition ${
                      done
                        ? "bg-emerald-50/80 border-emerald-200 text-emerald-950"
                        : isCurrent
                        ? "bg-sky-50 border-sky-400 ring-2 ring-sky-200/70 text-slate-900 shadow-sm"
                        : "bg-slate-50 border-slate-200 text-slate-500 opacity-80"
                    }`}
                  >
                    <div className="font-bold flex items-center gap-2">
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <span
                          className={`w-4 h-4 rounded-full text-[10px] font-extrabold flex items-center justify-center shrink-0 ${
                            isCurrent
                              ? "bg-sky-600 text-white"
                              : "bg-slate-300 text-slate-700"
                          }`}
                        >
                          {idx + 1}
                        </span>
                      )}
                      <span className={done ? "line-through opacity-75" : ""}>
                        {step.title.replace(/^\d+\.\s*/, "")}
                      </span>
                    </div>

                    {(isCurrent || !done) && (
                      <div className="pl-6 space-y-1">
                        <p className="text-[11px] text-slate-700 leading-relaxed">
                          <strong className="text-sky-700">How:</strong> {step.howTo}
                        </p>
                        {isCurrent && (
                          <p className="text-[11px] text-slate-600 leading-relaxed bg-white/80 rounded-lg px-2 py-1 border border-sky-200/70">
                            <strong className="text-amber-700">Why:</strong> {step.why}
                          </p>
                        )}
                        {/* Exact Pin-to-Pin Wiring Checklist for the active step */}
                        {isCurrent && step.blueprintWireIds.length > 0 && (() => {
                          const formatEnd = (compId: string, pin: string) => {
                            if (compId === "__breadboard__") {
                              return `Breadboard (${pin.split("@")[0].replace("RAIL_TOP_POS", "Red +").replace("RAIL_TOP_NEG", "Blue −").replace("RAIL_BOT_POS", "Red +").replace("RAIL_BOT_NEG", "Blue −")})`;
                            }
                            const part = activeProject.components.find((p) => p.id === compId);
                            const shortName = (part?.label ?? compId).split(" (")[0];
                            return `${shortName} (${pin})`;
                          };
                          const stepWires = step.blueprintWireIds
                            .map((wId) => activeProject.wires.find((w) => w.id === wId))
                            .filter((w): w is CircuitWire => Boolean(w));
                          return (
                            <div className="rounded-lg bg-slate-50 border border-slate-300 p-2 space-y-1 text-[10.5px] font-mono text-slate-900">
                              <div className="text-[9.5px] font-sans font-bold uppercase tracking-wider text-teal-800 px-0.5">
                                Exact Wiring ({stepWires.length} {stepWires.length === 1 ? "wire" : "wires"})
                              </div>
                              {stepWires.map((bw) => {
                                // Match wires directly OR via the same breadboard strip/rail (e.g. any hole on RAIL_TOP_POS or same a-e/f-j column!)
                                const stripOf = (compId: string, pin: string): string => {
                                  if (compId === "__breadboard__") return `BB:${pin.split("@")[0]}`;
                                  return `${compId}:${pin}`;
                                };
                                const bwA = stripOf(bw.fromComp, bw.fromPin);
                                const bwB = stripOf(bw.toComp, bw.toPin);
                                const connected = wires.some((w) => {
                                  const wA = stripOf(w.fromComp, w.fromPin);
                                  const wB = stripOf(w.toComp, w.toPin);
                                  return (wA === bwA && wB === bwB) || (wA === bwB && wB === bwA);
                                });
                                return (
                                  <div
                                    key={bw.id}
                                    className={`flex items-center gap-1.5 rounded px-1.5 py-0.5 border ${
                                      connected
                                        ? "bg-emerald-50 border-emerald-300 text-emerald-900 line-through opacity-80"
                                        : "bg-white border-slate-200 text-slate-900"
                                    }`}
                                  >
                                    <span
                                      className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/15"
                                      style={{ backgroundColor: bw.color }}
                                    />
                                    <span className="truncate font-semibold">
                                      {formatEnd(bw.fromComp, bw.fromPin)} → {formatEnd(bw.toComp, bw.toPin)}
                                    </span>
                                    {connected && <span className="ml-auto font-bold text-emerald-700">✓</span>}
                                  </div>
                                );
                              })}
                            </div>
                          );
                        })()}
                      </div>
                    )}

                    {/* Optional Gentle Helper Button on the Active Step ONLY */}
                    {isCurrent &&
                      (step.blueprintCompIds.length > 0 || step.blueprintWireIds.length > 0) && (
                        <div className="pl-6 pt-1 flex flex-wrap items-center gap-2">
                          <button
                            onClick={() => handleHelpWithActiveStep(step)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-sky-100 border border-sky-300 text-sky-800 text-[11px] font-semibold cursor-pointer transition"
                            title="Stuck? Click to auto-place & wire just this step so you can see how it connects"
                          >
                            <Wand2 className="w-3 h-3" />
                            <span>Stuck? Show &amp; Wire This Step</span>
                          </button>
                        </div>
                      )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Selected Component / Wire Inspector OR How It Works Summary */}
          {selectedComp ? (
            <div className="rounded-2xl bg-white border-2 border-teal-400 p-4 space-y-2.5 shadow-sm text-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-10 h-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                    <ComponentThumbnail
                      kind={selectedComp.kind}
                      ledColor={selectedComp.params?.ledColor}
                      className="w-8 h-6"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 truncate">{selectedComp.label}</div>
                    <div className="text-[10px] font-mono text-slate-500">
                      {COMPONENT_KNOWLEDGE[selectedComp.kind]?.typicalSpec ?? selectedComp.kind}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={onRotateSelected}
                    title="Rotate 90° (Press R)"
                    className="p-1.5 rounded-lg bg-sky-100 hover:bg-sky-200 text-sky-800 cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={onDeleteSelected}
                    title="Remove component (Delete)"
                    className="p-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {selectedComp.kind === "resistor" && (
                <label className="block space-y-1 font-mono">
                  <div className="flex justify-between text-slate-600">
                    <span>Resistance</span>
                    <span className="font-bold text-slate-900">{selectedComp.value} Ω</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="10000"
                    step="10"
                    value={selectedComp.value}
                    onChange={(e) => onUpdateCompValue(selectedComp.id, Number(e.target.value))}
                    className="w-full accent-teal-600 cursor-pointer"
                  />
                </label>
              )}

              {isBatteryOrSource(selectedComp.kind) && (
                <label className="block space-y-1 font-mono">
                  <div className="flex justify-between text-slate-600">
                    <span>Voltage</span>
                    <span className="font-bold text-slate-900">{selectedComp.value.toFixed(1)} V</span>
                  </div>
                  <input
                    type="range"
                    min="1.5"
                    max="15"
                    step="0.5"
                    value={selectedComp.value}
                    onChange={(e) => onUpdateCompValue(selectedComp.id, Number(e.target.value))}
                    className="w-full accent-teal-600 cursor-pointer"
                  />
                </label>
              )}

              {selectedComp.kind === "led" && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600 font-semibold">LED Color:</span>
                  <div className="flex gap-1.5">
                    {(
                      [
                        ["rose", "#f43f5e"],
                        ["amber", "#f59e0b"],
                        ["emerald", "#10b981"],
                        ["cyan", "#22d3ee"],
                        ["violet", "#a855f7"],
                      ] as const
                    ).map(([name, hex]) => (
                      <button
                        key={name}
                        onClick={() => onUpdateCompParam(selectedComp.id, { ledColor: name })}
                        className={`w-4 h-4 rounded-full cursor-pointer ${
                          selectedComp.params?.ledColor === name ? "ring-2 ring-slate-900" : "opacity-80"
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {COMPONENT_KNOWLEDGE[selectedComp.kind] && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 space-y-1">
                  <div className="font-bold text-teal-700 text-[11px]">What does this part do?</div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    {COMPONENT_KNOWLEDGE[selectedComp.kind].summary}
                  </p>
                </div>
              )}
            </div>
          ) : selectedWire ? (
            <div className="rounded-2xl bg-white border-2 border-sky-400 p-4 space-y-2 shadow-sm text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sky-800">Selected Wire</span>
                <button
                  onClick={onDeleteSelected}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 font-semibold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Wire</span>
                </button>
              </div>
              <div className="font-mono text-[11px] text-slate-600">
                {selectedWire.fromComp}:{selectedWire.fromPin} → {selectedWire.toComp}:
                {selectedWire.toPin}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2 shadow-sm">
              <div className="text-xs font-bold text-sky-600">🎯 YOUR MISSION (WHAT WE&apos;RE BUILDING!)</div>
              <p className="text-xs text-slate-700 leading-relaxed">
                {activeProject.kidExplainer ??
                  "Add parts from the Parts Tray below, drag them onto the board, and click any glowing terminal dot to connect wires!"}
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1 text-xs font-mono">
                <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] text-slate-500">Current Flow</div>
                  <div className="font-bold text-teal-700">
                    {(telemetry.totalCurrentA * 1000).toFixed(1)} mA
                  </div>
                </div>
                <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] text-slate-500">Safety Check</div>
                  <div className="font-bold text-emerald-600">
                    {telemetry.drcIssues.length === 0
                      ? "KID-SAFE ✓"
                      : `${hottestTemp.toFixed(0)}°C WARN`}
                  </div>
                </div>
              </div>
            </div>
          )}
        </aside>

        {/* Right: Full Interactive Breadboard Simulator + Course Parts Tray + Toy Controls + Blocks */}
        <section className="lg:col-span-8 space-y-3">
          {/* Interactive Simulator Breadboard Card */}
          <div className="rounded-2xl bg-white border border-slate-200 p-3 space-y-2.5 shadow-sm">
            {/* Simulator Controls Row: Wire Tool, 90° Wires, Colors, Ghosts + Project Interactive Sliders */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={onToggleWireMode}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-semibold cursor-pointer ${
                    wireMode
                      ? "bg-amber-400 text-slate-950 border-amber-500"
                      : "bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700"
                  }`}
                >
                  <Waypoints className="w-3 h-3" />
                  <span>{wireMode ? "Wire Tool ON (W)" : "Wire Tool (W)"}</span>
                </button>

                <button
                  onClick={onToggleOrthogonalWires}
                  className={`px-2.5 py-1 rounded-full border font-semibold cursor-pointer ${
                    orthogonalWires
                      ? "bg-teal-600 text-white border-teal-600"
                      : "bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700"
                  }`}
                >
                  90° Wires
                </button>

                <button
                  onClick={() => {
                    setDrawMode((v) => !v);
                    setLabelMode(false);
                  }}
                  className={`px-2.5 py-1 rounded-full border font-semibold cursor-pointer ${
                    drawMode
                      ? "bg-sky-600 text-white border-sky-600"
                      : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300"
                  }`}
                  title="Dot-to-dot straight-line drawing tool (double-click to finish)"
                >
                  {drawMode ? "Drawing..." : "Draw"}
                </button>
                <button
                  onClick={() => {
                    setLabelMode((v) => !v);
                    setDrawMode(false);
                  }}
                  className={`px-2.5 py-1 rounded-full border font-semibold cursor-pointer ${
                    labelMode
                      ? "bg-violet-600 text-white border-violet-600"
                      : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300"
                  }`}
                  title="Click canvas to add a text annotation"
                >
                  Note
                </button>

                <button
                  onClick={() => setShowGhosts((g) => !g)}
                  className={`px-2.5 py-1 rounded-full border font-semibold cursor-pointer ${
                    showGhosts
                      ? "bg-sky-100 text-sky-800 border-sky-300"
                      : "bg-slate-100 text-slate-500 border-slate-200"
                  }`}
                  title="Show dashed placement hints for the current step"
                >
                  {showGhosts ? "Hints: ON" : "Hints: OFF"}
                </button>

                {/* Wire Color Picker */}
                <div className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-slate-100 border border-slate-200">
                  {WIRE_SWATCHES.map((ws) => (
                    <button
                      key={ws.hex}
                      title={`Wire Color: ${ws.name}`}
                      onClick={() => onChangeWireColor(ws.hex)}
                      className={`w-3.5 h-3.5 rounded-full transition cursor-pointer ${
                        activeWireColor === ws.hex
                          ? "ring-2 ring-slate-900 scale-110"
                          : "opacity-80 hover:opacity-100"
                      }`}
                      style={{ backgroundColor: ws.hex }}
                    />
                  ))}
                </div>
              </div>

              {/* Project-Specific Interactive Test Control */}
              <div className="flex flex-wrap items-center gap-2">
                {hasLdr && (
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-slate-600">🖐️ Hand:</span>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={env.beamBlockPct}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        onChangeEnv({ beamBlockPct: val, beamBlocked: val >= 50 });
                      }}
                      className="w-24 accent-rose-500 cursor-pointer"
                    />
                    <span
                      className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold ${
                        env.beamBlockPct >= 50
                          ? "bg-rose-100 text-rose-700"
                          : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      {env.beamBlockPct >= 50 ? "ALARM!" : "CLEAR"}
                    </span>
                  </div>
                )}

                {isSmartPlant && (
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-slate-600">💧 Soil:</span>
                    <input
                      type="range"
                      min="10"
                      max="90"
                      value={env.soilMoisturePct}
                      onChange={(e) => onChangeEnv({ soilMoisturePct: Number(e.target.value) })}
                      className="w-24 accent-teal-600 cursor-pointer"
                    />
                    <span className="font-mono font-bold text-teal-700">
                      {Math.round(env.soilMoisturePct)}%
                    </span>
                  </div>
                )}

                {isTraffic && (
                  <span className="px-2.5 py-1 rounded-full bg-slate-100 font-mono text-[11px] font-bold">
                    {env.trafficPhase === "GREEN"
                      ? "🟢 GREEN"
                      : env.trafficPhase === "YELLOW"
                      ? "🟡 YELLOW"
                      : "🔴 RED"}
                  </span>
                )}

                {isThermalQuest && (
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-slate-600">⚡ PSU:</span>
                    <input
                      type="range"
                      min="5"
                      max="14"
                      step="0.5"
                      value={telemetry.supplyVoltageV || 12}
                      onChange={(e) => onChangePsuVoltage(Number(e.target.value))}
                      className="w-24 accent-amber-500 cursor-pointer"
                    />
                    <span className="font-mono font-bold text-amber-700">
                      {telemetry.supplyVoltageV.toFixed(1)}V • {hottestTemp.toFixed(0)}°C
                    </span>
                  </div>
                )}

                {hasSolar && (
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-slate-600">☀️ Sunlight:</span>
                    <input
                      type="range"
                      min="0"
                      max="1000"
                      step="10"
                      value={env.lightLux}
                      onChange={(e) => onChangeEnv({ lightLux: Number(e.target.value) })}
                      className="w-24 accent-amber-500 cursor-pointer"
                    />
                    <span className="font-mono font-bold text-amber-700">
                      {Math.round(env.lightLux)} lx
                    </span>
                  </div>
                )}

                {micComp && (
                  <button
                    onClick={() =>
                      onUpdateCompParam(micComp.id, { soundClap: !micComp.params?.soundClap })
                    }
                    className={`px-2.5 py-1 rounded-full font-bold text-[11px] cursor-pointer ${
                      micComp.params?.soundClap
                        ? "bg-amber-400 text-slate-950"
                        : "bg-violet-100 hover:bg-violet-200 text-violet-800 border border-violet-300"
                    }`}
                  >
                    {micComp.params?.soundClap ? "👏 CLAP ON!" : "👏 Clap!"}
                  </button>
                )}

                {pirComp && (
                  <button
                    onClick={() =>
                      onUpdateCompParam(pirComp.id, {
                        motionDetected: !pirComp.params?.motionDetected,
                      })
                    }
                    className={`px-2.5 py-1 rounded-full font-bold text-[11px] cursor-pointer ${
                      pirComp.params?.motionDetected
                        ? "bg-rose-500 text-white"
                        : "bg-teal-100 hover:bg-teal-200 text-teal-800 border border-teal-300"
                    }`}
                  >
                    {pirComp.params?.motionDetected ? "🚨 MOTION!" : "👋 Trigger Motion"}
                  </button>
                )}

                {joyComp && (
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-slate-600">🕹️ Joystick X:</span>
                    <input
                      type="range"
                      min="-100"
                      max="100"
                      value={joyComp.params?.joystickX ?? 0}
                      onChange={(e) =>
                        onUpdateCompParam(joyComp.id, { joystickX: Number(e.target.value) })
                      }
                      className="w-24 accent-sky-600 cursor-pointer"
                    />
                    <span className="font-mono font-bold text-sky-700">
                      {joyComp.params?.joystickX ?? 0}%
                    </span>
                  </div>
                )}

                {btnComp && !isBananaPiano && (
                  <button
                    onClick={() => onToggleInteractive(btnComp.id)}
                    className={`px-2.5 py-1 rounded-full font-bold text-[11px] cursor-pointer ${
                      btnComp.params?.pressed
                        ? "bg-rose-500 text-white"
                        : "bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300"
                    }`}
                  >
                    {btnComp.params?.pressed ? "● Button PRESSED" : "○ Press Button"}
                  </button>
                )}

                {delayComp && (
                  <button
                    onClick={() => onToggleInteractive(delayComp.id)}
                    className="px-2.5 py-1 rounded-full bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-900 font-bold text-[11px] cursor-pointer"
                  >
                    ⏱️ Trigger Delay Timer
                  </button>
                )}

                {ultraComp && (
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-slate-600">📡 Distance:</span>
                    <input
                      type="range"
                      min="5"
                      max="150"
                      value={ultraComp.params?.distanceCm ?? 42}
                      onChange={(e) =>
                        onUpdateCompParam(ultraComp.id, { distanceCm: Number(e.target.value) })
                      }
                      className="w-24 accent-indigo-600 cursor-pointer"
                    />
                    <span className="font-mono font-bold text-indigo-700">
                      {ultraComp.params?.distanceCm ?? 42} cm
                    </span>
                  </div>
                )}

                {matrixComp && (
                  <div className="flex items-center gap-1">
                    {(["smile", "heart", "wave"] as const).map((pat) => (
                      <button
                        key={pat}
                        onClick={() => onUpdateCompParam(matrixComp.id, { matrixPattern: pat })}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize cursor-pointer ${
                          (matrixComp.params?.matrixPattern ?? "smile") === pat
                            ? "bg-rose-500 text-white"
                            : "bg-slate-100 text-slate-700 border border-slate-200"
                        }`}
                      >
                        {pat}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* FULL INTERACTIVE BREADBOARD CANVAS (Drag, Rotate, Wire, Auto-Plug, Delete!) */}
            <BreadboardCanvas
              components={components}
              wires={wires}
              telemetry={telemetry}
              env={env}
              selectedId={selectedId}
              selectedWireId={selectedWireId}
              onSelectComponent={onSelectComponent}
              onSelectWire={onSelectWire}
              onMoveComponent={onMoveComponent}
              onConnectPins={onConnectPins}
              onToggleInteractive={onToggleInteractive}
              isSimulating={isSimulating}
              showCurrentFlow={true}
              showThermal={isThermalQuest}
              showVoltages={false}
              showProbes={true}
              kidsTheme={true}
              wireMode={wireMode}
              orthogonalWires={orthogonalWires}
              activeWireColor={activeWireColor}
              guideGhosts={guideGhosts}
              breadboardCols={breadboardCols}
              onChangeBreadboardCols={onChangeBreadboardCols}
              drawings={drawings}
              labels={labels}
              drawMode={drawMode}
              labelMode={labelMode}
              onAddDrawing={onAddDrawing}
              onAddLabel={(l) => {
                onAddLabel?.(l);
                setLabelMode(false);
              }}
            />

            {/* Interactive 4-Key Musical Banana Piano Deck */}
            {activeProject.id === "van-cargo-door-alarm" && (() => {
              const ign = components.find((c) => c.kind === "ignition_switch");
              const door = components.find((c) => c.kind === "dual_door_sensor");
              const s1 = components.find((c) => c.id === "s1");
              const t1 = components.find((c) => c.kind === "oneshot_timer");
              const standbyMa = t1?.params?.standbyMa ?? 5;
              const armed = s1?.params?.closed !== false && (ign?.params?.ignitionPos ?? "OFF") === "OFF";
              const totalDrawMa = 25 + (armed ? standbyMa : 0);
              const daysReserve = (37.5 / (totalDrawMa / 1000) / 24).toFixed(1);
              return (
                <div className="rounded-xl bg-slate-900 border border-slate-700 p-3 text-xs text-slate-200 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-amber-300">🚐 Live Bench Controls &amp; 75Ah Parasitic Draw</span>
                    <span className="font-mono text-[11px] text-emerald-300">
                      Draw: {totalDrawMa} mA • ~{daysReserve} days to 50% reserve
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {(["OFF", "ACC", "RUN", "START"] as const).map((pos) => (
                      <button
                        key={pos}
                        type="button"
                        disabled={!ign}
                        onClick={() => ign && onUpdateCompParam(ign.id, { ignitionPos: pos })}
                        className={`px-2.5 py-1 rounded-lg font-mono font-bold text-[11px] cursor-pointer border disabled:opacity-40 ${
                          (ign?.params?.ignitionPos ?? "OFF") === pos
                            ? "bg-amber-400 text-slate-950 border-amber-300"
                            : "bg-slate-800 text-slate-300 border-slate-600"
                        }`}
                      >
                        KEY: {pos}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={!s1}
                      onClick={() => s1 && onUpdateCompParam(s1.id, { closed: s1.params?.closed === false })}
                      className={`px-2.5 py-1 rounded-lg font-bold text-[11px] cursor-pointer border disabled:opacity-40 ${
                        s1?.params?.closed !== false
                          ? "bg-emerald-500 text-slate-950 border-emerald-400"
                          : "bg-slate-800 text-slate-300 border-slate-600"
                      }`}
                    >
                      S1 ARM: {s1?.params?.closed !== false ? "ON" : "OFF"}
                    </button>
                    <button
                      type="button"
                      disabled={!door}
                      onClick={() => door && onUpdateCompParam(door.id, { doorOpen: !door.params?.doorOpen })}
                      className={`px-2.5 py-1 rounded-lg font-bold text-[11px] cursor-pointer border disabled:opacity-40 ${
                        door?.params?.doorOpen
                          ? "bg-rose-500 text-white border-rose-400"
                          : "bg-slate-800 text-slate-300 border-slate-600"
                      }`}
                    >
                      DOOR: {door?.params?.doorOpen ? "OPEN" : "CLOSED"}
                    </button>
                    <select
                      value={standbyMa}
                      disabled={!t1}
                      onChange={(e) => t1 && onUpdateCompParam(t1.id, { standbyMa: Number(e.target.value) })}
                      className="rounded-lg bg-slate-800 border border-slate-600 px-2 py-1 font-mono text-[11px] text-cyan-300 cursor-pointer"
                    >
                      <option value={0}>0 mA (Disarmed)</option>
                      <option value={2}>2 mA T1</option>
                      <option value={5}>5 mA T1</option>
                      <option value={20}>20 mA T1</option>
                      <option value={50}>50 mA T1</option>
                    </select>
                  </div>
                </div>
              );
            })()}
            {isBananaPiano && (
              <div className="grid grid-cols-4 gap-2 pt-1">
                {BANANA_KEYS.map((k) => {
                  const pressed = env.activePianoKey === k.idx;
                  return (
                    <button
                      key={k.note}
                      onClick={() => triggerBananaKey(k.idx, k.hz)}
                      className={`py-2.5 rounded-xl border-2 font-bold text-xs sm:text-sm transition flex flex-col items-center gap-0.5 cursor-pointer ${
                        pressed
                          ? "bg-amber-400 border-amber-600 text-slate-950 scale-95 shadow-inner"
                          : "bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-950 shadow-sm"
                      }`}
                    >
                      <span className="text-xl">🍌</span>
                      <span>
                        {k.note} ({k.label})
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Interactive Parts Tray Right Below the Breadboard (Add Any Part Like Real Simulator!) */}
          <div className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-2.5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-xs">
                <button
                  onClick={() => setTrayTab("course")}
                  className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                    trayTab === "course" ? "bg-teal-600 text-white" : "text-slate-600"
                  }`}
                >
                  Course Parts ({courseBlueprintParts.length})
                </button>
                <button
                  onClick={() => setTrayTab("all")}
                  className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                    trayTab === "all" ? "bg-teal-600 text-white" : "text-slate-600"
                  }`}
                >
                  All Simulator Parts ({allPaletteOptions.length})
                </button>
              </div>

              {trayTab === "all" ? (
                <input
                  type="text"
                  value={traySearch}
                  onChange={(e) => setTraySearch(e.target.value)}
                  placeholder="Search parts (led, battery, buzzer, 555...)"
                  className="w-56 rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1 text-xs focus:outline-none focus:border-teal-500"
                />
              ) : (
                <span className="text-[11px] text-slate-500">
                  Click any part to add it to your breadboard • Drag to move • Press{" "}
                  <kbd className="px-1 rounded bg-slate-100 border border-slate-300 font-mono">R</kbd> to rotate
                </span>
              )}
            </div>

            {trayTab === "course" ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2">
                {courseBlueprintParts.map((bp) => {
                  const isPlaced = components.some((c) => c.id === bp.id);
                  const isNeededNow = Boolean(
                    activeStep &&
                      !isPlaced &&
                      (activeStep.blueprintCompIds.includes(bp.id) ||
                        activeStep.neededKinds.includes(bp.kind))
                  );
                  return (
                    <div
                      key={bp.id}
                      onClick={() => onAddBlueprintComponent(bp)}
                      className={`group relative rounded-xl p-2 border text-center flex flex-col items-center justify-between gap-1 transition cursor-pointer ${
                        isNeededNow
                          ? "bg-sky-50 border-sky-400 ring-2 ring-sky-200 hover:bg-sky-100"
                          : isPlaced
                          ? "bg-emerald-50/70 border-emerald-200 hover:border-emerald-400"
                          : "bg-slate-50 border-slate-200 hover:border-teal-400 hover:bg-white"
                      }`}
                    >
                      {isNeededNow && (
                        <span className="absolute -top-2 left-1/2 -translate-x-1/2 px-1.5 py-0.2 rounded-full bg-sky-600 text-white text-[9px] font-extrabold whitespace-nowrap shadow">
                          ADD NEXT
                        </span>
                      )}
                      {isPlaced && (
                        <span className="absolute top-1 left-1.5 text-[10px] font-bold text-emerald-700">
                          ✓
                        </span>
                      )}
                      <button
                        type="button"
                        title={`What is ${bp.label}?`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setInfoKind(bp.kind);
                        }}
                        className="absolute top-1 right-1 p-0.5 rounded-md text-slate-400 hover:text-violet-700 hover:bg-violet-100 transition cursor-pointer"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                      </button>
                      <div className="h-10 flex items-center justify-center group-hover:scale-105 transition-transform">
                        <ComponentThumbnail
                          kind={bp.kind}
                          ledColor={bp.params?.ledColor}
                          className="w-14 h-9"
                        />
                      </div>
                      <div className="text-[11px] font-bold text-slate-800 truncate w-full">
                        {bp.label}
                      </div>
                      <div className="text-[9px] font-semibold text-teal-700 inline-flex items-center gap-0.5">
                        <Plus className="w-2.5 h-2.5" />
                        <span>{isPlaced ? "Add Another" : "Place on Board"}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2 max-h-[260px] overflow-y-auto pr-1">
                {filteredAllParts.map((item) => (
                  <div
                    key={`${item.kind}-${item.label}`}
                    onClick={() => onAddGenericKind(item.kind)}
                    className="group relative rounded-xl bg-slate-50 hover:bg-white border border-slate-200 hover:border-teal-400 p-2 flex flex-col items-center gap-1 transition cursor-pointer"
                  >
                    <button
                      type="button"
                      title={`What is ${item.label}?`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setInfoKind(item.kind);
                      }}
                      className="absolute top-1 right-1 p-0.5 rounded-md text-slate-400 hover:text-violet-700 hover:bg-violet-100 transition cursor-pointer"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                    </button>
                    <ComponentThumbnail
                      kind={item.kind}
                      ledColor={item.ledColor}
                      className="w-12 h-9"
                    />
                    <div className="text-[10px] font-bold text-slate-800 truncate w-full text-center">
                      {item.label}
                    </div>
                    <span className="text-[9px] font-mono text-teal-700">{item.badge}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Component Info Modal (opened by clicking "?" on any Academy part card) */}
          {infoKind && COMPONENT_KNOWLEDGE[infoKind] && (
            <div
              className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
              onClick={() => setInfoKind(null)}
            >
              <div
                className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-3 text-slate-900"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-12 rounded-xl bg-slate-900 flex items-center justify-center shrink-0">
                      <ComponentThumbnail kind={infoKind} className="w-12 h-10" />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900">
                        {COMPONENT_KNOWLEDGE[infoKind].title}
                      </h3>
                      <span className="text-[11px] font-mono text-teal-700">
                        {COMPONENT_KNOWLEDGE[infoKind].typicalSpec}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInfoKind(null)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-2 text-xs leading-relaxed text-slate-700">
                  <p>{COMPONENT_KNOWLEDGE[infoKind].summary}</p>
                  <div className="rounded-xl bg-teal-50 border border-teal-200 p-2.5">
                    <strong className="text-teal-900">How to wire it:</strong>{" "}
                    {COMPONENT_KNOWLEDGE[infoKind].howToUse}
                  </div>
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5">
                    <strong className="text-amber-900">Think of it like:</strong>{" "}
                    {COMPONENT_KNOWLEDGE[infoKind].analogy}
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => setInfoKind(null)}
                    className="px-4 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer"
                  >
                    Got it!
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Interactive Code Lab: Visual Blocks ⇄ Arduino C++ ⇄ MicroPython */}
          <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-sm">💻 Interactive Code Lab: Blocks ⇄ Arduino C++ ⇄ Python</span>
              <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-xs">
                <button
                  onClick={() => setCodeTab("blocks")}
                  className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                    codeTab === "blocks" ? "bg-teal-600 text-white" : "text-slate-600"
                  }`}
                >
                  🧩 Visual Blocks
                </button>
                <button
                  onClick={() => setCodeTab("arduino")}
                  className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                    codeTab === "arduino" ? "bg-sky-600 text-white" : "text-slate-600"
                  }`}
                >
                  🤖 Arduino C++
                </button>
                <button
                  onClick={() => setCodeTab("python")}
                  className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                    codeTab === "python" ? "bg-teal-600 text-white" : "text-slate-600"
                  }`}
                >
                  🐍 MicroPython
                </button>
              </div>
            </div>

            {codeTab === "blocks" ? (
              <div className="space-y-1.5 text-xs font-bold text-white">
                <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-500 shadow-sm">
                  <span>🔁</span>
                  <span>{activeProject.blocks.trigger}</span>
                </div>
                <div className="pl-5 space-y-1.5">
                  <div className="inline-flex flex-wrap items-center gap-2 px-3 py-2 rounded-xl bg-sky-500 shadow-sm">
                    <span>⚡</span>
                    <span>{activeProject.blocks.condition}</span>
                    {activeProject.blocks.thresholdValue !== undefined && (
                      <input
                        type="number"
                        value={thresholdVal}
                        onChange={(e) => setThresholdVal(Number(e.target.value))}
                        className="w-16 px-1.5 py-0.5 rounded-md bg-white text-slate-900 font-mono text-xs text-center focus:outline-none"
                      />
                    )}
                  </div>
                  <div className="pl-5 flex flex-wrap gap-2">
                    {activeProject.blocks.actions.map((act, idx) => (
                      <div
                        key={idx}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl ${act.color} shadow-sm`}
                      >
                        <span>{act.icon}</span>
                        <span>{act.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : codeTab === "arduino" ? (
              <div className="space-y-2">
                <div className="rounded-xl bg-sky-50 border border-sky-200 px-3 py-2 text-[11px] text-slate-700 leading-relaxed">
                  <span className="font-bold text-sky-700">🤖 Quick Arduino Cheat Sheet:</span>{" "}
                  <code className="px-1 rounded bg-white border border-sky-200 font-mono text-sky-800">setup()</code> runs{" "}
                  <strong>once</strong> when power turns on (to tell pins if they&apos;re inputs or outputs).{" "}
                  <code className="px-1 rounded bg-white border border-sky-200 font-mono text-sky-800">loop()</code> repeats{" "}
                  <strong>forever</strong> like a heartbeat!{" "}
                  <code className="px-1 rounded bg-white border border-sky-200 font-mono text-sky-800">delay(500)</code> waits half a second.
                </div>
                <pre className="rounded-xl bg-slate-900 text-emerald-300 p-3 text-xs font-mono overflow-x-auto leading-relaxed">
                  {activeProject.firmwareCpp}
                </pre>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="rounded-xl bg-teal-50 border border-teal-200 px-3 py-2 text-[11px] text-slate-700 leading-relaxed">
                  <span className="font-bold text-teal-700">🐍 Quick Python Cheat Sheet:</span>{" "}
                  <code className="px-1 rounded bg-white border border-teal-200 font-mono text-teal-800">while True:</code> repeats{" "}
                  <strong>forever</strong> just like Arduino&apos;s <code className="font-mono">loop()</code>!
                </div>
                <pre className="rounded-xl bg-slate-900 text-cyan-300 p-3 text-xs font-mono overflow-x-auto leading-relaxed">
                  {dynamicPython}
                </pre>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
