"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  BB_COLS,
  BB_MAX_COLS,
  BB_MIN_COLS,
  BB_ORIGIN_X,
  canAutoPlugIntoBreadboard,
  findPluggedBreadboardHole,
  getBreadboardHoleCoords,
  getBreadboardWidth,
  getPinOffset,
  snapComponentToBreadboard,
} from "@/lib/sim/breadboard";
import type {
  CanvasDrawing,
  CanvasLabel,
  CircuitComponent,
  CircuitWire,
  EnvironmentState,
  SimTelemetry,
} from "@/lib/sim/types";

interface PinRef {
  compId: string;
  pin: string;
}

interface BreadboardCanvasProps {
  components: CircuitComponent[];
  wires: CircuitWire[];
  telemetry: SimTelemetry;
  env: EnvironmentState;
  selectedId: string | null;
  selectedWireId?: string | null;
  onSelectComponent: (id: string | null) => void;
  onSelectWire?: (id: string | null) => void;
  onMoveComponent?: (id: string, x: number, y: number) => void;
  onPlaceDropZone?: (id: string) => void;
  onConnectPins?: (from: PinRef, to: PinRef, waypoints?: { x: number; y: number }[]) => void;
  onToggleInteractive?: (id: string) => void;
  isSimulating: boolean;
  showCurrentFlow: boolean;
  showThermal: boolean;
  showVoltages: boolean;
  showProbes: boolean;
  kidsTheme?: boolean;
  wireMode?: boolean;
  orthogonalWires?: boolean;
  activeWireColor?: string;
  lcdTextOverride?: string;
  probes?: { red: { x: number; y: number }; black: { x: number; y: number } } | null;
  onMoveProbe?: (which: "red" | "black", x: number, y: number) => void;
  guideGhosts?: { id: string; label: string; x: number; y: number }[];
  breadboardCols?: number;
  onChangeBreadboardCols?: (cols: number) => void;
  drawings?: CanvasDrawing[];
  labels?: CanvasLabel[];
  drawMode?: boolean;
  labelMode?: boolean;
  onAddDrawing?: (drawing: CanvasDrawing) => void;
  onAddLabel?: (label: CanvasLabel) => void;
}

function getResistorBands(ohms: number): [string, string, string] {
  const colors = [
    "#1e293b",
    "#78350f",
    "#dc2626",
    "#f97316",
    "#eab308",
    "#16a34a",
    "#2563eb",
    "#7c3aed",
    "#64748b",
    "#f8fafc",
  ];
  const val = Math.max(10, Math.round(ohms));
  const digits = String(val);
  const d1 = Number(digits[0]) || 1;
  const d2 = Number(digits[1]) || 0;
  const mult = Math.min(6, Math.max(0, digits.length - 2));
  return [colors[d1], colors[d2], colors[mult]];
}

function getProbeOffsetY(comp: CircuitComponent): number {
  switch (comp.kind) {
    case "mcu":
    case "rpi_pico":
    case "arduino_uno":
      return -78;
    case "battery_9v":
    case "battery_4aa":
    case "battery_car":
      return -64;
    case "battery_lipo":
      return -60;
    case "moisture":
      return -54;
    case "vsource":
    case "solar_panel":
    case "oled":
    case "lcd_16x2":
    case "led_matrix":
    case "keypad":
    case "seven_seg":
      return -44;
    default:
      return -38;
  }
}

function getPinBadgeColor(pin: string): { fill: string; stroke: string } {
  const upper = pin.toUpperCase();
  if (upper === "+" || upper === "VCC" || upper === "3V3" || upper === "5V" || upper === "A") {
    return { fill: "#ef4444", stroke: "#fecaca" };
  }
  if (upper === "-" || upper === "GND" || upper === "K") {
    return { fill: "#3b82f6", stroke: "#bfdbfe" };
  }
  return { fill: "#f59e0b", stroke: "#fef08a" };
}

export function BreadboardCanvas({
  components,
  wires,
  telemetry,
  env,
  selectedId,
  selectedWireId = null,
  onSelectComponent,
  onSelectWire,
  onMoveComponent,
  onPlaceDropZone,
  onConnectPins,
  onToggleInteractive,
  isSimulating,
  showCurrentFlow,
  showThermal,
  showVoltages,
  showProbes,
  kidsTheme = false,
  wireMode = false,
  orthogonalWires = false,
  activeWireColor = "#22d3ee",
  lcdTextOverride,
  probes = null,
  onMoveProbe,
  guideGhosts = [],
  breadboardCols: controlledCols,
  onChangeBreadboardCols,
  drawings = [],
  labels = [],
  drawMode = false,
  labelMode = false,
  onAddDrawing,
  onAddLabel,
}: BreadboardCanvasProps) {
  const breadboardComp = components.find((c) => c.kind === "breadboard");
  const hasBreadboard =
    Boolean(breadboardComp) ||
    wires.some((w) => w.fromComp === "__breadboard__" || w.toComp === "__breadboard__");
  const isBreadboardSelected = Boolean(breadboardComp && selectedId === breadboardComp.id);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const [internalCols, setInternalCols] = useState(BB_COLS);
  const cols = controlledCols ?? internalCols;
  const setCols = (next: number) => {
    const clamped = Math.max(BB_MIN_COLS, Math.min(BB_MAX_COLS, next));
    if (onChangeBreadboardCols) onChangeBreadboardCols(clamped);
    else setInternalCols(clamped);
  };

  const bbWidth = getBreadboardWidth(cols);
  const maxWorldX = Math.max(820, BB_ORIGIN_X + bbWidth + 200);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [tallBoard, setTallBoard] = useState(false);
  const [snapGrid, setSnapGrid] = useState(true);
  const [dragging, setDragging] = useState<{
    id: string;
    offsetX: number;
    offsetY: number;
  } | null>(null);
  const [panning, setPanning] = useState<{
    startClientX: number;
    startClientY: number;
    startPanX: number;
    startPanY: number;
    moved: boolean;
  } | null>(null);
  const [draggingProbe, setDraggingProbe] = useState<"red" | "black" | null>(null);
  const [wireStart, setWireStart] = useState<PinRef | null>(null);
  const [wireWaypoints, setWireWaypoints] = useState<{ x: number; y: number }[]>([]);
  const [mouseSvg, setMouseSvg] = useState<{ x: number; y: number } | null>(null);
  const [hoveredPin, setHoveredPin] = useState<string | null>(null);
  const [hoveredStrip, setHoveredStrip] = useState<string | null>(null);
  const [draftPoints, setDraftPoints] = useState<{ x: number; y: number }[]>([]);

  const finishDraftDrawing = (closeShape = false) => {
    if (draftPoints.length >= 2 && onAddDrawing) {
      onAddDrawing({
        id: `drw_${Date.now()}`,
        points: draftPoints,
        closed: closeShape,
        color: activeWireColor || "#38bdf8",
        width: 2.5,
        fill: closeShape ? activeWireColor || "#38bdf8" : undefined,
        fillOpacity: closeShape ? 0.08 : undefined,
      });
    }
    setDraftPoints([]);
  };

  const handleFitBoard = (targetCols = cols) => {
    const targetW = getBreadboardWidth(targetCols);
    const neededSpan = BB_ORIGIN_X + targetW + 170;
    const fitZoom = Math.max(0.45, Math.min(1.15, Number((820 / Math.max(820, neededSpan)).toFixed(2))));
    const boardCenterX = BB_ORIGIN_X + targetW / 2;
    setZoom(fitZoom);
    setPan({ x: Math.max(0, boardCenterX - 365), y: 0 });
  };

  const handleResizeBoard = (nextCols: number) => {
    const clamped = Math.max(BB_MIN_COLS, Math.min(BB_MAX_COLS, nextCols));
    setCols(clamped);
    // Auto-fit when expanding past standard width so newly added columns are immediately visible
    if (clamped > 22) {
      handleFitBoard(clamped);
    } else if (clamped <= 22 && zoom < 0.9) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
    }
  };

  const compMap = useMemo(
    () => new Map(components.map((c) => [c.id, c])),
    [components]
  );

  const toSvgCoords = (clientX: number, clientY: number): { x: number; y: number } => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const transformed = pt.matrixTransform(ctm.inverse());
    return { x: transformed.x, y: transformed.y };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (panning) {
      const dxClient = e.clientX - panning.startClientX;
      const dyClient = e.clientY - panning.startClientY;
      if (Math.abs(dxClient) > 3 || Math.abs(dyClient) > 3) {
        const svg = svgRef.current;
        const scale = svg ? (820 / zoom) / Math.max(1, svg.getBoundingClientRect().width) : 1 / zoom;
        setPan({
          x: Math.max(-240, Math.min(maxWorldX - 300, panning.startPanX - dxClient * scale)),
          y: Math.max(-180, Math.min(220, panning.startPanY - dyClient * scale)),
        });
        if (!panning.moved) {
          setPanning((p) => (p ? { ...p, moved: true } : null));
        }
      }
      return;
    }

    const pos = toSvgCoords(e.clientX, e.clientY);
    if (wireStart) setMouseSvg(pos);
    if (draggingProbe && onMoveProbe) {
      onMoveProbe(
        draggingProbe,
        Math.max(20, Math.min(maxWorldX - 20, pos.x)),
        Math.max(20, Math.min(385, pos.y))
      );
      return;
    }
    if (dragging && onMoveComponent) {
      const comp = compMap.get(dragging.id);
      let nx = pos.x - dragging.offsetX;
      let ny = pos.y - dragging.offsetY;
      if (snapGrid && comp) {
        const snapped = snapComponentToBreadboard(comp, nx, ny, cols);
        nx = snapped.x;
        ny = snapped.y;
      } else {
        nx = Math.max(58, Math.min(maxWorldX - 40, nx));
        ny = Math.max(56, Math.min(355, ny));
      }
      onMoveComponent(dragging.id, nx, ny);
    }
  };

  const handlePointerUp = () => {
    if (dragging) setDragging(null);
    if (draggingProbe) setDraggingProbe(null);
    if (panning) setPanning(null);
  };

  const handleWheelZoom = (e: React.WheelEvent<SVGSVGElement>) => {
    if (!e.ctrlKey && !e.metaKey && !e.shiftKey) return;
    e.preventDefault();
    const step = e.deltaY < 0 ? 0.12 : -0.12;
    setZoom((z) => Math.max(0.45, Math.min(2.4, Number((z + step).toFixed(2)))));
  };

  const resolvePinPos = (compId: string, pin: string): { x: number; y: number } | null => {
    if (compId === "__breadboard__") return getBreadboardHoleCoords(pin);
    const c = compMap.get(compId);
    if (!c || c.placed === false) return null;
    const off = getPinOffset(c, pin);
    return { x: c.x + off.dx, y: c.y + off.dy };
  };

  const handlePinClick = (e: React.MouseEvent, compId: string, pin: string) => {
    e.stopPropagation();
    if (!onConnectPins) return;
    if (!wireStart) {
      setWireStart({ compId, pin });
      setWireWaypoints([]);
      const pt = resolvePinPos(compId, pin);
      if (pt) setMouseSvg(pt);
      return;
    }
    if (wireStart.compId === compId && wireStart.pin === pin) {
      setWireStart(null);
      setWireWaypoints([]);
      return;
    }
    onConnectPins(wireStart, { compId, pin }, wireWaypoints.length > 0 ? wireWaypoints : undefined);
    setWireStart(null);
    setWireWaypoints([]);
  };

  const buildWirePath = (
    p1: { x: number; y: number },
    p2: { x: number; y: number },
    waypoints?: { x: number; y: number }[]
  ): string => {
    if (waypoints && waypoints.length > 0) {
      const pts = [p1, ...waypoints, p2];
      return pts.map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x} ${pt.y}`).join(" ");
    }
    if (orthogonalWires) {
      const midX = Math.round(((p1.x + p2.x) / 2) / 10) * 10;
      return `M ${p1.x} ${p1.y} L ${midX} ${p1.y} L ${midX} ${p2.y} L ${p2.x} ${p2.y}`;
    }
    const midX = (p1.x + p2.x) / 2;
    const curveLift = Math.abs(p2.x - p1.x) > 120 ? -34 : -16;
    return `M ${p1.x} ${p1.y} Q ${midX} ${(p1.y + p2.y) / 2 + curveLift}, ${p2.x} ${p2.y}`;
  };

  const hottestComponent = useMemo(() => {
    let hottest: { comp: CircuitComponent; tempC: number; powerW: number; warn: boolean } | null =
      null;
    for (const c of components) {
      if (c.placed === false) continue;
      const st = telemetry.componentStats[c.id];
      if (!st) continue;
      if (!hottest || st.tempC > hottest.tempC) {
        hottest = { comp: c, tempC: st.tempC, powerW: st.powerW, warn: st.soaWarning };
      }
    }
    return hottest;
  }, [components, telemetry]);

  const hasLdr = components.some((c) => c.kind === "ldr");
  const isBeamBroken = env.beamBlocked || env.beamBlockPct >= 50;
  const handY = 58 + (env.beamBlocked ? 48 : (env.beamBlockPct / 100) * 52);

  const wireStartCoords = useMemo(() => {
    if (!wireStart) return null;
    return resolvePinPos(wireStart.compId, wireStart.pin);
  }, [wireStart, compMap]);

  // Compute which breadboard strips have component pins currently plugged directly into them
  const pluggedStripSet = useMemo(() => {
    const set = new Set<string>();
    for (const c of components) {
      if (c.placed === false || !canAutoPlugIntoBreadboard(c.kind)) continue;
      for (const p of c.pins) {
        const off = getPinOffset(c, p);
        const hole = findPluggedBreadboardHole(c.x + off.dx, c.y + off.dy, 8.5, 7.5, cols);
        if (hole) set.add(hole.strip);
      }
    }
    return set;
  }, [components, cols]);

  return (
    <div
      className={`relative w-full h-full rounded-2xl border overflow-hidden select-none ${
        kidsTheme
          ? "bg-slate-50 border-slate-200 dot-grid-light"
          : "bg-[#0d1017] border-[#262c3a] dot-grid"
      }`}
    >
      {/* Top-Right Canvas Zoom, Pan, Expand/Shrink Breadboard & Grid Controls */}
      <div
        className={`absolute top-2.5 right-2.5 z-10 flex flex-wrap items-center gap-1 px-2 py-1 rounded-xl border text-[11px] font-mono backdrop-blur ${
          kidsTheme
            ? "bg-white/95 border-slate-200 text-slate-700 shadow-sm"
            : "bg-[#111520]/90 border-[#262c3a] text-slate-300"
        }`}
      >
        {/* Breadboard Size (Shrink / Expand Columns) */}
        <span className="text-[10px] opacity-70 pl-0.5">Board:</span>
        <button
          onClick={() => handleResizeBoard(cols - 4)}
          disabled={cols <= BB_MIN_COLS}
          className="px-1.5 py-0.5 rounded hover:bg-cyan-500/15 disabled:opacity-30 cursor-pointer"
          title="Shrink Breadboard (−4 columns)"
        >
          −
        </button>
        <button
          onClick={() => {
            const presets = [14, 22, 30, 40];
            const next = presets.find((p) => p > cols) ?? presets[0];
            handleResizeBoard(next);
          }}
          className="px-1.5 py-0.5 rounded hover:bg-cyan-500/15 text-cyan-400 font-semibold cursor-pointer"
          title="Cycle Breadboard Size (14 Mini → 22 Std → 30 Large → 40 XL)"
        >
          {cols}c
        </button>
        <button
          onClick={() => handleResizeBoard(cols + 4)}
          disabled={cols >= BB_MAX_COLS}
          className="px-1.5 py-0.5 rounded hover:bg-cyan-500/15 disabled:opacity-30 cursor-pointer"
          title="Expand Breadboard (+4 columns)"
        >
          +
        </button>

        <span className="opacity-30">|</span>

        {/* Canvas Zoom In / Out */}
        <button
          onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.15).toFixed(2))))}
          className="px-1.5 py-0.5 rounded hover:bg-cyan-500/15 cursor-pointer"
          title="Zoom Out Canvas (Ctrl + Scroll)"
        >
          −
        </button>
        <button
          onClick={() => {
            setZoom(1);
            setPan({ x: 0, y: 0 });
          }}
          className="px-1.5 py-0.5 rounded hover:bg-cyan-500/15 cursor-pointer"
          title="Reset Zoom to 100% & Center"
        >
          {Math.round(zoom * 100)}%
        </button>
        <button
          onClick={() => setZoom((z) => Math.min(2.4, Number((z + 0.15).toFixed(2))))}
          className="px-1.5 py-0.5 rounded hover:bg-cyan-500/15 cursor-pointer"
          title="Zoom In Canvas (Ctrl + Scroll)"
        >
          +
        </button>
        <button
          onClick={() => handleFitBoard(cols)}
          className="px-1.5 py-0.5 rounded hover:bg-cyan-500/15 cursor-pointer"
          title="Fit Entire Breadboard in View"
        >
          Fit
        </button>

        <span className="opacity-30">|</span>

        <button
          onClick={() => setTallBoard((t) => !t)}
          className={`px-1.5 py-0.5 rounded cursor-pointer ${
            tallBoard ? "text-cyan-400 font-semibold" : "opacity-75 hover:opacity-100"
          }`}
          title={tallBoard ? "Shrink Canvas Height" : "Expand Canvas Height"}
        >
          {tallBoard ? "Compact" : "Expand"}
        </button>
        <button
          onClick={() => setSnapGrid((s) => !s)}
          className={`px-1.5 py-0.5 rounded cursor-pointer ${
            snapGrid ? "text-cyan-400 font-semibold" : "opacity-55"
          }`}
          title="Toggle Snap to Breadboard Grid"
        >
          Snap
        </button>
      </div>

      {/* Empty Blank Board Guide Overlay (only when no guided step ghosts are showing) */}
      {components.length === 0 && guideGhosts.length === 0 && (
        <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
          <div className="rounded-2xl bg-[#111520]/90 border border-cyan-500/35 px-5 py-3.5 text-center backdrop-blur shadow-xl max-w-md space-y-1">
            <div className="text-sm font-semibold text-cyan-300">Clean Breadboard Ready</div>
            <p className="text-xs text-slate-300">
              Click any <strong>Battery</strong> (AA, CR2032, LiPo, 9V) and components in the bottom
              tray, then click any glowing <strong>+ / − terminal</strong> to connect wires!
            </p>
          </div>
        </div>
      )}

      {/* Helpful Micro-Tip */}
      <div className="absolute bottom-2 left-3 z-10 text-[10px] font-mono pointer-events-none text-slate-500">
        {wireStart
          ? `Wiring from ${
              wireStart.compId === "__breadboard__"
                ? `Breadboard ${wireStart.pin.split("@")[0]}`
                : `${wireStart.compId}:${wireStart.pin}`
            } — click canvas to add 90° bend • click destination pin • right-click cancels`
          : wireMode
          ? "Wire Tool: Click any pin OR breadboard hole/rail to start • click canvas to bend wire"
          : "Drag parts • Drag empty space to pan • Ctrl+Scroll to zoom • R to rotate • Click pins/holes to wire"}
      </div>

      {/* Thermal Scale Legend */}
      {showThermal && (
        <div className="absolute left-3 top-1/2 -translate-y-1/2 z-10 flex flex-col items-center gap-1.5 px-2 py-3 rounded-xl bg-[#111520]/90 border border-[#2a3142] backdrop-blur text-[10px] font-mono text-slate-300">
          <span className="text-[9px] text-slate-400">°C</span>
          <span>100°</span>
          <div
            className="w-3 h-36 rounded-full"
            style={{
              background:
                "linear-gradient(to top, #1e1b4b 0%, #581c87 30%, #db2777 55%, #f97316 80%, #fef08a 100%)",
            }}
          />
          <span>20°</span>
        </div>
      )}

      <svg
        ref={svgRef}
        viewBox={`${410 + pan.x - 410 / zoom} ${200 + pan.y - 200 / zoom} ${820 / zoom} ${400 / zoom}`}
        className={`w-full h-full transition-[min-height] duration-200 ${
          tallBoard ? "min-h-[540px]" : "min-h-[360px]"
        } ${dragging || panning ? "cursor-grabbing" : ""}`}
        onWheel={handleWheelZoom}
        onPointerDown={(e) => {
          if (wireStart || e.button !== 0) return;
          setPanning({
            startClientX: e.clientX,
            startClientY: e.clientY,
            startPanX: pan.x,
            startPanY: pan.y,
            moved: false,
          });
        }}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onClick={(e) => {
          if (panning?.moved) return;
          const pos = toSvgCoords(e.clientX, e.clientY);
          if (labelMode && onAddLabel) {
            const text = window.prompt("Annotation text (e.g. CABIN, CARGO BOX, FUSE PANEL):");
            if (text && text.trim()) {
              onAddLabel({
                id: `lbl_${Date.now()}`,
                x: Math.round(pos.x / 10) * 10,
                y: Math.round(pos.y / 10) * 10,
                text: text.trim().slice(0, 48),
                color: kidsTheme ? "#0f172a" : "#e2e8f0",
                size: 11,
                bold: true,
              });
            }
            return;
          }
          if (drawMode) {
            const gx = Math.round(pos.x / 20) * 20;
            const gy = Math.round(pos.y / 20) * 20;
            // Closing click near start point finishes as a closed polygon!
            if (
              draftPoints.length >= 3 &&
              Math.hypot(gx - draftPoints[0].x, gy - draftPoints[0].y) <= 18
            ) {
              finishDraftDrawing(true);
              return;
            }
            setDraftPoints((prev) => [...prev, { x: gx, y: gy }]);
            return;
          }
          if (wireStart) {
            const sx = snapGrid ? Math.round(pos.x / 10) * 10 : pos.x;
            const sy = snapGrid ? Math.round(pos.y / 10) * 10 : pos.y;
            setWireWaypoints((prev) => [...prev, { x: sx, y: sy }]);
            return;
          }
          onSelectComponent(null);
          onSelectWire?.(null);
        }}
        onDoubleClick={() => {
          if (drawMode && draftPoints.length >= 2) {
            finishDraftDrawing(false);
          }
        }}
        onContextMenu={(e) => {
          if (drawMode && draftPoints.length > 0) {
            e.preventDefault();
            finishDraftDrawing(false);
            return;
          }
          if (wireStart) {
            e.preventDefault();
            setWireStart(null);
            setWireWaypoints([]);
          }
        }}
      >
        <defs>
          <filter id="glowCyan" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="glowThermal" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="14" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <radialGradient id="heatHot">
            <stop offset="0%" stopColor="#fef08a" stopOpacity="0.95" />
            <stop offset="32%" stopColor="#f97316" stopOpacity="0.72" />
            <stop offset="68%" stopColor="#db2777" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#4c1d95" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="heatWarm">
            <stop offset="0%" stopColor="#f97316" stopOpacity="0.65" />
            <stop offset="50%" stopColor="#9333ea" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#312e81" stopOpacity="0" />
          </radialGradient>
          <style>{`
            @keyframes flowAnim {
              to { stroke-dashoffset: -32; }
            }
            .current-stream {
              stroke-dasharray: 5 11;
              animation: flowAnim 0.85s linear infinite;
            }
            @keyframes pulseZone {
              0%, 100% { opacity: 0.95; }
              50% { opacity: 0.4; }
            }
            .drop-pulse {
              animation: pulseZone 1.4s ease-in-out infinite;
            }
            @keyframes spinMotor {
              to { transform: rotate(360deg); }
            }
            .motor-spin {
              transform-origin: 0px 0px;
              animation: spinMotor 0.7s linear infinite;
            }
            @keyframes smokeRise {
              0% { transform: translate(0px, 0px) scale(0.6); opacity: 0.85; }
              50% { transform: translate(-4px, -16px) scale(1.1); opacity: 0.55; }
              100% { transform: translate(5px, -34px) scale(1.6); opacity: 0; }
            }
            .smoke-puff-1 { animation: smokeRise 1.6s ease-out infinite; }
            .smoke-puff-2 { animation: smokeRise 1.6s ease-out 0.5s infinite; }
            .smoke-puff-3 { animation: smokeRise 1.6s ease-out 1.05s infinite; }
          `}</style>
        </defs>

        {/* LAYER 0.5: User & AI/MCP Drawings (e.g. Cube Van Top View) + Text Annotations */}
        <g style={{ pointerEvents: "none" }}>
          {drawings.map((d) => {
            if (!d.points || d.points.length < 2) return null;
            const ptsStr = d.points.map((p) => `${p.x},${p.y}`).join(" ");
            return d.closed ? (
              <polygon
                key={d.id}
                points={ptsStr}
                fill={d.fill ?? "none"}
                fillOpacity={d.fillOpacity ?? 0.08}
                stroke={d.color ?? "#94a3b8"}
                strokeWidth={d.width ?? 2.5}
                strokeDasharray={d.dashed ? "8 5" : undefined}
                strokeLinejoin="round"
              />
            ) : (
              <polyline
                key={d.id}
                points={ptsStr}
                fill="none"
                stroke={d.color ?? "#94a3b8"}
                strokeWidth={d.width ?? 2.5}
                strokeDasharray={d.dashed ? "8 5" : undefined}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })}
          {labels.map((l) => (
            <text
              key={l.id}
              x={l.x}
              y={l.y}
              textAnchor="middle"
              fill={kidsTheme && l.color === "#cbd5e1" ? "#334155" : l.color ?? (kidsTheme ? "#334155" : "#cbd5e1")}
              fontSize={l.size ?? 11}
              fontWeight={l.bold === false ? "600" : "800"}
              fontFamily="ui-sans-serif, system-ui, sans-serif"
              letterSpacing="0.06em"
            >
              {l.text}
            </text>
          ))}
          {/* Live Dot-to-Dot Drawing Preview */}
          {drawMode && draftPoints.length > 0 && (
            <g>
              <polyline
                points={[
                  ...draftPoints,
                  ...(mouseSvg
                    ? [{ x: Math.round(mouseSvg.x / 20) * 20, y: Math.round(mouseSvg.y / 20) * 20 }]
                    : []),
                ]
                  .map((p) => `${p.x},${p.y}`)
                  .join(" ")}
                fill="none"
                stroke={activeWireColor || "#38bdf8"}
                strokeWidth="2.5"
                strokeDasharray="6 4"
              />
              {draftPoints.map((pt, i) => (
                <circle key={i} cx={pt.x} cy={pt.y} r="4.5" fill="#22d3ee" stroke="#ffffff" strokeWidth="1.5" />
              ))}
            </g>
          )}
        </g>

        {/* LAYER 1: Optional Breadboard Component (rendered when added as a component or used by wires) */}
        {hasBreadboard && (
        <g transform="translate(115, 58)">
          <rect
            width={bbWidth}
            height="276"
            rx="16"
            fill={showThermal ? "#161c33" : kidsTheme ? "#ffffff" : "#e7edf5"}
            stroke={isBreadboardSelected ? "#22d3ee" : showThermal ? "#334155" : kidsTheme ? "#cbd5e1" : "#94a3b8"}
            strokeWidth={isBreadboardSelected ? "3.5" : "2"}
            className={breadboardComp ? "cursor-pointer" : undefined}
            onClick={(e) => {
              if (!breadboardComp) return;
              e.stopPropagation();
              onSelectWire?.(null);
              onSelectComponent(breadboardComp.id);
            }}
          />
          <line
            x1="22"
            y1="22"
            x2={bbWidth - 22}
            y2="22"
            stroke={hoveredStrip === "RAIL_TOP_POS" ? "#22d3ee" : "#ef4444"}
            strokeWidth={hoveredStrip === "RAIL_TOP_POS" ? 4 : 2.5}
            opacity={showThermal ? 0.35 : 0.85}
          />
          <line
            x1="22"
            y1="36"
            x2={bbWidth - 22}
            y2="36"
            stroke={hoveredStrip === "RAIL_TOP_NEG" ? "#22d3ee" : "#3b82f6"}
            strokeWidth={hoveredStrip === "RAIL_TOP_NEG" ? 4 : 2.5}
            opacity={showThermal ? 0.35 : 0.85}
          />
          <line
            x1="22"
            y1="240"
            x2={bbWidth - 22}
            y2="240"
            stroke={hoveredStrip === "RAIL_BOT_POS" ? "#22d3ee" : "#ef4444"}
            strokeWidth={hoveredStrip === "RAIL_BOT_POS" ? 4 : 2.5}
            opacity={showThermal ? 0.35 : 0.85}
          />
          <line
            x1="22"
            y1="254"
            x2={bbWidth - 22}
            y2="254"
            stroke={hoveredStrip === "RAIL_BOT_NEG" ? "#22d3ee" : "#3b82f6"}
            strokeWidth={hoveredStrip === "RAIL_BOT_NEG" ? 4 : 2.5}
            opacity={showThermal ? 0.35 : 0.85}
          />
          <rect x="22" y="131" width={bbWidth - 44} height="14" rx="4" fill={showThermal ? "#0f172a" : "#cbd5e1"} />

          {/* Interactive Breadboard Power Rail Sockets (+ and −, top & bottom) */}
          {Array.from({ length: cols }).map((_, col) => {
            const rails: { strip: string; ry: number; color: string }[] = [
              { strip: "RAIL_TOP_POS", ry: 22, color: "#ef4444" },
              { strip: "RAIL_TOP_NEG", ry: 36, color: "#3b82f6" },
              { strip: "RAIL_BOT_POS", ry: 240, color: "#ef4444" },
              { strip: "RAIL_BOT_NEG", ry: 254, color: "#3b82f6" },
            ];
            return rails.map((rl) => {
              const pinId = `${rl.strip}@${col}`;
              const isStripHot = hoveredStrip === rl.strip;
              return (
                <g
                  key={pinId}
                  transform={`translate(${34 + col * 20}, ${rl.ry})`}
                  className="cursor-crosshair"
                  onPointerDown={(e) => e.stopPropagation()}
                  onMouseEnter={() => setHoveredStrip(rl.strip)}
                  onMouseLeave={() => setHoveredStrip(null)}
                  onClick={(e) => handlePinClick(e, "__breadboard__", pinId)}
                >
                  <circle r="7" fill="transparent" />
                  <circle
                    r={isStripHot ? 3.8 : 2.6}
                    fill={isStripHot ? "#10b981" : "#1e293b"}
                    stroke={isStripHot ? "#6ee7b7" : rl.color}
                    strokeWidth="1.2"
                  />
                </g>
              );
            });
          })}

          {["a", "b", "c", "d", "e"].map((ch, idx) => (
            <text key={ch} x="16" y={61 + idx * 16} fill={showThermal ? "#475569" : "#64748b"} fontSize="8.5" fontFamily="monospace">
              {ch}
            </text>
          ))}
          {["f", "g", "h", "i", "j"].map((ch, idx) => (
            <text key={ch} x="16" y={161 + idx * 16} fill={showThermal ? "#475569" : "#64748b"} fontSize="8.5" fontFamily="monospace">
              {ch}
            </text>
          ))}
          {[1, 5, 10, 15, 20, 25, 30, 35, 40].filter((num) => num <= cols).map((num) => (
            <text key={num} x={34 + (num - 1) * 20} y="50" textAnchor="middle" fill={showThermal ? "#475569" : "#64748b"} fontSize="8" fontFamily="monospace">
              {num}
            </text>
          ))}

          {/* Interactive Breadboard Column Tie-Points (5 connected holes per half-column, live green hover highlight!) */}
          {Array.from({ length: cols }).map((_, col) =>
            [
              { half: "TOP" as const, ys: [58, 74, 90, 106, 122] },
              { half: "BOT" as const, ys: [158, 174, 190, 206, 222] },
            ].map(({ half, ys }) => {
              const stripId = `COL_${col}_${half}`;
              const isStripHot = hoveredStrip === stripId;
              const isStripPlugged = pluggedStripSet.has(stripId);
              return (
                <g key={stripId}>
                  {(isStripHot || isStripPlugged) && (
                    <rect
                      x={28 + col * 20}
                      y={ys[0] - 5}
                      width="12"
                      height={ys[4] - ys[0] + 10}
                      rx="5"
                      fill="#10b981"
                      fillOpacity={isStripHot ? 0.28 : 0.14}
                      stroke="#10b981"
                      strokeWidth={isStripHot ? 1.4 : 1}
                      strokeOpacity={isStripHot ? 0.95 : 0.55}
                      style={{ pointerEvents: "none" }}
                    />
                  )}
                  {ys.map((ry, slotIdx) => {
                    const pinId = `${stripId}@${slotIdx}`;
                    return (
                      <g
                        key={pinId}
                        transform={`translate(${34 + col * 20}, ${ry})`}
                        className="cursor-crosshair"
                        onPointerDown={(e) => e.stopPropagation()}
                        onMouseEnter={() => setHoveredStrip(stripId)}
                        onMouseLeave={() => setHoveredStrip(null)}
                        onClick={(e) => handlePinClick(e, "__breadboard__", pinId)}
                      >
                        <circle r="6.5" fill="transparent" />
                        <rect
                          x="-2.4"
                          y="-2.4"
                          width="4.8"
                          height="4.8"
                          rx="1.2"
                          fill={isStripHot ? "#10b981" : showThermal ? "#334155" : "#475569"}
                          opacity={isStripHot ? 1 : showThermal ? 0.6 : 0.5}
                        />
                      </g>
                    );
                  })}
                </g>
              );
            })
          )}
          <text x="10" y="25" fill="#ef4444" fontSize="12" fontWeight="700">+</text>
          <text x="10" y="40" fill="#3b82f6" fontSize="12" fontWeight="700">−</text>
          <text x="10" y="244" fill="#ef4444" fontSize="12" fontWeight="700">+</text>
          <text x="10" y="258" fill="#3b82f6" fontSize="12" fontWeight="700">−</text>
        </g>
        )}

        {/* Laser Emitter & Sliding Hand */}
        {hasLdr && (
          <g>
            <g transform="translate(185, 113)">
              <rect width="38" height="34" rx="7" fill="#1e293b" stroke="#64748b" strokeWidth="1.5" />
              <rect x="34" y="9" width="10" height="16" rx="2" fill="#dc2626" />
              <text x="19" y="50" textAnchor="middle" fill={kidsTheme ? "#334155" : "#94a3b8"} fontSize="10" fontWeight="700">
                LASER
              </text>
            </g>
            <line x1="230" y1="130" x2={isBeamBroken ? "280" : "326"} y2="130" stroke="#f43f5e" strokeWidth="4" filter="url(#glowCyan)" />
            {(env.beamBlocked || env.beamBlockPct > 5) && (
              <g transform={`translate(282, ${handY.toFixed(1)})`}>
                <rect x="-14" y="0" width="28" height="50" rx="10" fill="#f59e0b" stroke="#b45309" strokeWidth="2" />
                <text x="0" y="33" textAnchor="middle" fontSize="18">🖐️</text>
              </g>
            )}
          </g>
        )}

        {/* LAYER 2: Thermal Heatmap Layer */}
        {showThermal &&
          components.map((c) => {
            if (c.placed === false) return null;
            const st = telemetry.componentStats[c.id];
            if (!st || st.tempC < env.ambientTempC + 3) return null;
            const r = Math.min(115, 36 + st.thermalRatio * 70);
            return (
              <circle
                key={`heat-${c.id}`}
                cx={c.x}
                cy={c.y}
                r={r}
                fill={st.tempC > 60 ? "url(#heatHot)" : "url(#heatWarm)"}
                filter="url(#glowThermal)"
              />
            );
          })}

        {/* Optional Visual Step Guide Ghost Targets (Kids Academy Build-Along) */}
        {guideGhosts.map((g) => (
          <g
            key={`ghost-${g.id}`}
            transform={`translate(${g.x}, ${g.y})`}
            style={{ pointerEvents: "none" }}
            className="drop-pulse"
          >
            <rect
              x="-34"
              y="-20"
              width="68"
              height="40"
              rx="10"
              fill="#14b8a6"
              fillOpacity="0.14"
              stroke="#0d9488"
              strokeWidth="2"
              strokeDasharray="5 4"
            />
            <text
              x="0"
              y="3"
              textAnchor="middle"
              fill="#0f766e"
              fontSize="8.5"
              fontWeight="800"
              fontFamily="monospace"
            >
              {g.label.slice(0, 12)}
            </text>
          </g>
        ))}

        {/* LAYER 3: Component Bodies (Rendered BEFORE Wires & Pins so wires/terminals are NEVER hidden behind batteries!) */}
        {components.map((c) => {
          if (c.kind === "breadboard") return null;
          const st = telemetry.componentStats[c.id];
          const isSelected = selectedId === c.id;

          if (c.optionalDropZone && c.placed === false) {
            return (
              <g
                key={c.id}
                transform={`translate(${c.x}, ${c.y})`}
                className="cursor-pointer drop-pulse"
                onClick={(e) => {
                  e.stopPropagation();
                  onPlaceDropZone?.(c.id);
                }}
              >
                <rect x="-36" y="-22" width="72" height="44" rx="10" fill="#10b981" fillOpacity="0.18" stroke="#10b981" strokeWidth="2.5" strokeDasharray="5 4" />
                <text x="0" y="4" textAnchor="middle" fill="#059669" fontSize="11" fontWeight="700">
                  + {c.label}
                </text>
              </g>
            );
          }

          return (
            <g
              key={c.id}
              transform={`translate(${c.x}, ${c.y})`}
              className={wireMode ? "cursor-crosshair" : "cursor-grab"}
              onPointerDown={(e) => {
                if (wireMode || !onMoveComponent) return;
                e.stopPropagation();
                const pos = toSvgCoords(e.clientX, e.clientY);
                setDragging({ id: c.id, offsetX: pos.x - c.x, offsetY: pos.y - c.y });
                onSelectWire?.(null);
                onSelectComponent(c.id);
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                if (
                  c.kind === "switch" ||
                  c.kind === "button" ||
                  c.kind === "fuse" ||
                  c.kind === "pir_sensor" ||
                  c.kind === "sound_sensor" ||
                  c.kind === "delay_timer" ||
                  c.kind === "dip_switch" ||
                  c.kind === "blade_fuse" ||
                  c.kind === "fuse_box" ||
                  c.kind === "dual_door_sensor" ||
                  c.kind === "ignition_switch" ||
                  c.kind === "oneshot_timer" ||
                  c.kind === "relay_12v_spdt"
                ) {
                  onToggleInteractive?.(c.id);
                }
              }}
              onClick={(e) => {
                e.stopPropagation();
                if (wireMode && onConnectPins) {
                  handlePinClick(e, c.id, c.pins[0]);
                } else {
                  onSelectWire?.(null);
                  onSelectComponent(c.id);
                }
              }}
            >
              {c.highlightedByAi && (
                <rect x="-42" y="-34" width="84" height="68" rx="12" fill="#8b5cf6" fillOpacity="0.12" stroke="#a855f7" strokeWidth="2" strokeDasharray="4 3" />
              )}

              {isSelected && (
                <rect x="-48" y="-42" width="96" height="82" rx="14" fill="none" stroke="#22d3ee" strokeWidth="2.5" />
              )}

              {/* Rotatable Component Body Group (Pins, Labels, Probes stay upright & aligned) */}
              <g transform={c.rotation ? `rotate(${c.rotation})` : undefined}>
              {/* === BATTERIES & POWER (WITH CLEAR EXTERNAL LEADS & POLARITY) === */}
              {c.kind === "battery_aa" && (
                <g>
                  <line x1="-44" y1="0" x2="-30" y2="0" stroke="#3b82f6" strokeWidth="3.5" />
                  <line x1="30" y1="0" x2="44" y2="0" stroke="#ef4444" strokeWidth="3.5" />
                  <rect x="-32" y="-14" width="60" height="28" rx="5" fill="#18181b" stroke="#52525b" strokeWidth="1.5" />
                  <rect x="8" y="-14" width="20" height="28" rx="4" fill="#d97706" />
                  <rect x="28" y="-6" width="6" height="12" rx="1.5" fill="#cbd5e1" />
                  <text x="-8" y="4" textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontWeight="700" fontFamily="monospace">
                    AA 1.5V
                  </text>
                  <text x="18" y="4" textAnchor="middle" fill="#0f172a" fontSize="10" fontWeight="900">+</text>
                </g>
              )}

              {c.kind === "battery_coin" && (
                <g>
                  <line x1="-32" y1="0" x2="-19" y2="0" stroke="#3b82f6" strokeWidth="3.5" />
                  <line x1="19" y1="0" x2="32" y2="0" stroke="#ef4444" strokeWidth="3.5" />
                  <circle cx="0" cy="0" r="20" fill="#cbd5e1" stroke="#64748b" strokeWidth="2.2" />
                  <circle cx="0" cy="0" r="15" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" />
                  <text x="0" y="-2" textAnchor="middle" fill="#334155" fontSize="7.5" fontWeight="700" fontFamily="monospace">CR2032</text>
                  <text x="0" y="9" textAnchor="middle" fill="#0f172a" fontSize="9" fontWeight="800">3V +</text>
                </g>
              )}

              {c.kind === "battery_lipo" && (
                <g>
                  {/* External Red (+) & Blue/Black (−) JST Leads */}
                  <path d="M -10 -24 C -10 -32, -18 -30, -18 -38" fill="none" stroke="#ef4444" strokeWidth="3.5" strokeLinecap="round" />
                  <path d="M 10 -24 C 10 -32, 18 -30, 18 -38" fill="none" stroke="#3b82f6" strokeWidth="3.5" strokeLinecap="round" />
                  <rect x="-24" y="-24" width="48" height="48" rx="6" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.8" />
                  <rect x="-24" y="-24" width="48" height="9" rx="3" fill="#eab308" opacity="0.85" />
                  <text x="0" y="2" textAnchor="middle" fill="#0f172a" fontSize="9" fontWeight="800" fontFamily="monospace">LiPo 3.7V</text>
                  <text x="0" y="14" textAnchor="middle" fill="#475569" fontSize="7.5" fontFamily="monospace">2000mAh</text>
                </g>
              )}

              {c.kind === "battery_9v" && (
                <g>
                  {/* External Red (+) & Blue/Black (−) Snap-Clip Wire Leads */}
                  <path d="M -10 -30 C -10 -36, -18 -35, -18 -42" fill="none" stroke="#ef4444" strokeWidth="3.5" strokeLinecap="round" />
                  <path d="M 10 -30 C 10 -36, 18 -35, 18 -42" fill="none" stroke="#3b82f6" strokeWidth="3.5" strokeLinecap="round" />
                  <rect x="-22" y="-26" width="44" height="54" rx="6" fill="#0f172a" stroke="#475569" strokeWidth="1.8" />
                  <rect x="-22" y="-26" width="44" height="17" rx="5" fill="#ca8a04" />
                  <circle cx="-10" cy="-30" r="4.5" fill="#cbd5e1" stroke="#475569" />
                  <rect x="6" y="-34" width="9" height="8" rx="2" fill="#94a3b8" stroke="#475569" />
                  <text x="0" y="10" textAnchor="middle" fill="#fef08a" fontSize="12" fontWeight="800" fontFamily="monospace">9V</text>
                  <text x="0" y="21" textAnchor="middle" fill="#94a3b8" fontSize="7" fontFamily="monospace">ALKALINE</text>
                </g>
              )}

              {c.kind === "vsource" && (
                <g>
                  <line x1="-44" y1="0" x2="-34" y2="0" stroke="#ef4444" strokeWidth="3.5" />
                  <line x1="34" y1="0" x2="44" y2="0" stroke="#3b82f6" strokeWidth="3.5" />
                  <rect x="-34" y="-26" width="68" height="52" rx="10" fill="#1e293b" stroke="#22d3ee" strokeWidth="2" />
                  <text x="0" y="-4" textAnchor="middle" fill="#22d3ee" fontSize="12" fontWeight="700" fontFamily="monospace">
                    {c.value.toFixed(1)}V
                  </text>
                  <text x="0" y="14" textAnchor="middle" fill="#94a3b8" fontSize="9">
                    BENCH PSU
                  </text>
                </g>
              )}

              {/* === PASSIVES & SWITCHES === */}
              {c.kind === "resistor" &&
                (() => {
                  const [b1, b2, b3] = getResistorBands(c.value);
                  return (
                    <g>
                      <line x1="-30" y1="0" x2="30" y2="0" stroke="#94a3b8" strokeWidth="3" />
                      <rect x="-18" y="-8" width="36" height="16" rx="6" fill="#e6cfa5" stroke="#92400e" strokeWidth="1.2" />
                      <rect x="-11" y="-8" width="4" height="16" fill={b1} />
                      <rect x="-3" y="-8" width="4" height="16" fill={b2} />
                      <rect x="5" y="-8" width="4" height="16" fill={b3} />
                      <rect x="12" y="-8" width="2.5" height="16" fill="#eab308" />
                    </g>
                  );
                })()}

              {c.kind === "capacitor" && (
                <g>
                  <line x1="-30" y1="0" x2="30" y2="0" stroke="#94a3b8" strokeWidth="2.5" />
                  <rect x="-13" y="-18" width="26" height="36" rx="7" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1.5" />
                  <rect x="5" y="-18" width="5" height="36" fill="#dbeafe" opacity="0.6" />
                  <text x="-2" y="4" textAnchor="middle" fill="#ffffff" fontSize="8.5" fontFamily="monospace">
                    {c.value}µ
                  </text>
                </g>
              )}

              {c.kind === "inductor" && (
                <g>
                  <line x1="-30" y1="0" x2="30" y2="0" stroke="#94a3b8" strokeWidth="2.5" />
                  <circle cx="0" cy="0" r="22" fill="#334155" stroke="#b45309" strokeWidth="5" strokeDasharray="5 3" />
                  <circle cx="0" cy="0" r="10" fill={showThermal ? "#161c33" : "#0f172a"} />
                </g>
              )}

              {c.kind === "switch" &&
                (() => {
                  const closed = c.params?.closed !== false;
                  return (
                    <g>
                      <line x1="-30" y1="0" x2="30" y2="0" stroke="#94a3b8" strokeWidth="2.5" />
                      <rect x="-24" y="-14" width="48" height="28" rx="8" fill="#1e293b" stroke={closed ? "#10b981" : "#64748b"} strokeWidth="2" />
                      <rect x="-16" y="-6" width="32" height="12" rx="6" fill="#0f172a" />
                      <rect x={closed ? "0" : "-15"} y="-7" width="15" height="14" rx="4" fill={closed ? "#10b981" : "#94a3b8"} />
                    </g>
                  );
                })()}

              {c.kind === "button" && (
                <g>
                  <line x1="-30" y1="0" x2="30" y2="0" stroke="#94a3b8" strokeWidth="2.5" />
                  <rect x="-22" y="-18" width="44" height="36" rx="8" fill="#1e293b" stroke="#eab308" strokeWidth="2" />
                  <circle cx="0" cy="0" r="11" fill={c.params?.pressed || env.activePianoKey !== null ? "#22d3ee" : "#f59e0b"} stroke="#fef08a" strokeWidth="2" />
                </g>
              )}

              {c.kind === "potentiometer" && (
                <g>
                  <line x1="-18" y1="20" x2="-18" y2="32" stroke="#cbd5e1" strokeWidth="2.5" />
                  <line x1="0" y1="20" x2="0" y2="32" stroke="#cbd5e1" strokeWidth="2.5" />
                  <line x1="18" y1="20" x2="18" y2="32" stroke="#cbd5e1" strokeWidth="2.5" />
                  <rect x="-20" y="-20" width="40" height="40" rx="8" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="1.5" />
                  <circle cx="0" cy="0" r="14" fill="#cbd5e1" stroke="#475569" strokeWidth="2" />
                  <line
                    x1="0"
                    y1="0"
                    x2={Math.cos((((c.params?.wiperPct ?? 50) / 100) * 260 - 220) * (Math.PI / 180)) * 11}
                    y2={Math.sin((((c.params?.wiperPct ?? 50) / 100) * 260 - 220) * (Math.PI / 180)) * 11}
                    stroke="#0f172a"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </g>
              )}

              {/* === SEMICONDUCTORS & ICS === */}
              {c.kind === "diode" && (
                <g>
                  <line x1="-30" y1="0" x2="30" y2="0" stroke="#94a3b8" strokeWidth="2.5" />
                  <rect x="-15" y="-7" width="30" height="14" rx="3" fill="#18181b" stroke="#52525b" strokeWidth="1.2" />
                  <rect x="6" y="-7" width="4" height="14" fill="#e2e8f0" />
                </g>
              )}

              {c.kind === "mosfet" && (
                <g>
                  <rect x="-18" y="-28" width="36" height="16" rx="2" fill="#94a3b8" stroke="#64748b" />
                  <circle cx="0" cy="-20" r="4" fill="#1e293b" />
                  <rect x="-18" y="-12" width="36" height="28" rx="3" fill="#1e293b" stroke={st?.soaWarning ? "#f59e0b" : "#475569"} strokeWidth="1.8" />
                  <text x="0" y="6" textAnchor="middle" fill="#cbd5e1" fontSize="8.5" fontFamily="monospace">MOS</text>
                  <line x1="-16" y1="16" x2="-16" y2="30" stroke="#cbd5e1" strokeWidth="2.5" />
                  <line x1="0" y1="16" x2="0" y2="30" stroke="#cbd5e1" strokeWidth="2.5" />
                  <line x1="16" y1="16" x2="16" y2="30" stroke="#cbd5e1" strokeWidth="2.5" />
                </g>
              )}

              {c.kind === "bjt" && (
                <g>
                  <path d="M -16 10 A 16 16 0 1 1 16 10 Z" fill="#18181b" stroke="#64748b" strokeWidth="1.8" />
                  <text x="0" y="3" textAnchor="middle" fill="#cbd5e1" fontSize="7.5" fontFamily="monospace">NPN</text>
                  <line x1="-16" y1="10" x2="-16" y2="30" stroke="#cbd5e1" strokeWidth="2" />
                  <line x1="0" y1="10" x2="0" y2="30" stroke="#cbd5e1" strokeWidth="2" />
                  <line x1="16" y1="10" x2="16" y2="30" stroke="#cbd5e1" strokeWidth="2" />
                </g>
              )}

              {c.kind === "opamp" && (
                <g>
                  <line x1="-20" y1="14" x2="-20" y2="24" stroke="#cbd5e1" strokeWidth="2.5" />
                  <line x1="0" y1="14" x2="0" y2="24" stroke="#cbd5e1" strokeWidth="2.5" />
                  <line x1="20" y1="14" x2="20" y2="24" stroke="#22d3ee" strokeWidth="2.5" />
                  <rect x="-26" y="-18" width="52" height="34" rx="4" fill="#18181b" stroke="#475569" strokeWidth="1.8" />
                  <path d="M -26 -5 A 5 5 0 0 1 -26 5" fill="none" stroke="#94a3b8" strokeWidth="1.5" />
                  <text x="0" y="3" textAnchor="middle" fill="#e2e8f0" fontSize="8.5" fontFamily="monospace">LM358</text>
                </g>
              )}

              {(c.kind === "mcu" || c.kind === "rpi_pico" || c.kind === "arduino_uno") && (() => {
                const isPi = c.kind === "rpi_pico";
                const isUno = c.kind === "arduino_uno";
                const boardFill = isPi ? "#065f46" : isUno ? "#0e7490" : kidsTheme ? "#0f766e" : "#181d27";
                const boardStroke = isPi ? "#10b981" : isUno ? "#22d3ee" : kidsTheme ? "#14b8a6" : "#475569";
                const half = Math.ceil(c.pins.length / 2);
                return (
                  <g>
                    <rect x="-44" y="-62" width="88" height="124" rx="10" fill={boardFill} stroke={boardStroke} strokeWidth="2.2" />
                    {/* USB Port at Top or Bottom */}
                    <rect x="-14" y={isPi ? -68 : 48} width="28" height="16" rx="3" fill="#cbd5e1" stroke="#64748b" />
                    {/* Main Chip Silicon */}
                    <rect x="-24" y="-22" width="48" height="40" rx="5" fill={isPi ? "#0f172a" : "#cbd5e1"} stroke="#64748b" />
                    <text x="0" y="-4" textAnchor="middle" fill={isPi ? "#34d399" : "#0f172a"} fontSize="8.5" fontWeight="800" fontFamily="monospace">
                      {isPi ? "RP2040" : isUno ? "ATmega" : "ESP32"}
                    </text>
                    <text x="0" y="9" textAnchor="middle" fill={isPi ? "#a7f3d0" : "#334155"} fontSize="7" fontFamily="monospace">
                      {isPi ? "Pi Pico" : isUno ? "UNO 5V" : "S3 Core"}
                    </text>
                    {/* Power Status LED */}
                    <circle cx="0" cy="34" r="4.5" fill={isSimulating ? "#22d3ee" : "#475569"} filter={isSimulating ? "url(#glowCyan)" : undefined} />
                    {/* Clear Pin Labels on Left & Right Headers */}
                    {c.pins.map((p, i) => {
                      const off = getPinOffset(c, p);
                      const isLeft = off.dx < 0;
                      const showLabel = c.pins.length <= 4 || i < half || i >= half;
                      return (
                        showLabel && (
                          <text
                            key={p}
                            x={isLeft ? -38 : 38}
                            y={off.dy + 3}
                            textAnchor={isLeft ? "start" : "end"}
                            fill="#f1f5f9"
                            fontSize="7.5"
                            fontWeight="600"
                            fontFamily="monospace"
                          >
                            {p}
                          </text>
                        )
                      );
                    })}
                  </g>
                );
              })()}

              {/* === SENSORS === */}
              {c.kind === "ldr" && (
                <g>
                  <line x1="-30" y1="0" x2="30" y2="0" stroke="#94a3b8" strokeWidth="2.5" />
                  <circle cx="0" cy="0" r="16" fill="#fef3c7" stroke="#d97706" strokeWidth="2.2" />
                  <path d="M -8 -4 Q 0 -9, 8 -4 Q 0 1, -8 5 Q 0 9, 8 5" fill="none" stroke="#b45309" strokeWidth="2" />
                </g>
              )}

              {c.kind === "temp_sensor" && (
                <g>
                  <path d="M -16 10 A 16 16 0 1 1 16 10 Z" fill="#1e293b" stroke="#f59e0b" strokeWidth="1.8" />
                  <text x="0" y="3" textAnchor="middle" fill="#fde047" fontSize="7" fontFamily="monospace">TMP36</text>
                  <line x1="-16" y1="10" x2="-16" y2="30" stroke="#cbd5e1" strokeWidth="2" />
                  <line x1="0" y1="10" x2="0" y2="30" stroke="#cbd5e1" strokeWidth="2" />
                  <line x1="16" y1="10" x2="16" y2="30" stroke="#cbd5e1" strokeWidth="2" />
                </g>
              )}

              {c.kind === "ultrasonic" && (
                <g>
                  <line x1="-18" y1="18" x2="-18" y2="32" stroke="#cbd5e1" strokeWidth="2.5" />
                  <line x1="0" y1="18" x2="0" y2="32" stroke="#cbd5e1" strokeWidth="2.5" />
                  <line x1="18" y1="18" x2="18" y2="32" stroke="#cbd5e1" strokeWidth="2.5" />
                  <rect x="-32" y="-18" width="64" height="36" rx="6" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1.6" />
                  <circle cx="-15" cy="0" r="11" fill="#cbd5e1" stroke="#475569" strokeWidth="2" />
                  <circle cx="15" cy="0" r="11" fill="#cbd5e1" stroke="#475569" strokeWidth="2" />
                  <circle cx="-15" cy="0" r="5" fill="#334155" />
                  <circle cx="15" cy="0" r="5" fill="#334155" />
                </g>
              )}

              {c.kind === "moisture" && (
                <g>
                  <line x1="-10" y1="-34" x2="-10" y2="-26" stroke="#ef4444" strokeWidth="3" />
                  <line x1="10" y1="-34" x2="10" y2="-26" stroke="#eab308" strokeWidth="3" />
                  <rect x="-18" y="-26" width="36" height="22" rx="4" fill="#1e293b" stroke="#64748b" />
                  <rect x="-12" y="-4" width="8" height="32" rx="3" fill="#cbd5e1" />
                  <rect x="4" y="-4" width="8" height="32" rx="3" fill="#cbd5e1" />
                </g>
              )}

              {/* === OUTPUTS & DISPLAYS === */}
              {c.kind === "led" &&
                (() => {
                  const colorHex =
                    c.params?.ledColor === "rose"
                      ? "#f43f5e"
                      : c.params?.ledColor === "amber"
                      ? "#f59e0b"
                      : c.params?.ledColor === "cyan"
                      ? "#22d3ee"
                      : c.params?.ledColor === "violet"
                      ? "#a855f7"
                      : "#10b981";
                  const intensity = isSimulating ? st?.litIntensity ?? 0 : 0.1;
                  return (
                    <g>
                      <line x1="-30" y1="0" x2="30" y2="0" stroke="#94a3b8" strokeWidth="2.5" />
                      {intensity > 0.2 && (
                        <circle cx="0" cy="-4" r={16 + intensity * 12} fill={colorHex} opacity={intensity * 0.48} filter="url(#glowCyan)" />
                      )}
                      <circle cx="0" cy="-4" r="12" fill={colorHex} opacity={0.25 + intensity * 0.75} stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.5" />
                      <circle cx="-4" cy="-8" r="3" fill="#ffffff" opacity="0.65" />
                    </g>
                  );
                })()}

              {c.kind === "rgb_led" && (
                <g>
                  {isSimulating && (st?.litIntensity ?? 0) > 0.1 && (
                    <circle cx="0" cy="-4" r="24" fill="#a855f7" opacity="0.38" filter="url(#glowCyan)" />
                  )}
                  <circle cx="0" cy="-4" r="13" fill="#e2e8f0" stroke="#a855f7" strokeWidth="2" />
                  <circle cx="-4" cy="-6" r="3.5" fill="#f43f5e" />
                  <circle cx="4" cy="-6" r="3.5" fill="#10b981" />
                  <circle cx="0" cy="1" r="3.5" fill="#38bdf8" />
                </g>
              )}

              {c.kind === "oled" && (
                <g>
                  <line x1="-18" y1="24" x2="-18" y2="32" stroke="#cbd5e1" strokeWidth="2.5" />
                  <line x1="0" y1="24" x2="0" y2="32" stroke="#cbd5e1" strokeWidth="2.5" />
                  <line x1="18" y1="24" x2="18" y2="32" stroke="#cbd5e1" strokeWidth="2.5" />
                  <rect x="-36" y="-28" width="72" height="54" rx="7" fill="#1d4ed8" stroke="#3b82f6" strokeWidth="1.5" />
                  <rect x="-30" y="-21" width="60" height="40" rx="3" fill="#020617" />
                  {isSimulating && (st?.litIntensity ?? 1) > 0.2 ? (
                    <>
                      <path d="M -24 6 Q -18 -10, -12 6 T 0 6 T 12 6 T 24 6" fill="none" stroke="#22d3ee" strokeWidth="2" />
                      <text x="0" y="-10" textAnchor="middle" fill="#67e8f9" fontSize="7.5" fontFamily="monospace">
                        {telemetry.supplyVoltageV.toFixed(1)}V • {env.ambientTempC.toFixed(0)}°C
                      </text>
                    </>
                  ) : (
                    <text x="0" y="3" textAnchor="middle" fill="#475569" fontSize="8" fontFamily="monospace">OLED OFF</text>
                  )}
                </g>
              )}

              {c.kind === "seven_seg" && (
                <g>
                  <line x1="-30" y1="0" x2="30" y2="0" stroke="#94a3b8" strokeWidth="2.5" />
                  <rect x="-22" y="-28" width="44" height="56" rx="6" fill="#0f172a" stroke="#475569" strokeWidth="2" />
                  <text
                    x="0"
                    y="12"
                    textAnchor="middle"
                    fill={isSimulating && (st?.litIntensity ?? 0) > 0.2 ? "#f43f5e" : "#334155"}
                    fontSize="30"
                    fontWeight="800"
                    fontFamily="monospace"
                    filter={isSimulating && (st?.litIntensity ?? 0) > 0.2 ? "url(#glowCyan)" : undefined}
                  >
                    {Math.min(9, Math.max(0, Math.round(telemetry.supplyVoltageV)))}
                  </text>
                </g>
              )}

              {c.kind === "motor" && (
                <g>
                  <line x1="-32" y1="0" x2="32" y2="0" stroke="#94a3b8" strokeWidth="3" />
                  <circle cx="0" cy="0" r="24" fill="#64748b" stroke="#cbd5e1" strokeWidth="2" />
                  <g className={isSimulating && (st?.litIntensity ?? 0) > 0.1 ? "motor-spin" : ""}>
                    <line x1="-14" y1="0" x2="14" y2="0" stroke="#22d3ee" strokeWidth="3" strokeLinecap="round" />
                    <line x1="0" y1="-14" x2="0" y2="14" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
                  </g>
                  <circle cx="0" cy="0" r="5" fill="#0f172a" />
                </g>
              )}

              {c.kind === "servo" &&
                (() => {
                  const angle = st?.servoAngleDeg ?? 90;
                  return (
                    <g>
                      <line x1="-18" y1="18" x2="-18" y2="32" stroke="#ef4444" strokeWidth="2.5" />
                      <line x1="0" y1="18" x2="0" y2="32" stroke="#f59e0b" strokeWidth="2.5" />
                      <line x1="18" y1="18" x2="18" y2="32" stroke="#3b82f6" strokeWidth="2.5" />
                      <rect x="-26" y="-18" width="52" height="36" rx="5" fill="#2563eb" stroke="#93c5fd" strokeWidth="1.6" />
                      <g transform={`translate(8, 0) rotate(${angle - 90})`}>
                        <rect x="-4" y="-24" width="8" height="28" rx="4" fill="#f8fafc" stroke="#94a3b8" />
                        <circle cx="0" cy="0" r="5" fill="#cbd5e1" />
                      </g>
                    </g>
                  );
                })()}

              {c.kind === "buzzer" && (
                <g>
                  <line x1="-30" y1="0" x2="30" y2="0" stroke="#94a3b8" strokeWidth="2.5" />
                  {isSimulating && (st?.litIntensity ?? 0) > 0.5 && (
                    <circle cx="0" cy="0" r="29" fill="none" stroke="#22d3ee" strokeWidth="2.5" opacity="0.75" />
                  )}
                  <circle cx="0" cy="0" r="20" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
                  <circle cx="0" cy="0" r="6" fill="#475569" stroke="#cbd5e1" strokeWidth="1.5" />
                </g>
              )}

              {c.kind === "ground" && (
                <g>
                  <line x1="0" y1="-16" x2="0" y2="0" stroke="#64748b" strokeWidth="2.5" />
                  <line x1="-14" y1="0" x2="14" y2="0" stroke="#64748b" strokeWidth="2.5" />
                  <line x1="-9" y1="6" x2="9" y2="6" stroke="#64748b" strokeWidth="2.5" />
                  <line x1="-4" y1="12" x2="4" y2="12" stroke="#64748b" strokeWidth="2.5" />
                </g>
              )}

              {/* === NEW v2.0 COMPONENTS (18 PARTS) === */}
              {c.kind === "battery_4aa" && (
                <g>
                  <path d="M -10 -28 C -10 -36, -18 -34, -18 -42" fill="none" stroke="#ef4444" strokeWidth="3.5" strokeLinecap="round" />
                  <path d="M 10 -28 C 10 -36, 18 -34, 18 -42" fill="none" stroke="#3b82f6" strokeWidth="3.5" strokeLinecap="round" />
                  <rect x="-28" y="-26" width="56" height="54" rx="6" fill="#18181b" stroke="#52525b" strokeWidth="1.8" />
                  {[-18, -6, 6, 18].map((bx) => (
                    <g key={bx}>
                      <rect x={bx - 4.5} y="-20" width="9" height="42" rx="2" fill="#27272a" stroke="#71717a" strokeWidth="0.9" />
                      <rect x={bx - 4.5} y="-20" width="9" height="11" rx="1.5" fill="#d97706" />
                    </g>
                  ))}
                  <rect x="-24" y="2" width="48" height="15" rx="3" fill="#0f172a" fillOpacity="0.85" />
                  <text x="0" y="12.5" textAnchor="middle" fill="#fef08a" fontSize="9.5" fontWeight="800" fontFamily="monospace">
                    {c.value.toFixed(1)}V 4×AA
                  </text>
                </g>
              )}

              {c.kind === "solar_panel" && (
                <g>
                  <line x1="-44" y1="0" x2="-34" y2="0" stroke="#ef4444" strokeWidth="3.5" />
                  <line x1="34" y1="0" x2="44" y2="0" stroke="#3b82f6" strokeWidth="3.5" />
                  <rect x="-34" y="-24" width="68" height="48" rx="6" fill="#1e3a8a" stroke="#93c5fd" strokeWidth="2" />
                  <line x1="-12" y1="-24" x2="-12" y2="24" stroke="#60a5fa" strokeWidth="1" opacity="0.65" />
                  <line x1="12" y1="-24" x2="12" y2="24" stroke="#60a5fa" strokeWidth="1" opacity="0.65" />
                  <line x1="-34" y1="-8" x2="34" y2="-8" stroke="#60a5fa" strokeWidth="1" opacity="0.65" />
                  <line x1="-34" y1="8" x2="34" y2="8" stroke="#60a5fa" strokeWidth="1" opacity="0.65" />
                  <text x="0" y="-1" textAnchor="middle" fill="#fef08a" fontSize="9.5" fontWeight="800" fontFamily="monospace">
                    SOLAR
                  </text>
                  <text x="0" y="12" textAnchor="middle" fill="#bae6fd" fontSize="8" fontFamily="monospace">
                    {Math.round(env.lightLux)} lx
                  </text>
                </g>
              )}

              {c.kind === "fuse" &&
                (() => {
                  const blown = Boolean(c.params?.fuseBlown || st?.fuseTripped);
                  return (
                    <g>
                      <line x1="-30" y1="0" x2="30" y2="0" stroke="#94a3b8" strokeWidth="2.8" />
                      <rect x="-22" y="-9" width="44" height="18" rx="5" fill={blown ? "#450a0a" : "#cbd5e1"} fillOpacity={blown ? 0.6 : 0.25} stroke={blown ? "#ef4444" : "#94a3b8"} strokeWidth="1.6" />
                      <rect x="-22" y="-9" width="9" height="18" rx="2" fill="#cbd5e1" />
                      <rect x="13" y="-9" width="9" height="18" rx="2" fill="#cbd5e1" />
                      {blown ? (
                        <g>
                          <line x1="-13" y1="0" x2="-4" y2="-4" stroke="#ef4444" strokeWidth="2" />
                          <line x1="4" y1="4" x2="13" y2="0" stroke="#ef4444" strokeWidth="2" />
                          <text x="0" y="3" textAnchor="middle" fill="#fca5a5" fontSize="7.5" fontWeight="800">BLOWN</text>
                        </g>
                      ) : (
                        <path d="M -13 0 Q -6 -4, 0 0 Q 6 4, 13 0" fill="none" stroke="#f59e0b" strokeWidth="2.2" />
                      )}
                    </g>
                  );
                })()}

              {c.kind === "zener" && (
                <g>
                  <line x1="-30" y1="0" x2="30" y2="0" stroke="#94a3b8" strokeWidth="2.5" />
                  <rect x="-16" y="-8" width="32" height="16" rx="4" fill="#ea580c" stroke="#fed7aa" strokeWidth="1.3" />
                  <rect x="6" y="-8" width="4" height="16" fill="#0f172a" />
                  <text x="-3" y="3" textAnchor="middle" fill="#fff7ed" fontSize="7.5" fontWeight="800" fontFamily="monospace">
                    {c.value.toFixed(1)}V
                  </text>
                </g>
              )}

              {c.kind === "ic_555" && (
                <g>
                  <line x1="-20" y1="14" x2="-20" y2="24" stroke="#ef4444" strokeWidth="2.5" />
                  <line x1="0" y1="14" x2="0" y2="24" stroke="#3b82f6" strokeWidth="2.5" />
                  <line x1="20" y1="14" x2="20" y2="24" stroke="#22d3ee" strokeWidth="2.5" />
                  <rect x="-26" y="-18" width="52" height="34" rx="4" fill="#18181b" stroke="#38bdf8" strokeWidth="1.8" />
                  <circle cx="-18" cy="-10" r="2.2" fill="#94a3b8" />
                  <text x="0" y="0" textAnchor="middle" fill="#38bdf8" fontSize="9.5" fontWeight="800" fontFamily="monospace">NE555</text>
                  <circle cx="0" cy="9" r="3" fill={isSimulating && (st?.litIntensity ?? 0) > 0.4 ? "#22d3ee" : "#334155"} />
                </g>
              )}

              {c.kind === "ic_l293d" && (
                <g>
                  <line x1="-30" y1="16" x2="-30" y2="24" stroke="#ef4444" strokeWidth="2.5" />
                  <line x1="-10" y1="16" x2="-10" y2="24" stroke="#3b82f6" strokeWidth="2.5" />
                  <line x1="10" y1="16" x2="10" y2="24" stroke="#f59e0b" strokeWidth="2.5" />
                  <line x1="30" y1="16" x2="30" y2="24" stroke="#10b981" strokeWidth="2.5" />
                  <rect x="-34" y="-20" width="68" height="38" rx="4" fill="#18181b" stroke="#8b5cf6" strokeWidth="1.8" />
                  <text x="0" y="-1" textAnchor="middle" fill="#c4b5fd" fontSize="9" fontWeight="800" fontFamily="monospace">L293D</text>
                  <text x="0" y="10" textAnchor="middle" fill="#94a3b8" fontSize="7" fontFamily="monospace">H-BRIDGE</text>
                </g>
              )}

              {c.kind === "reg_7805" && (
                <g>
                  <rect x="-18" y="-28" width="36" height="14" rx="2" fill="#94a3b8" stroke="#64748b" />
                  <circle cx="0" cy="-21" r="4" fill="#1e293b" />
                  <rect x="-18" y="-14" width="36" height="28" rx="3" fill="#0f172a" stroke="#22d3ee" strokeWidth="1.8" />
                  <text x="0" y="3" textAnchor="middle" fill="#67e8f9" fontSize="8.5" fontWeight="800" fontFamily="monospace">7805</text>
                  <line x1="-20" y1="14" x2="-20" y2="32" stroke="#cbd5e1" strokeWidth="2.5" />
                  <line x1="0" y1="14" x2="0" y2="32" stroke="#cbd5e1" strokeWidth="2.5" />
                  <line x1="20" y1="14" x2="20" y2="32" stroke="#cbd5e1" strokeWidth="2.5" />
                </g>
              )}

              {(c.kind === "logic_and" || c.kind === "logic_or" || c.kind === "logic_not" || c.kind === "logic_xor") && (
                <g>
                  <line x1="-20" y1="14" x2="-20" y2="24" stroke="#cbd5e1" strokeWidth="2.5" />
                  {c.kind !== "logic_not" && <line x1="0" y1="14" x2="0" y2="24" stroke="#cbd5e1" strokeWidth="2.5" />}
                  <line x1="20" y1="14" x2="20" y2="24" stroke={st && st.litIntensity > 0.5 ? "#10b981" : "#64748b"} strokeWidth="2.5" />
                  <rect x="-26" y="-16" width="52" height="32" rx="6" fill="#0f172a" stroke={st && st.litIntensity > 0.5 ? "#10b981" : "#475569"} strokeWidth="2" />
                  <text x="0" y="3" textAnchor="middle" fill={st && st.litIntensity > 0.5 ? "#34d399" : "#94a3b8"} fontSize="9.5" fontWeight="800" fontFamily="monospace">
                    {c.kind === "logic_and" ? "AND" : c.kind === "logic_or" ? "OR" : c.kind === "logic_not" ? "NOT" : "XOR"}
                  </text>
                </g>
              )}

              {c.kind === "neopixel" && (
                <g>
                  <line x1="-20" y1="22" x2="-20" y2="32" stroke="#ef4444" strokeWidth="2.5" />
                  <line x1="0" y1="22" x2="0" y2="32" stroke="#f59e0b" strokeWidth="2.5" />
                  <line x1="20" y1="22" x2="20" y2="32" stroke="#3b82f6" strokeWidth="2.5" />
                  <circle cx="0" cy="0" r="24" fill="#0f172a" stroke="#64748b" strokeWidth="2" />
                  <circle cx="0" cy="0" r="10" fill="#1e293b" />
                  {["#f43f5e", "#f59e0b", "#eab308", "#10b981", "#22d3ee", "#3b82f6", "#8b5cf6", "#ec4899"].map((col, idx) => {
                    const phaseIdx = isSimulating && (st?.litIntensity ?? 0) > 0.1 ? (idx + Math.floor(Date.now() / 160)) % 8 : idx;
                    const palette = ["#f43f5e", "#f59e0b", "#eab308", "#10b981", "#22d3ee", "#3b82f6", "#8b5cf6", "#ec4899"];
                    const ang = (idx / 8) * Math.PI * 2;
                    const active = isSimulating && (st?.litIntensity ?? 0) > 0.1;
                    return (
                      <circle
                        key={col}
                        cx={Math.cos(ang) * 17}
                        cy={Math.sin(ang) * 17}
                        r="3.8"
                        fill={active ? palette[phaseIdx] : "#334155"}
                        filter={active ? "url(#glowCyan)" : undefined}
                      />
                    );
                  })}
                </g>
              )}

              {c.kind === "lcd_16x2" &&
                (() => {
                  const lit = isSimulating && (st?.litIntensity ?? 0) > 0.2;
                  const line1 = (lcdTextOverride || c.params?.lcdText || "FLUXBENCH 16x2").slice(0, 14);
                  const line2 = `${telemetry.supplyVoltageV.toFixed(1)}V  ${Math.round(telemetry.totalCurrentA * 1000)}mA`;
                  return (
                    <g>
                      <line x1="-20" y1="22" x2="-20" y2="30" stroke="#ef4444" strokeWidth="2.5" />
                      <line x1="0" y1="22" x2="0" y2="30" stroke="#3b82f6" strokeWidth="2.5" />
                      <line x1="20" y1="22" x2="20" y2="30" stroke="#22d3ee" strokeWidth="2.5" />
                      <rect x="-44" y="-22" width="88" height="44" rx="5" fill="#166534" stroke="#4ade80" strokeWidth="1.8" />
                      <rect x="-38" y="-15" width="76" height="30" rx="3" fill={lit ? "#a3e635" : "#365314"} stroke="#14532d" strokeWidth="1.2" />
                      <text x="0" y="-2" textAnchor="middle" fill={lit ? "#052e16" : "#4d7c0f"} fontSize="7.5" fontWeight="800" fontFamily="monospace">
                        {line1}
                      </text>
                      <text x="0" y="9" textAnchor="middle" fill={lit ? "#14532d" : "#4d7c0f"} fontSize="7" fontWeight="700" fontFamily="monospace">
                        {lit ? line2 : "LCD STANDBY"}
                      </text>
                    </g>
                  );
                })()}

              {c.kind === "led_matrix" &&
                (() => {
                  const lit = isSimulating && (st?.litIntensity ?? 0) > 0.2;
                  const pat = c.params?.matrixPattern ?? "smile";
                  const dots = [
                    [-12, -12], [-4, -12], [4, -12], [12, -12],
                    [-12, -4],  [-4, -4],  [4, -4],  [12, -4],
                    [-12, 4],   [-4, 4],   [4, 4],   [12, 4],
                    [-12, 12],  [-4, 12],  [4, 12],  [12, 12],
                  ];
                  const activeIdx =
                    pat === "heart"
                      ? new Set([1, 2, 4, 5, 6, 7, 9, 10, 13, 14])
                      : pat === "wave"
                      ? new Set([0, 5, 10, 7, 8, 13, 14, 11])
                      : new Set([1, 2, 8, 11, 13, 14]);
                  return (
                    <g>
                      <line x1="-20" y1="22" x2="-20" y2="32" stroke="#ef4444" strokeWidth="2.5" />
                      <line x1="0" y1="22" x2="0" y2="32" stroke="#f59e0b" strokeWidth="2.5" />
                      <line x1="20" y1="22" x2="20" y2="32" stroke="#3b82f6" strokeWidth="2.5" />
                      <rect x="-22" y="-22" width="44" height="44" rx="5" fill="#18181b" stroke="#64748b" strokeWidth="1.8" />
                      {dots.map(([dx, dy], i) => (
                        <circle
                          key={i}
                          cx={dx}
                          cy={dy}
                          r="2.8"
                          fill={lit && activeIdx.has(i) ? "#f43f5e" : "#27272a"}
                        />
                      ))}
                    </g>
                  );
                })()}

              {c.kind === "relay" &&
                (() => {
                  const energized = Boolean(st?.relayEnergized);
                  return (
                    <g>
                      <line x1="-30" y1="16" x2="-30" y2="24" stroke="#ef4444" strokeWidth="2.5" />
                      <line x1="-10" y1="16" x2="-10" y2="24" stroke="#3b82f6" strokeWidth="2.5" />
                      <line x1="10" y1="16" x2="10" y2="24" stroke="#f59e0b" strokeWidth="2.5" />
                      <line x1="30" y1="16" x2="30" y2="24" stroke="#10b981" strokeWidth="2.5" />
                      <rect x="-34" y="-20" width="68" height="38" rx="5" fill="#0284c7" stroke={energized ? "#fef08a" : "#7dd3fc"} strokeWidth="2" />
                      <text x="0" y="-6" textAnchor="middle" fill="#e0f2fe" fontSize="8" fontWeight="800" fontFamily="monospace">
                        5V RELAY
                      </text>
                      <circle cx="-12" cy="7" r="2.5" fill="#fef08a" />
                      <circle cx="12" cy="7" r="2.5" fill={energized ? "#4ade80" : "#94a3b8"} />
                      <line x1="-12" y1="7" x2="12" y2={energized ? 7 : 0} stroke="#fef08a" strokeWidth="2.5" />
                    </g>
                  );
                })()}

              {c.kind === "pir_sensor" &&
                (() => {
                  const active = Boolean(c.params?.motionDetected);
                  return (
                    <g>
                      <line x1="-20" y1="20" x2="-20" y2="32" stroke="#ef4444" strokeWidth="2.5" />
                      <line x1="0" y1="20" x2="0" y2="32" stroke="#f59e0b" strokeWidth="2.5" />
                      <line x1="20" y1="20" x2="20" y2="32" stroke="#3b82f6" strokeWidth="2.5" />
                      <rect x="-24" y="-20" width="48" height="40" rx="6" fill="#0f766e" stroke={active ? "#f43f5e" : "#2dd4bf"} strokeWidth="1.8" />
                      <circle cx="0" cy="0" r="14" fill={active ? "#fecdd3" : "#f8fafc"} stroke="#94a3b8" strokeWidth="1.8" />
                      <circle cx="0" cy="0" r="7" fill="none" stroke={active ? "#f43f5e" : "#94a3b8"} strokeWidth="1.4" strokeDasharray="3 2" />
                    </g>
                  );
                })()}

              {c.kind === "joystick" &&
                (() => {
                  const jx = ((c.params?.joystickX ?? 0) / 100) * 8;
                  const jy = ((c.params?.joystickY ?? 0) / 100) * 8;
                  return (
                    <g>
                      <line x1="-20" y1="22" x2="-20" y2="32" stroke="#ef4444" strokeWidth="2.5" />
                      <line x1="0" y1="22" x2="0" y2="32" stroke="#f59e0b" strokeWidth="2.5" />
                      <line x1="20" y1="22" x2="20" y2="32" stroke="#3b82f6" strokeWidth="2.5" />
                      <rect x="-24" y="-22" width="48" height="44" rx="6" fill="#1e293b" stroke="#64748b" strokeWidth="1.8" />
                      <circle cx="0" cy="0" r="15" fill="#0f172a" stroke="#475569" strokeWidth="2" />
                      <circle cx={jx} cy={jy} r="8.5" fill="#38bdf8" fillOpacity="0.85" stroke="#e0f2fe" strokeWidth="1.6" />
                    </g>
                  );
                })()}

              {c.kind === "sound_sensor" &&
                (() => {
                  const clap = Boolean(c.params?.soundClap);
                  return (
                    <g>
                      <line x1="-20" y1="18" x2="-20" y2="32" stroke="#ef4444" strokeWidth="2.5" />
                      <line x1="0" y1="18" x2="0" y2="32" stroke="#f59e0b" strokeWidth="2.5" />
                      <line x1="20" y1="18" x2="20" y2="32" stroke="#3b82f6" strokeWidth="2.5" />
                      <rect x="-28" y="-18" width="56" height="36" rx="6" fill="#991b1b" stroke={clap ? "#fef08a" : "#fca5a5"} strokeWidth="1.8" />
                      <circle cx="-10" cy="0" r="11" fill="#cbd5e1" stroke="#475569" strokeWidth="2" />
                      <circle cx="-10" cy="0" r="5.5" fill={clap ? "#f59e0b" : "#1e293b"} />
                      <rect x="6" y="-8" width="14" height="16" rx="2" fill="#2563eb" />
                    </g>
                  );
                })()}

              {c.kind === "keypad" && (
                <g>
                  <line x1="-30" y1="22" x2="-30" y2="28" stroke="#cbd5e1" strokeWidth="2" />
                  <line x1="-10" y1="22" x2="-10" y2="28" stroke="#cbd5e1" strokeWidth="2" />
                  <line x1="10" y1="22" x2="10" y2="28" stroke="#cbd5e1" strokeWidth="2" />
                  <line x1="30" y1="22" x2="30" y2="28" stroke="#cbd5e1" strokeWidth="2" />
                  <rect x="-24" y="-26" width="48" height="48" rx="5" fill="#1e293b" stroke="#64748b" strokeWidth="1.8" />
                  {[-14, -5, 5, 14].map((kx, i) =>
                    [-16, -6, 4, 14].map((ky, j) => (
                      <rect
                        key={`${i}-${j}`}
                        x={kx - 3.5}
                        y={ky - 3.5}
                        width="7"
                        height="7"
                        rx="1.5"
                        fill={i === 3 ? "#dc2626" : "#3b82f6"}
                      />
                    ))
                  )}
                  {c.params?.lastKey && (
                    <text x="0" y="-29" textAnchor="middle" fill="#67e8f9" fontSize="9" fontWeight="800" fontFamily="monospace">
                      KEY: {c.params.lastKey}
                    </text>
                  )}
                </g>
              )}

              {/* === AUTOMOTIVE, TIMING & POWER PACK (7 NEW PARTS) === */}
              {c.kind === "battery_car" && (
                <g>
                  {/* Heavy Automotive Lead-Acid Terminal Posts & Clamps */}
                  <line x1="-24" y1="-26" x2="-24" y2="-38" stroke="#ef4444" strokeWidth="5" strokeLinecap="round" />
                  <line x1="24" y1="-26" x2="24" y2="-38" stroke="#3b82f6" strokeWidth="5" strokeLinecap="round" />
                  <rect x="-36" y="-24" width="72" height="50" rx="6" fill="#18181b" stroke="#52525b" strokeWidth="2" />
                  <rect x="-36" y="-24" width="72" height="12" rx="4" fill="#dc2626" />
                  <rect x="-30" y="-30" width="12" height="6" rx="2" fill="#ef4444" />
                  <rect x="18" y="-30" width="12" height="6" rx="2" fill="#3b82f6" />
                  <text x="0" y="5" textAnchor="middle" fill="#fef08a" fontSize="11" fontWeight="900" fontFamily="monospace">
                    {c.value.toFixed(1)}V CAR
                  </text>
                  <text x="0" y="18" textAnchor="middle" fill="#94a3b8" fontSize="7.5" fontFamily="monospace">
                    60Ah LEAD-ACID
                  </text>
                </g>
              )}

              {c.kind === "relay_12v_spdt" &&
                (() => {
                  const energized = Boolean(st?.relayEnergized);
                  const welded = Boolean(c.params?.weldedContact);
                  return (
                    <g>
                      {[-40, -20, 0, 20, 40].map((px, i) => (
                        <line key={i} x1={px} y1="18" x2={px} y2="28" stroke="#94a3b8" strokeWidth="2.5" />
                      ))}
                      <rect
                        x="-46"
                        y="-24"
                        width="92"
                        height="44"
                        rx="7"
                        fill="#0f172a"
                        stroke={welded ? "#f43f5e" : energized ? "#f59e0b" : "#38bdf8"}
                        strokeWidth="2.2"
                      />
                      <text x="0" y="-6" textAnchor="middle" fill={welded ? "#fda4af" : energized ? "#fcd34d" : "#38bdf8"} fontSize="9.5" fontWeight="900" fontFamily="monospace">
                        {welded ? "WELDED!" : energized ? "IGN: 30→87" : "NC: 30→87a"}
                      </text>
                      <text x="0" y="9" textAnchor="middle" fill="#cbd5e1" fontSize="7.5" fontFamily="monospace">
                        12V SPDT • {c.label}
                      </text>
                    </g>
                  );
                })()}

              {c.kind === "oneshot_timer" &&
                (() => {
                  const active = Boolean(st?.relayEnergized);
                  const lockout = Boolean(c.params?.heldLockout);
                  const vSup = st?.nodeVPos ?? 0;
                  return (
                    <g>
                      {[-40, -20, 0, 20, 40].map((px, i) => (
                        <line key={i} x1={px} y1="18" x2={px} y2="28" stroke="#94a3b8" strokeWidth="2.5" />
                      ))}
                      <rect
                        x="-48"
                        y="-24"
                        width="96"
                        height="44"
                        rx="7"
                        fill="#172554"
                        stroke={active ? "#ef4444" : lockout ? "#a855f7" : vSup >= 8.5 ? "#10b981" : "#475569"}
                        strokeWidth="2.2"
                      />
                      <text x="0" y="-6" textAnchor="middle" fill={active ? "#fca5a5" : lockout ? "#e9d5ff" : vSup >= 8.5 ? "#6ee7b7" : "#94a3b8"} fontSize="9" fontWeight="900" fontFamily="monospace">
                        {vSup < 8.5 ? "UNPOWERED" : active ? `SIREN ${c.value || 60}s` : lockout ? "LOCKOUT" : "ARMED T1"}
                      </text>
                      <text x="0" y="9" textAnchor="middle" fill="#cbd5e1" fontSize="7.5" fontFamily="monospace">
                        1-SHOT • {c.params?.standbyMa ?? 5}mA
                      </text>
                    </g>
                  );
                })()}

              {c.kind === "dual_door_sensor" &&
                (() => {
                  const open = Boolean(c.params?.doorOpen);
                  return (
                    <g>
                      {[-30, -10, 10, 30].map((px, i) => (
                        <line key={i} x1={px} y1="16" x2={px} y2="26" stroke={i < 2 ? "#38bdf8" : "#f59e0b"} strokeWidth="2.5" />
                      ))}
                      <rect x="-38" y="-18" width="50" height="36" rx="5" fill="#1e293b" stroke={open ? "#f43f5e" : "#10b981"} strokeWidth="2" />
                      <rect x={open ? 28 : 16} y="-14" width="18" height="28" rx="4" fill="#334155" stroke="#f43f5e" strokeWidth="1.8" />
                      <text x="-13" y="-2" textAnchor="middle" fill={open ? "#fda4af" : "#6ee7b7"} fontSize="8" fontWeight="900" fontFamily="monospace">
                        {open ? "OPEN!" : "SHUT"}
                      </text>
                      <text x="-13" y="9" textAnchor="middle" fill="#cbd5e1" fontSize="6.5" fontFamily="monospace">
                        A+B REED
                      </text>
                    </g>
                  );
                })()}

              {c.kind === "ignition_switch" &&
                (() => {
                  const pos = c.params?.ignitionPos ?? "OFF";
                  return (
                    <g>
                      {[-30, -10, 10, 30].map((px, i) => (
                        <line key={i} x1={px} y1="16" x2={px} y2="26" stroke="#f59e0b" strokeWidth="2.5" />
                      ))}
                      <rect x="-38" y="-20" width="76" height="38" rx="7" fill="#1e293b" stroke="#f59e0b" strokeWidth="2" />
                      <text x="0" y="-3" textAnchor="middle" fill="#fcd34d" fontSize="10" fontWeight="900" fontFamily="monospace">
                        KEY: {pos}
                      </text>
                      <text x="0" y="10" textAnchor="middle" fill="#94a3b8" fontSize="6.8" fontFamily="monospace">
                        2×click to turn
                      </text>
                    </g>
                  );
                })()}

              {c.kind === "led_12v" &&
                (() => {
                  const lit = st?.litIntensity ?? 0;
                  return (
                    <g>
                      <line x1="-30" y1="0" x2="-15" y2="0" stroke="#ef4444" strokeWidth="2.5" />
                      <line x1="15" y1="0" x2="30" y2="0" stroke="#3b82f6" strokeWidth="2.5" />
                      {lit > 0.15 && (
                        <circle cx="0" cy="0" r={22 + lit * 8} fill="#f43f5e" opacity={lit * 0.45} filter="url(#glowCyan)" />
                      )}
                      <circle cx="0" cy="0" r="15" fill={lit > 0.15 ? "#ef4444" : "#450a0a"} stroke="#f43f5e" strokeWidth="2.2" />
                      <text x="0" y="3.5" textAnchor="middle" fill="#fff" fontSize="7.5" fontWeight="900" fontFamily="monospace">12V</text>
                    </g>
                  );
                })()}

              {c.kind === "blade_fuse" &&
                (() => {
                  const blown = Boolean(st?.fuseTripped || c.params?.fuseBlown);
                  const amps = c.value || 3;
                  return (
                    <g>
                      <line x1="-30" y1="0" x2="-20" y2="0" stroke="#94a3b8" strokeWidth="3" />
                      <line x1="20" y1="0" x2="30" y2="0" stroke="#94a3b8" strokeWidth="3" />
                      <rect x="-20" y="-13" width="40" height="26" rx="5" fill={blown ? "#7f1d1d" : "#6d28d9"} stroke={blown ? "#f87171" : "#c4b5fd"} strokeWidth="2" />
                      <text x="0" y="3.5" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="900" fontFamily="monospace">
                        {blown ? "BLWN" : `${amps}A`}
                      </text>
                    </g>
                  );
                })()}

              {c.kind === "fuse_box" &&
                (() => {
                  const blown = Boolean(c.params?.fuseBlown);
                  const hasPower = (st?.litIntensity ?? 0) > 0;
                  return (
                    <g>
                      <rect
                        x="-58"
                        y="-26"
                        width="116"
                        height="52"
                        rx="8"
                        fill="#0f172a"
                        stroke={blown ? "#f87171" : hasPower ? "#38bdf8" : "#475569"}
                        strokeWidth="2.2"
                      />
                      <text x="0" y="-15" textAnchor="middle" fill="#94a3b8" fontSize="6.8" fontWeight="800" fontFamily="monospace" letterSpacing="0.06em">
                        12V FUSE BOX
                      </text>
                      {/* F1 1A (IGN+) */}
                      <rect x="-48" y="-10" width="28" height="22" rx="4" fill={blown ? "#7f1d1d" : "#334155"} stroke={blown ? "#f87171" : "#cbd5e1"} strokeWidth="1.3" />
                      <text x="-34" y="-1" textAnchor="middle" fill="#e2e8f0" fontSize="6.5" fontWeight="900" fontFamily="monospace">F1</text>
                      <text x="-34" y="8" textAnchor="middle" fill="#fde047" fontSize="7" fontWeight="900" fontFamily="monospace">{blown ? "!" : "1A"}</text>
                      {/* F2 3A (BATT+) */}
                      <rect x="-14" y="-10" width="28" height="22" rx="4" fill={blown ? "#7f1d1d" : "#6d28d9"} stroke={blown ? "#f87171" : "#c4b5fd"} strokeWidth="1.3" />
                      <text x="0" y="-1" textAnchor="middle" fill="#f5f3ff" fontSize="6.5" fontWeight="900" fontFamily="monospace">F2</text>
                      <text x="0" y="8" textAnchor="middle" fill="#ffffff" fontSize="7" fontWeight="900" fontFamily="monospace">{blown ? "!" : "3A"}</text>
                      {/* F3 5A (BATT+) */}
                      <rect x="20" y="-10" width="28" height="22" rx="4" fill={blown ? "#7f1d1d" : "#b45309"} stroke={blown ? "#f87171" : "#fde68a"} strokeWidth="1.3" />
                      <text x="34" y="-1" textAnchor="middle" fill="#fffbeb" fontSize="6.5" fontWeight="900" fontFamily="monospace">F3</text>
                      <text x="34" y="8" textAnchor="middle" fill="#ffffff" fontSize="7" fontWeight="900" fontFamily="monospace">{blown ? "!" : "5A"}</text>
                      {/* Pin lead stems down to dy=30 */}
                      {[-50, -30, -10, 10, 30, 50].map((px, i) => (
                        <line key={i} x1={px} y1="26" x2={px} y2="30" stroke={i === 0 ? "#ef4444" : i === 1 ? "#f59e0b" : i === 5 ? "#3b82f6" : "#94a3b8"} strokeWidth="2.5" />
                      ))}
                      {/* Ground Bus Strip label */}
                      <text x="0" y="21" textAnchor="middle" fill={hasPower ? "#38bdf8" : "#64748b"} fontSize="5.8" fontWeight="800" fontFamily="monospace">
                        B+ • IGN • F1(IGN) • F2/F3(B+) • GND BUS
                      </text>
                    </g>
                  );
                })()}

              {c.kind === "delay_timer" &&
                (() => {
                  const energized = Boolean(st?.relayEnergized);
                  const rem = st?.timerRemainingSec ?? c.params?.delaySec ?? 3.0;
                  const prog = Math.max(0, Math.min(1, st?.timerProgress ?? 0));
                  const modeTag =
                    c.params?.delayMode === "off_delay"
                      ? "OFF-DLY"
                      : c.params?.delayMode === "cycle"
                      ? "FLASH"
                      : "ON-DLY";
                  return (
                    <g>
                      <line x1="-30" y1="16" x2="-30" y2="24" stroke="#ef4444" strokeWidth="2.5" />
                      <line x1="-10" y1="16" x2="-10" y2="24" stroke="#3b82f6" strokeWidth="2.5" />
                      <line x1="10" y1="16" x2="10" y2="24" stroke="#f59e0b" strokeWidth="2.5" />
                      <line x1="30" y1="16" x2="30" y2="24" stroke="#10b981" strokeWidth="2.5" />
                      <rect
                        x="-36"
                        y="-22"
                        width="72"
                        height="40"
                        rx="6"
                        fill="#0f172a"
                        stroke={energized ? "#4ade80" : "#f59e0b"}
                        strokeWidth="2"
                      />
                      <rect x="-29" y="-16" width="58" height="17" rx="3" fill="#020617" stroke="#334155" />
                      <text
                        x="0"
                        y="-4"
                        textAnchor="middle"
                        fill={energized ? "#4ade80" : "#fbbf24"}
                        fontSize="10"
                        fontWeight="800"
                        fontFamily="monospace"
                      >
                        {rem.toFixed(1)}s
                      </text>
                      {/* Live Countdown Progress Bar */}
                      <rect x="-29" y="4" width="58" height="4" rx="2" fill="#1e293b" />
                      <rect x="-29" y="4" width={58 * prog} height="4" rx="2" fill={energized ? "#10b981" : "#f59e0b"} />
                      <text x="0" y="15" textAnchor="middle" fill="#94a3b8" fontSize="6.8" fontWeight="700" fontFamily="monospace">
                        {modeTag} • {energized ? "CLOSED" : "OPEN"}
                      </text>
                    </g>
                  );
                })()}

              {c.kind === "buck_converter" &&
                (() => {
                  const active = (st?.litIntensity ?? 0) > 0.5;
                  return (
                    <g>
                      <line x1="-20" y1="18" x2="-20" y2="32" stroke="#ef4444" strokeWidth="2.5" />
                      <line x1="0" y1="18" x2="0" y2="32" stroke="#3b82f6" strokeWidth="2.5" />
                      <line x1="20" y1="18" x2="20" y2="32" stroke="#10b981" strokeWidth="2.5" />
                      <rect x="-34" y="-20" width="68" height="40" rx="6" fill="#1e3a8a" stroke={active ? "#38bdf8" : "#60a5fa"} strokeWidth="1.8" />
                      <rect x="-27" y="-13" width="32" height="17" rx="3" fill="#020617" stroke="#334155" />
                      <text x="-11" y="-1.5" textAnchor="middle" fill={active ? "#f43f5e" : "#475569"} fontSize="9" fontWeight="800" fontFamily="monospace">
                        {c.value.toFixed(1)}V
                      </text>
                      <circle cx="18" cy="-4" r="9.5" fill="#334155" stroke="#d97706" strokeWidth="3" />
                      <text x="0" y="14" textAnchor="middle" fill="#bae6fd" fontSize="7" fontWeight="700" fontFamily="monospace">
                        BUCK DC-DC
                      </text>
                    </g>
                  );
                })()}

              {c.kind === "incandescent_lamp" &&
                (() => {
                  const glow = isSimulating ? Math.min(1, st?.litIntensity ?? 0) : 0;
                  return (
                    <g>
                      <line x1="-30" y1="0" x2="30" y2="0" stroke="#94a3b8" strokeWidth="2.8" />
                      {glow > 0.1 && (
                        <circle
                          cx="0"
                          cy="-4"
                          r={18 + glow * 18}
                          fill="#fde047"
                          opacity={glow * 0.55}
                          filter="url(#glowCyan)"
                        />
                      )}
                      <circle
                        cx="0"
                        cy="-4"
                        r="15"
                        fill={glow > 0.1 ? "#fef08a" : "#cbd5e1"}
                        fillOpacity={0.3 + glow * 0.65}
                        stroke={glow > 0.1 ? "#facc15" : "#64748b"}
                        strokeWidth="1.8"
                      />
                      <path
                        d="M -6 5 L -4 -6 L 0 0 L 4 -6 L 6 5"
                        fill="none"
                        stroke={glow > 0.1 ? "#f97316" : "#475569"}
                        strokeWidth="2.2"
                      />
                      <rect x="-8" y="10" width="16" height="8" rx="2" fill="#94a3b8" stroke="#475569" />
                    </g>
                  );
                })()}

              {c.kind === "car_horn" &&
                (() => {
                  const honk = Boolean(isSimulating && st?.hornActive);
                  return (
                    <g>
                      <line x1="-30" y1="0" x2="30" y2="0" stroke="#94a3b8" strokeWidth="3" />
                      {honk && (
                        <>
                          <circle cx="0" cy="0" r="30" fill="none" stroke="#f59e0b" strokeWidth="2.5" opacity="0.8" />
                          <circle cx="0" cy="0" r="38" fill="none" stroke="#ef4444" strokeWidth="1.8" opacity="0.55" />
                        </>
                      )}
                      <circle cx="0" cy="0" r="22" fill="#18181b" stroke={honk ? "#f59e0b" : "#dc2626"} strokeWidth="3" />
                      <circle cx="0" cy="0" r="14" fill="#27272a" stroke="#71717a" strokeWidth="1.5" />
                      <circle cx="0" cy="0" r="5" fill={honk ? "#f59e0b" : "#dc2626"} />
                    </g>
                  );
                })()}

              {c.kind === "supercapacitor" &&
                (() => {
                  const pct = Math.max(0, Math.min(100, c.params?.chargePct ?? Math.round((st?.litIntensity ?? 0) * 100)));
                  return (
                    <g>
                      <line x1="-30" y1="0" x2="30" y2="0" stroke="#94a3b8" strokeWidth="2.8" />
                      <rect x="-20" y="-19" width="40" height="38" rx="7" fill="#065f46" stroke="#34d399" strokeWidth="1.8" />
                      <text x="0" y="-4" textAnchor="middle" fill="#6ee7b7" fontSize="9.5" fontWeight="800" fontFamily="monospace">
                        1.0F
                      </text>
                      <rect x="-14" y="4" width="28" height="6" rx="2" fill="#022c22" />
                      <rect x="-14" y="4" width={(28 * pct) / 100} height="6" rx="2" fill="#34d399" />
                    </g>
                  );
                })()}

              {c.kind === "dip_switch" &&
                (() => {
                  const bits = c.params?.dipBits ?? [true, false, true, false];
                  return (
                    <g>
                      <line x1="-30" y1="16" x2="-30" y2="24" stroke="#cbd5e1" strokeWidth="2.2" />
                      <line x1="-10" y1="16" x2="-10" y2="24" stroke="#cbd5e1" strokeWidth="2.2" />
                      <line x1="10" y1="16" x2="10" y2="24" stroke="#cbd5e1" strokeWidth="2.2" />
                      <line x1="30" y1="16" x2="30" y2="24" stroke="#cbd5e1" strokeWidth="2.2" />
                      <rect x="-34" y="-18" width="68" height="36" rx="5" fill="#dc2626" stroke="#fca5a5" strokeWidth="1.8" />
                      {[-24, -8, 8, 24].map((sx, idx) => (
                        <g key={sx}>
                          <rect x={sx - 4.5} y="-10" width="9" height="20" rx="2" fill="#0f172a" />
                          <rect
                            x={sx - 3.5}
                            y={bits[idx] ? "-8" : "1"}
                            width="7"
                            height="8"
                            rx="1.2"
                            fill={bits[idx] ? "#4ade80" : "#e2e8f0"}
                          />
                        </g>
                      ))}
                    </g>
                  );
                })()}
              </g>

              {/* Animated "Magic Smoke" Visual when Overheated / Overdriven in Realistic Physics Mode */}
              {isSimulating && st?.smoking && (
                <g style={{ pointerEvents: "none" }}>
                  <circle cx="-4" cy="-12" r="9" fill="#94a3b8" className="smoke-puff-1" />
                  <circle cx="5" cy="-14" r="11" fill="#64748b" className="smoke-puff-2" />
                  <circle cx="0" cy="-10" r="8" fill="#cbd5e1" className="smoke-puff-3" />
                  <text x="0" y="-28" textAnchor="middle" fill="#f87171" fontSize="9" fontWeight="900">
                    💨 SMOKE!
                  </text>
                </g>
              )}

              {/* High-Contrast Component Label Pill (readable over both dark canvas and white breadboard!) */}
              <g transform={`translate(0, ${c.kind === "mcu" || c.kind === "rpi_pico" || c.kind === "arduino_uno" ? 74 : 36})`}>
                <rect
                  x={-Math.max(36, c.label.length * 3.4)}
                  y="-9"
                  width={Math.max(72, c.label.length * 6.8)}
                  height="15"
                  rx="4"
                  fill={kidsTheme ? "#ffffff" : "#0f172a"}
                  fillOpacity="0.82"
                />
                <text
                  x="0"
                  y="2"
                  textAnchor="middle"
                  fill={kidsTheme ? "#0f172a" : "#e2e8f0"}
                  fontSize="9.5"
                  fontWeight="600"
                >
                  {c.label}
                </text>
              </g>
            </g>
          );
        })}

        {/* LAYER 4: Curved Color-Coded Jumper Wires (Supports both components and breadboard rails/holes!) */}
        {wires.map((w) => {
          const p1 = resolvePinPos(w.fromComp, w.fromPin);
          const p2 = resolvePinPos(w.toComp, w.toPin);
          if (!p1 || !p2) return null;

          const pathD = buildWirePath(p1, p2, w.waypoints);

          const wc = telemetry.wireCurrents[w.id];
          const hasFlow = isSimulating && showCurrentFlow && (wc?.currentA ?? 0) > 0.002;
          const isWireSelected = selectedWireId === w.id;

          return (
            <g
              key={w.id}
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onSelectComponent(null);
                onSelectWire?.(w.id);
              }}
            >
              <path d={pathD} fill="none" stroke="transparent" strokeWidth="14" />
              {(w.highlightedByAi || isWireSelected) && (
                <path
                  d={pathD}
                  fill="none"
                  stroke={isWireSelected ? "#22d3ee" : "#a855f7"}
                  strokeWidth="8.5"
                  strokeLinecap="round"
                  opacity="0.45"
                />
              )}
              <path
                d={pathD}
                fill="none"
                stroke={showThermal ? "#6366f1" : w.color}
                strokeWidth={isWireSelected ? 4.5 : 3.5}
                strokeLinecap="round"
                opacity={showThermal ? 0.65 : 0.94}
              />
              {hasFlow && (
                <path
                  d={pathD}
                  fill="none"
                  stroke="#67e8f9"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  className="current-stream"
                  filter="url(#glowCyan)"
                />
              )}
            </g>
          );
        })}

        {/* Rubber-Band Wire Preview (Supports 90° Orthogonal & Click-to-Bend Waypoints!) */}
        {wireStartCoords && mouseSvg && (
          <g style={{ pointerEvents: "none" }}>
            <path
              d={buildWirePath(wireStartCoords, mouseSvg, wireWaypoints)}
              fill="none"
              stroke={activeWireColor}
              strokeWidth="3"
              strokeDasharray="6 4"
              strokeLinecap="round"
            />
            {wireWaypoints.map((wp, idx) => (
              <circle key={idx} cx={wp.x} cy={wp.y} r="4" fill={activeWireColor} stroke="#ffffff" strokeWidth="1.5" />
            ))}
          </g>
        )}

        {/* LAYER 5: Always-On-Top Interactive Terminal Pads (NEVER buried behind batteries, wires, or probes!) */}
        {onConnectPins &&
          components.map((c) => {
            if (c.placed === false) return null;
            const isSelected = selectedId === c.id;
            const isPowerPart =
              c.kind === "vsource" ||
              c.kind === "battery_aa" ||
              c.kind === "battery_4aa" ||
              c.kind === "battery_coin" ||
              c.kind === "battery_lipo" ||
              c.kind === "battery_9v" ||
              c.kind === "battery_car" ||
              c.kind === "solar_panel";
            const isBoardPart =
              c.kind === "mcu" || c.kind === "rpi_pico" || c.kind === "arduino_uno";
            const isLabeledMultiPin =
              c.kind === "relay_12v_spdt" ||
              c.kind === "oneshot_timer" ||
              c.kind === "dual_door_sensor" ||
              c.kind === "ignition_switch" ||
              c.kind === "blade_fuse" ||
              c.kind === "fuse_box" ||
              c.kind === "delay_timer" ||
              c.kind === "relay" ||
              c.kind === "buck_converter" ||
              c.kind === "reg_7805" ||
              c.kind === "opamp";

            return (
              <g key={`pins-${c.id}`} transform={`translate(${c.x}, ${c.y})`}>
                {c.pins.map((p) => {
                  const off = getPinOffset(c, p);
                  const pk = `${c.id}:${p}`;
                  const isActiveStart = wireStart?.compId === c.id && wireStart?.pin === p;
                  const isHovered = hoveredPin === pk;
                  const colors = getPinBadgeColor(p);
                  const r = isActiveStart
                    ? 8.5
                    : isHovered
                    ? 8
                    : isPowerPart || isBoardPart || isLabeledMultiPin || wireMode || isSelected
                    ? 6.2
                    : 5;

                  return (
                    <g
                      key={pk}
                      transform={`translate(${off.dx}, ${off.dy})`}
                      className="cursor-crosshair"
                      onPointerDown={(e) => e.stopPropagation()}
                      onMouseEnter={() => setHoveredPin(pk)}
                      onMouseLeave={() => setHoveredPin(null)}
                      onClick={(e) => handlePinClick(e, c.id, p)}
                    >
                      {/* Invisible generous click hitbox */}
                      <circle r="11" fill="transparent" />
                      {/* Visible terminal ring */}
                      <circle
                        r={r}
                        fill={isActiveStart ? "#22d3ee" : colors.fill}
                        stroke={isHovered || isActiveStart ? "#ffffff" : colors.stroke}
                        strokeWidth={isHovered || isActiveStart ? 2.2 : 1.5}
                      />
                      {/* Permanent crisp + / - glyph on battery & power terminals */}
                      {(isPowerPart || p === "+" || p === "-") && (
                        <text
                          x="0"
                          y="3"
                          textAnchor="middle"
                          fill="#ffffff"
                          fontSize="8.5"
                          fontWeight="900"
                          style={{ pointerEvents: "none" }}
                        >
                          {p === "-" ? "−" : p}
                        </text>
                      )}
                      {/* Permanent crisp pin names on multi-pin relays, timers, sensors & switches */}
                      {isLabeledMultiPin && (
                        <g transform={`translate(0, ${off.dy >= 0 ? 12 : -10})`} style={{ pointerEvents: "none" }}>
                          <rect
                            x={Math.max(-22, -(p.length * 3.1 + 3))}
                            y="-6.5"
                            width={Math.min(44, p.length * 6.2 + 6)}
                            height="12"
                            rx="3"
                            fill={kidsTheme ? "rgba(255,255,255,0.92)" : "rgba(2,6,23,0.9)"}
                            stroke={kidsTheme ? "#94a3b8" : "#334155"}
                            strokeWidth="0.7"
                          />
                          <text
                            x="0"
                            y="2"
                            textAnchor="middle"
                            fill={kidsTheme ? "#0f172a" : "#e2e8f0"}
                            fontSize="7"
                            fontWeight="800"
                            fontFamily="monospace"
                          >
                            {p}
                          </text>
                        </g>
                      )}
                      {isHovered && (
                        <g transform="translate(0, -16)" style={{ pointerEvents: "none" }}>
                          <rect x="-20" y="-8" width="40" height="15" rx="4" fill="#020617" stroke="#22d3ee" strokeWidth="1" />
                          <text x="0" y="2.5" textAnchor="middle" fill="#67e8f9" fontSize="8.5" fontFamily="monospace" fontWeight="700">
                            {p}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </g>
            );
          })}

        {/* LAYER 6: Non-Blocking Floating Voltage / Current Probe Pills (Safely offset above terminals!) */}
        {(showProbes || showVoltages) &&
          components.map((c) => {
            if (c.placed === false || c.kind === "ground") return null;
            const st = telemetry.componentStats[c.id];
            if (!st) return null;
            const probeY = getProbeOffsetY(c);
            return (
              <g
                key={`probe-${c.id}`}
                transform={`translate(${c.x}, ${c.y + probeY})`}
                style={{ pointerEvents: "none" }}
              >
                <rect
                  x="-46"
                  y="-11"
                  width="92"
                  height="19"
                  rx="6"
                  fill="#0f172a"
                  fillOpacity="0.9"
                  stroke={st.soaWarning ? "#f59e0b" : "#22d3ee"}
                  strokeWidth="1.1"
                />
                <text
                  x="0"
                  y="1.5"
                  textAnchor="middle"
                  fill={st.soaWarning ? "#fbbf24" : "#67e8f9"}
                  fontSize="9"
                  fontFamily="monospace"
                  fontWeight="700"
                >
                  {showVoltages
                    ? `${st.nodeVPos.toFixed(2)} V`
                    : [
                        "mcu",
                        "rpi_pico",
                        "arduino_uno",
                        "buzzer",
                        "switch",
                        "servo",
                        "temp_sensor",
                        "ultrasonic",
                        "pir_sensor",
                        "sound_sensor",
                        "joystick",
                        "relay",
                        "delay_timer",
                        "dip_switch",
                        "buck_converter",
                        "incandescent_lamp",
                        "car_horn",
                        "supercapacitor",
                        "fuse",
                        "ic_555",
                        "reg_7805",
                        "logic_and",
                        "logic_or",
                        "logic_not",
                        "logic_xor",
                      ].includes(c.kind)
                    ? st.stateLabel
                    : `${(st.currentA * 1000).toFixed(1)} mA`}
                </text>
              </g>
            );
          })}

        {/* LAYER 7: Draggable Virtual Multimeter Probes (Red + and Black −) */}
        {probes && (
          <g>
            {(
              [
                { key: "black" as const, pt: probes.black, body: "#1e293b", accent: "#64748b", label: "− COM" },
                { key: "red" as const, pt: probes.red, body: "#dc2626", accent: "#fca5a5", label: "+ VΩ" },
              ] as const
            ).map((pr) => (
              <g
                key={pr.key}
                transform={`translate(${pr.pt.x}, ${pr.pt.y})`}
                className="cursor-grab"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setDraggingProbe(pr.key);
                }}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Metal Probe Needle pointing exactly at (0, 0) */}
                <line x1="0" y1="0" x2="14" y2="-18" stroke="#e2e8f0" strokeWidth="3" strokeLinecap="round" />
                {/* Insulated Probe Handle */}
                <line x1="14" y1="-18" x2="36" y2="-46" stroke={pr.body} strokeWidth="9" strokeLinecap="round" />
                <line x1="14" y1="-18" x2="36" y2="-46" stroke={pr.accent} strokeWidth="1.5" strokeLinecap="round" />
                {/* Tip Contact Ring */}
                <circle cx="0" cy="0" r="5" fill={pr.body} stroke="#ffffff" strokeWidth="1.8" />
                <rect x="20" y="-60" width="38" height="15" rx="4" fill="#020617" stroke={pr.accent} strokeWidth="1" />
                <text x="39" y="-50" textAnchor="middle" fill="#ffffff" fontSize="8" fontWeight="800" fontFamily="monospace">
                  {pr.label}
                </text>
              </g>
            ))}
          </g>
        )}

        {/* Thermal SOA Callout Card */}
        {showThermal && hottestComponent && (
          <g
            transform={`translate(${Math.min(545, hottestComponent.comp.x + 36)}, ${Math.max(
              24,
              hottestComponent.comp.y - 64
            )})`}
            style={{ pointerEvents: "none" }}
          >
            <rect width="228" height="68" rx="10" fill="#111827" fillOpacity="0.94" stroke={hottestComponent.warn ? "#f59e0b" : "#38bdf8"} strokeWidth="1.8" />
            <text x="12" y="21" fill="#f8fafc" fontSize="11.5" fontWeight="700">
              {hottestComponent.comp.label} — {hottestComponent.tempC.toFixed(1)} °C
            </text>
            <text x="12" y="38" fill="#cbd5e1" fontSize="10.5" fontFamily="monospace">
              Power: {hottestComponent.powerW.toFixed(2)} W
            </text>
            <text x="12" y="55" fill={hottestComponent.warn ? "#fbbf24" : "#34d399"} fontSize="10" fontWeight="600">
              {hottestComponent.warn ? "⚠ Approaching Thermal SOA Limit" : "✓ Within Safe Operating Area"}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
