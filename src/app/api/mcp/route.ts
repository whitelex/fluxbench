import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { metric } from "@vercel/functions";
import { authenticateMcpRequest } from "@/lib/server/apiKeys";
import { getSimulationsCollection } from "@/lib/server/mongodb";
import { COMPONENT_KNOWLEDGE } from "@/lib/sim/knowledge";
import { CIRCUIT_PRESETS } from "@/lib/sim/presets";
import { runCircuitSimulation } from "@/lib/sim/solver";
import type {
  AppMode,
  CircuitComponent,
  CircuitWire,
  ComponentKind,
  EnvironmentState,
} from "@/lib/sim/types";

const DEFAULT_ENV: EnvironmentState = {
  ambientTempC: 25,
  lightLux: 640,
  soilMoisturePct: 32,
  tiltPitch: 4.2,
  tiltRoll: -1.8,
  batteryPct: 78,
  beamBlocked: false,
  beamBlockPct: 0,
  activePianoKey: null,
  trafficPhase: "GREEN",
  reactionGo: false,
  soundEnabled: false,
  realisticFailures: true,
};

const COMPONENT_CATALOG_META: Partial<
  Record<ComponentKind, { pins: string[]; defaultVal: number; unit: string }>
> = {
  battery_aa: { pins: ["+", "-"], defaultVal: 1.5, unit: "V" },
  battery_4aa: { pins: ["+", "-"], defaultVal: 6.0, unit: "V" },
  battery_coin: { pins: ["+", "-"], defaultVal: 3.0, unit: "V" },
  battery_lipo: { pins: ["+", "-"], defaultVal: 3.7, unit: "V" },
  battery_9v: { pins: ["+", "-"], defaultVal: 9.0, unit: "V" },
  battery_car: { pins: ["+", "-"], defaultVal: 12.6, unit: "V" },
  solar_panel: { pins: ["+", "-"], defaultVal: 5.5, unit: "V" },
  buck_converter: { pins: ["IN+", "GND", "OUT+"], defaultVal: 5.0, unit: "V" },
  vsource: { pins: ["+", "-"], defaultVal: 5.0, unit: "V" },
  fuse: { pins: ["A", "B"], defaultVal: 0.5, unit: "A" },
  ground: { pins: ["GND"], defaultVal: 0, unit: "V" },
  resistor: { pins: ["A", "B"], defaultVal: 330, unit: "Ω" },
  capacitor: { pins: ["+", "-"], defaultVal: 10, unit: "µF" },
  supercapacitor: { pins: ["+", "-"], defaultVal: 5.0, unit: "V" },
  inductor: { pins: ["A", "B"], defaultVal: 47, unit: "µH" },
  potentiometer: { pins: ["1", "W", "3"], defaultVal: 10000, unit: "Ω" },
  switch: { pins: ["A", "B"], defaultVal: 0, unit: "Ω" },
  dip_switch: { pins: ["SW1", "SW2", "SW3", "SW4"], defaultVal: 5, unit: "V" },
  button: { pins: ["A", "B"], defaultVal: 0, unit: "Ω" },
  relay: { pins: ["COIL+", "COIL-", "COM", "NO"], defaultVal: 5, unit: "V" },
  delay_timer: { pins: ["IN+", "GND", "COM", "NO"], defaultVal: 3.0, unit: "s" },
  diode: { pins: ["A", "K"], defaultVal: 0.7, unit: "V" },
  zener: { pins: ["A", "K"], defaultVal: 5.1, unit: "V" },
  mosfet: { pins: ["G", "D", "S"], defaultVal: 40, unit: "V" },
  bjt: { pins: ["B", "C", "E"], defaultVal: 40, unit: "V" },
  reg_7805: { pins: ["IN", "GND", "OUT"], defaultVal: 5.0, unit: "V" },
  opamp: { pins: ["IN+", "IN-", "OUT"], defaultVal: 5, unit: "V" },
  ic_555: { pins: ["VCC", "GND", "OUT"], defaultVal: 2, unit: "Hz" },
  ic_l293d: { pins: ["IN1", "GND", "OUT1", "OUT2"], defaultVal: 9, unit: "V" },
  logic_and: { pins: ["A", "B", "Y"], defaultVal: 5, unit: "V" },
  logic_or: { pins: ["A", "B", "Y"], defaultVal: 5, unit: "V" },
  logic_not: { pins: ["A", "Y"], defaultVal: 5, unit: "V" },
  logic_xor: { pins: ["A", "B", "Y"], defaultVal: 5, unit: "V" },
  rpi_pico: { pins: ["3V3", "VBUS", "GP0", "GP2", "ADC0", "GND", "PWM", "D8", "SDA", "SCL"], defaultVal: 3.3, unit: "V" },
  arduino_uno: { pins: ["5V", "3V3", "A0", "GND", "PWM", "D8", "SDA", "SCL"], defaultVal: 5.0, unit: "V" },
  mcu: { pins: ["3V3", "5V", "ADC0", "GND", "PWM", "D8", "SDA", "SCL"], defaultVal: 3.3, unit: "V" },
  ldr: { pins: ["A", "B"], defaultVal: 1000, unit: "Ω" },
  temp_sensor: { pins: ["VCC", "OUT", "GND"], defaultVal: 25, unit: "°C" },
  ultrasonic: { pins: ["VCC", "ECHO", "GND"], defaultVal: 42, unit: "cm" },
  moisture: { pins: ["VCC", "SIG"], defaultVal: 32, unit: "%" },
  pir_sensor: { pins: ["VCC", "OUT", "GND"], defaultVal: 5, unit: "V" },
  sound_sensor: { pins: ["VCC", "OUT", "GND"], defaultVal: 5, unit: "V" },
  joystick: { pins: ["VCC", "VRX", "GND"], defaultVal: 5, unit: "V" },
  keypad: { pins: ["R1", "R2", "C1", "C2"], defaultVal: 5, unit: "V" },
  led: { pins: ["+", "-"], defaultVal: 2.0, unit: "V" },
  rgb_led: { pins: ["R", "G", "B", "GND"], defaultVal: 2.2, unit: "V" },
  neopixel: { pins: ["VCC", "DIN", "GND"], defaultVal: 5, unit: "V" },
  buzzer: { pins: ["+", "-"], defaultVal: 5, unit: "V" },
  car_horn: { pins: ["+", "-"], defaultVal: 12, unit: "V" },
  incandescent_lamp: { pins: ["A", "B"], defaultVal: 12, unit: "V" },
  motor: { pins: ["+", "-"], defaultVal: 12, unit: "V" },
  servo: { pins: ["VCC", "PWM", "GND"], defaultVal: 5, unit: "V" },
  oled: { pins: ["VCC", "GND", "SDA"], defaultVal: 3.3, unit: "V" },
  lcd_16x2: { pins: ["VCC", "GND", "SDA"], defaultVal: 5, unit: "V" },
  led_matrix: { pins: ["VCC", "DIN", "GND"], defaultVal: 5, unit: "V" },
  seven_seg: { pins: ["+", "-"], defaultVal: 5, unit: "V" },
};

const MCP_TOOLS = [
  {
    name: "list_components",
    description:
      "List all 56 FluxBench electronic components with their kind IDs, pin names, default values, and breadboard placement guidelines so you can build custom circuits.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "list_templates",
    description: "List built-in FluxBench circuit presets and Kids Academy courses.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "run_spice_check",
    description:
      "Execute Modified Nodal Analysis (MNA), thermal dissipation, Magic Smoke / DRC, and Bode cutoff analysis on a FluxBench netlist or preset.",
    inputSchema: {
      type: "object",
      properties: {
        presetId: { type: "string", description: "Optional preset ID if components/wires omitted" },
        components: { type: "array", description: "Array of CircuitComponent objects" },
        wires: { type: "array", description: "Array of CircuitWire objects" },
        environment: { type: "object", description: "Optional EnvironmentState overrides" },
        simTimeSec: { type: "number", description: "Simulation timestamp in seconds (useful for timed delay relays, default 0.5)" },
      },
    },
  },
  {
    name: "save_circuit",
    description:
      "Save a new or updated custom circuit simulation directly into the authenticated user's FluxBench MongoDB library (requires Bearer API key). Automatically runs SPICE verification and returns the saved simulationId.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Optional existing simulation ID to overwrite" },
        name: { type: "string", description: "Human-readable name for the circuit" },
        description: { type: "string", description: "Short summary of what the circuit does" },
        components: { type: "array", description: "Array of CircuitComponent objects" },
        wires: { type: "array", description: "Array of CircuitWire objects" },
        firmwareCpp: { type: "string", description: "Optional Arduino C++ firmware" },
        firmwarePython: { type: "string", description: "Optional MicroPython firmware" },
        drawings: {
          type: "array",
          description: "Optional dot-to-dot vector outlines (e.g. cube van top view, enclosure). Each item: { id, points:[{x,y}], closed?, color?, width?, dashed?, fill?, fillOpacity? }",
        },
        labels: {
          type: "array",
          description: "Optional text annotations placed on canvas. Each item: { id, x, y, text, color?, size?, bold? }",
        },
      },
      required: ["name", "components", "wires"],
    },
  },
  {
    name: "draw_annotations",
    description:
      "Add or replace crisp dot-to-dot vector outlines (e.g. vehicle/van top view, enclosure zones) and text labels on an existing saved FluxBench simulation (requires Bearer API key).",
    inputSchema: {
      type: "object",
      properties: {
        simulationId: { type: "string", description: "MongoDB simulation ID from list_my_simulations" },
        drawings: { type: "array", description: "Array of CanvasDrawing objects ({ id, points:[{x,y}], closed?, color?, width?, dashed?, fill?, fillOpacity? })" },
        labels: { type: "array", description: "Array of CanvasLabel objects ({ id, x, y, text, color?, size?, bold? })" },
        replace: { type: "boolean", description: "If true, replaces existing drawings/labels; otherwise appends (default false)" },
      },
      required: ["simulationId"],
    },
  },
  {
    name: "list_my_simulations",
    description:
      "List all simulations saved in the authenticated user's FluxBench MongoDB cloud library (requires Bearer API key).",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "get_simulation",
    description:
      "Load a specific saved simulation (components, wires, firmware) from the authenticated user's MongoDB library so you can inspect, debug, or modify it (requires Bearer API key).",
    inputSchema: {
      type: "object",
      properties: {
        simulationId: { type: "string", description: "MongoDB simulation ID from list_my_simulations" },
      },
      required: ["simulationId"],
    },
  },
  {
    name: "propose_prototype_patch",
    description:
      "Synthesize a quick hardware addition (buzzer alarm, timed delay, car horn/headlight, RC filter, NeoPixel, LCD, or status LED) on a preset and verify it via SPICE.",
    inputSchema: {
      type: "object",
      properties: {
        prompt: { type: "string", description: "Natural language hardware request" },
        basePresetId: { type: "string", description: "Current preset ID" },
      },
      required: ["prompt"],
    },
  },
  {
    name: "read_oscilloscope",
    description: "Return sampled CH1 PWM, CH2 Analog, CH3 Current, and I2C frames from the simulation.",
    inputSchema: {
      type: "object",
      properties: {
        presetId: { type: "string" },
      },
    },
  },
];

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-API-Key",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(req: NextRequest) {
  const auth = await authenticateMcpRequest(req);
  return NextResponse.json(
    {
      name: "fluxbench-mcp",
      version: "2.0.0",
      protocol: "model-context-protocol/2025-03-26",
      transport: "streamable-http-jsonrpc",
      status: "connected",
      authenticated: Boolean(auth),
      authMethod: auth?.authMethod ?? "anonymous",
      tools: MCP_TOOLS,
    },
    { headers: CORS_HEADERS }
  );
}

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  let method = "unknown";

  try {
    const body = await req.json();
    const id = body?.id ?? 1;
    method = String(body?.method ?? "unknown");
    const auth = await authenticateMcpRequest(req);

    if (method === "initialize") {
      metric("mcp.requests", 1, { method: "initialize", outcome: "success" });
      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id,
          result: {
            protocolVersion: "2025-03-26",
            serverInfo: { name: "fluxbench-mcp", version: "2.0.0" },
            capabilities: { tools: { listChanged: false } },
          },
        },
        { headers: CORS_HEADERS }
      );
    }

    if (method === "notifications/initialized") {
      return NextResponse.json({ jsonrpc: "2.0", id, result: {} }, { headers: CORS_HEADERS });
    }

    if (method === "tools/list") {
      metric("mcp.requests", 1, { method: "tools/list", outcome: "success" });
      return NextResponse.json(
        { jsonrpc: "2.0", id, result: { tools: MCP_TOOLS } },
        { headers: CORS_HEADERS }
      );
    }

    if (method === "tools/call") {
      const toolName = String(body?.params?.name ?? "");
      const args = (body?.params?.arguments ?? {}) as Record<string, unknown>;

      if (toolName === "list_components") {
        const catalog = Object.entries(COMPONENT_CATALOG_META).map(([kind, meta]) => ({
          kind,
          title: COMPONENT_KNOWLEDGE[kind as ComponentKind]?.title ?? kind,
          pins: meta?.pins ?? ["+", "-"],
          defaultVal: meta?.defaultVal ?? 0,
          unit: meta?.unit ?? "",
          typicalSpec: COMPONENT_KNOWLEDGE[kind as ComponentKind]?.typicalSpec ?? "",
        }));
        metric("mcp.requests", 1, { method: "tools/call", outcome: "success" });
        return NextResponse.json(
          {
            jsonrpc: "2.0",
            id,
            result: {
              content: [
                {
                  type: "text",
                  text: JSON.stringify(
                    {
                      totalComponents: catalog.length,
                      canvasBounds: { x: "60..760", y: "60..340", breadboardOrigin: { x: 115, y: 58 } },
                      components: catalog,
                    },
                    null,
                    2
                  ),
                },
              ],
            },
          },
          { headers: CORS_HEADERS }
        );
      }

      if (toolName === "list_templates") {
        metric("mcp.requests", 1, { method: "tools/call", outcome: "success" });
        return NextResponse.json(
          {
            jsonrpc: "2.0",
            id,
            result: {
              content: [
                {
                  type: "text",
                  text: JSON.stringify(
                    CIRCUIT_PRESETS.map((p) => ({
                      id: p.id,
                      name: p.name,
                      category: p.category,
                      difficulty: p.difficulty,
                      componentCount: p.components.length,
                    })),
                    null,
                    2
                  ),
                },
              ],
            },
          },
          { headers: CORS_HEADERS }
        );
      }

      if (toolName === "list_my_simulations") {
        if (!auth) {
          return NextResponse.json(
            {
              jsonrpc: "2.0",
              id,
              error: {
                code: -32001,
                message:
                  "Authentication required. Pass Header 'Authorization: Bearer fbk_live_...' created in FluxBench AI / MCP Studio.",
              },
            },
            { status: 401, headers: CORS_HEADERS }
          );
        }
        const col = await getSimulationsCollection();
        const docs = await col
          .find({ userId: auth.userId })
          .sort({ updatedAt: -1 })
          .limit(50)
          .toArray();
        metric("mcp.requests", 1, { method: "tools/call", outcome: "success" });
        return NextResponse.json(
          {
            jsonrpc: "2.0",
            id,
            result: {
              content: [
                {
                  type: "text",
                  text: JSON.stringify(
                    docs.map((d) => ({
                      simulationId: d._id?.toHexString() ?? "",
                      name: d.name,
                      description: d.description ?? "",
                      componentCount: d.components?.length ?? 0,
                      wireCount: d.wires?.length ?? 0,
                      updatedAt: d.updatedAt,
                    })),
                    null,
                    2
                  ),
                },
              ],
            },
          },
          { headers: CORS_HEADERS }
        );
      }

      if (toolName === "draw_annotations") {
        if (!auth) {
          return NextResponse.json(
            {
              jsonrpc: "2.0",
              id,
              error: { code: -32001, message: "Authentication required (Bearer API key)." },
            },
            { status: 401, headers: CORS_HEADERS }
          );
        }
        const simId = String(args.simulationId ?? "");
        if (!ObjectId.isValid(simId)) {
          return NextResponse.json(
            { jsonrpc: "2.0", id, error: { code: -32602, message: "Valid simulationId required." } },
            { status: 400, headers: CORS_HEADERS }
          );
        }
        const col = await getSimulationsCollection();
        const existing = await col.findOne({ _id: new ObjectId(simId), userId: auth.userId });
        if (!existing) {
          return NextResponse.json(
            { jsonrpc: "2.0", id, error: { code: -32004, message: "Simulation not found." } },
            { status: 404, headers: CORS_HEADERS }
          );
        }
        const replace = Boolean(args.replace);
        const nextDrawings = Array.isArray(args.drawings)
          ? replace
            ? args.drawings
            : [...(existing.drawings ?? []), ...args.drawings]
          : existing.drawings ?? [];
        const nextLabels = Array.isArray(args.labels)
          ? replace
            ? args.labels
            : [...(existing.labels ?? []), ...args.labels]
          : existing.labels ?? [];
        await col.updateOne(
          { _id: new ObjectId(simId), userId: auth.userId },
          { $set: { drawings: nextDrawings, labels: nextLabels, updatedAt: new Date() } }
        );
        return NextResponse.json(
          {
            jsonrpc: "2.0",
            id,
            result: {
              content: [
                {
                  type: "text",
                  text: JSON.stringify(
                    { ok: true, simulationId: simId, drawingCount: nextDrawings.length, labelCount: nextLabels.length },
                    null,
                    2
                  ),
                },
              ],
            },
          },
          { headers: CORS_HEADERS }
        );
      }

      if (toolName === "get_simulation") {
        if (!auth) {
          return NextResponse.json(
            {
              jsonrpc: "2.0",
              id,
              error: { code: -32001, message: "Authentication required (Bearer API key)." },
            },
            { status: 401, headers: CORS_HEADERS }
          );
        }
        const simId = String(args.simulationId ?? "");
        if (!ObjectId.isValid(simId)) {
          return NextResponse.json(
            { jsonrpc: "2.0", id, error: { code: -32602, message: "Invalid simulationId." } },
            { status: 400, headers: CORS_HEADERS }
          );
        }
        const col = await getSimulationsCollection();
        const doc = await col.findOne({ _id: new ObjectId(simId), userId: auth.userId });
        if (!doc) {
          return NextResponse.json(
            { jsonrpc: "2.0", id, error: { code: -32004, message: "Simulation not found." } },
            { status: 404, headers: CORS_HEADERS }
          );
        }
        metric("mcp.requests", 1, { method: "tools/call", outcome: "success" });
        return NextResponse.json(
          {
            jsonrpc: "2.0",
            id,
            result: {
              content: [
                {
                  type: "text",
                  text: JSON.stringify(
                    {
                      simulationId: doc._id?.toHexString(),
                      name: doc.name,
                      description: doc.description ?? "",
                      components: doc.components,
                      wires: doc.wires,
                      firmwareCpp: doc.firmwareCpp,
                      firmwarePython: doc.firmwarePython,
                    },
                    null,
                    2
                  ),
                },
              ],
            },
          },
          { headers: CORS_HEADERS }
        );
      }

      if (toolName === "save_circuit") {
        if (!auth) {
          return NextResponse.json(
            {
              jsonrpc: "2.0",
              id,
              error: {
                code: -32001,
                message:
                  "Authentication required to save circuits. Create an API key in FluxBench -> AI / MCP and pass Authorization: Bearer <key>.",
              },
            },
            { status: 401, headers: CORS_HEADERS }
          );
        }

        const name = String(args.name ?? "").trim().slice(0, 100);
        const description = String(args.description ?? "Created via FluxBench MCP").trim().slice(0, 280);
        const rawComps = Array.isArray(args.components) ? (args.components as CircuitComponent[]) : [];
        const rawWires = Array.isArray(args.wires) ? (args.wires as CircuitWire[]) : [];
        const rawDrawings = Array.isArray(args.drawings) ? args.drawings : undefined;
        const rawLabels = Array.isArray(args.labels) ? args.labels : undefined;
        const firmwareCpp = String(args.firmwareCpp ?? "");
        const firmwarePython = String(args.firmwarePython ?? "");

        if (!name || rawComps.length === 0) {
          return NextResponse.json(
            {
              jsonrpc: "2.0",
              id,
              error: { code: -32602, message: "name and at least one component are required." },
            },
            { status: 400, headers: CORS_HEADERS }
          );
        }

        // Normalize coordinates & required fields cleanly so external AI payloads always render nicely
        const normalizedComps: CircuitComponent[] = rawComps.map((c, idx) => {
          const meta = COMPONENT_CATALOG_META[c.kind];
          return {
            id: c.id || `${c.kind}_${idx + 1}`,
            kind: c.kind,
            label: c.label || COMPONENT_KNOWLEDGE[c.kind]?.title || c.kind,
            x: typeof c.x === "number" ? c.x : 180 + (idx % 5) * 110,
            y: typeof c.y === "number" ? c.y : 140 + Math.floor(idx / 5) * 90,
            schX: typeof c.schX === "number" ? c.schX : 120 + (idx % 5) * 105,
            schY: typeof c.schY === "number" ? c.schY : 120 + Math.floor(idx / 5) * 90,
            rotation: c.rotation,
            value: typeof c.value === "number" ? c.value : meta?.defaultVal ?? 0,
            unit: typeof c.unit === "string" ? c.unit : meta?.unit ?? "",
            pins: Array.isArray(c.pins) && c.pins.length > 0 ? c.pins : meta?.pins ?? ["+", "-"],
            params: c.params,
          };
        });

        const normalizedWires: CircuitWire[] = rawWires.map((w, idx) => ({
          id: w.id || `w_mcp_${idx + 1}`,
          fromComp: w.fromComp,
          fromPin: w.fromPin,
          toComp: w.toComp,
          toPin: w.toPin,
          color: w.color || "#22d3ee",
          netName: w.netName,
          waypoints: w.waypoints,
        }));

        const sim = runCircuitSimulation(normalizedComps, normalizedWires, DEFAULT_ENV, 0.5, undefined, 44);
        const maxTemp = Math.max(
          ...Object.values(sim.componentStats).map((s) => s.tempC),
          DEFAULT_ENV.ambientTempC
        );

        const col = await getSimulationsCollection();
        const now = new Date();
        const existingId =
          typeof args.id === "string" && ObjectId.isValid(args.id) ? args.id : null;

        let savedId = "";
        if (existingId) {
          const updated = await col.findOneAndUpdate(
            { _id: new ObjectId(existingId), userId: auth.userId },
            {
              $set: {
                name,
                description,
                mode: "breadboard" as AppMode,
                components: normalizedComps,
                wires: normalizedWires,
                ...(rawDrawings ? { drawings: rawDrawings } : {}),
                ...(rawLabels ? { labels: rawLabels } : {}),
                firmwareCpp,
                firmwarePython,
                updatedAt: now,
              },
            },
            { returnDocument: "after" }
          );
          if (!updated) {
            return NextResponse.json(
              { jsonrpc: "2.0", id, error: { code: -32004, message: "Simulation ID not found." } },
              { status: 404, headers: CORS_HEADERS }
            );
          }
          savedId = existingId;
        } else {
          const ins = await col.insertOne({
            userId: auth.userId,
            name,
            description,
            mode: "breadboard",
            components: normalizedComps,
            wires: normalizedWires,
            ...(rawDrawings ? { drawings: rawDrawings } : {}),
            ...(rawLabels ? { labels: rawLabels } : {}),
            firmwareCpp,
            firmwarePython,
            createdAt: now,
            updatedAt: now,
          });
          savedId = ins.insertedId.toHexString();
        }

        metric("mcp.requests", 1, { method: "tools/call", outcome: "success" });
        return NextResponse.json(
          {
            jsonrpc: "2.0",
            id,
            result: {
              content: [
                {
                  type: "text",
                  text: JSON.stringify(
                    {
                      saved: true,
                      simulationId: savedId,
                      name,
                      openInstructions:
                        "Open FluxBench -> click 'Save / Cloud' in the top bar -> click Load on this simulation!",
                      spiceVerification: {
                        status: sim.drcIssues.length === 0 ? "PASS" : "WARN",
                        supplyVoltageV: sim.supplyVoltageV,
                        totalCurrentMa: Number((sim.totalCurrentA * 1000).toFixed(1)),
                        totalPowerW: sim.totalPowerW,
                        maxTempC: Number(maxTemp.toFixed(1)),
                        drcIssues: sim.drcIssues,
                      },
                    },
                    null,
                    2
                  ),
                },
              ],
            },
          },
          { headers: CORS_HEADERS }
        );
      }

      if (toolName === "run_spice_check" || toolName === "read_oscilloscope") {
        const preset =
          CIRCUIT_PRESETS.find((p) => p.id === args.presetId) ?? CIRCUIT_PRESETS[0];
        const comps = (args.components as CircuitComponent[] | undefined) ?? preset.components;
        const wires = (args.wires as CircuitWire[] | undefined) ?? preset.wires;
        const env: EnvironmentState = {
          ...DEFAULT_ENV,
          ...((args.environment as Partial<EnvironmentState> | undefined) ?? {}),
        };
        const tSec = typeof args.simTimeSec === "number" ? args.simTimeSec : 0.25;

        const sim = runCircuitSimulation(comps, wires, env, tSec, undefined, 44);
        const maxTemp = Math.max(
          ...Object.values(sim.componentStats).map((s) => s.tempC),
          env.ambientTempC
        );

        metric("mcp.requests", 1, { method: "tools/call", outcome: "success" });
        return NextResponse.json(
          {
            jsonrpc: "2.0",
            id,
            result: {
              content: [
                {
                  type: "text",
                  text: JSON.stringify(
                    toolName === "read_oscilloscope"
                      ? {
                          supplyVoltageV: sim.supplyVoltageV,
                          cutoffFreqHz: sim.cutoffFreqHz,
                          i2cDecoded: sim.i2cDecoded,
                          ch1Sample: sim.waveforms.ch1Pwm.slice(0, 12),
                          ch2Sample: sim.waveforms.ch2Analog.slice(0, 12),
                        }
                      : {
                          status: sim.drcIssues.length === 0 ? "PASS" : "WARN",
                          supplyVoltageV: sim.supplyVoltageV,
                          totalCurrentMa: Number((sim.totalCurrentA * 1000).toFixed(1)),
                          totalPowerW: sim.totalPowerW,
                          maxTempC: Number(maxTemp.toFixed(1)),
                          estBatteryHours: sim.estBatteryHours,
                          drcIssues: sim.drcIssues,
                          componentStates: Object.fromEntries(
                            Object.entries(sim.componentStats).map(([k, v]) => [k, v.stateLabel])
                          ),
                        },
                    null,
                    2
                  ),
                },
              ],
            },
          },
          { headers: CORS_HEADERS }
        );
      }

      if (toolName === "propose_prototype_patch") {
        const prompt = String(args.prompt ?? "").toLowerCase();
        const preset =
          CIRCUIT_PRESETS.find((p) => p.id === args.basePresetId) ??
          CIRCUIT_PRESETS.find((p) => p.id === "smart-plant-mcp") ??
          CIRCUIT_PRESETS[0];

        const addedComponents: CircuitComponent[] = [];
        const addedWires: CircuitWire[] = [];
        let summary = "";
        let firmwareSnippet = "";
        const suffix = Date.now().toString().slice(-3);

        const src =
          preset.components.find((c) => c.kind === "mcu" || c.kind === "vsource") ??
          preset.components[0];
        const gnd = preset.components.find((c) => c.kind === "ground");

        if (prompt.includes("delay") || prompt.includes("timer")) {
          const dlyId = `dly_ai_${suffix}`;
          const bulbId = `bulb_ai_${suffix}`;
          addedComponents.push(
            {
              id: dlyId,
              kind: "delay_timer",
              label: "Timed Delay (3.0s)",
              x: 525,
              y: 132,
              schX: 470,
              schY: 280,
              value: 3.0,
              unit: "s",
              pins: ["IN+", "GND", "COM", "NO"],
              params: { delaySec: 3.0, delayMode: "on_delay", triggerStartSec: null },
              highlightedByAi: true,
            },
            {
              id: bulbId,
              kind: "incandescent_lamp",
              label: "12V Headlight",
              x: 635,
              y: 132,
              schX: 575,
              schY: 280,
              value: 12,
              unit: "V",
              pins: ["A", "B"],
              highlightedByAi: true,
            }
          );
          if (src) {
            addedWires.push(
              { id: `w_d1_${suffix}`, fromComp: src.id, fromPin: src.pins[0], toComp: dlyId, toPin: "IN+", color: "#ef4444", highlightedByAi: true },
              { id: `w_d2_${suffix}`, fromComp: src.id, fromPin: src.pins[0], toComp: dlyId, toPin: "COM", color: "#f59e0b", highlightedByAi: true }
            );
          }
          addedWires.push({ id: `w_d3_${suffix}`, fromComp: dlyId, fromPin: "NO", toComp: bulbId, toPin: "A", color: "#22d3ee", highlightedByAi: true });
          if (gnd) {
            addedWires.push(
              { id: `w_d4_${suffix}`, fromComp: dlyId, fromPin: "GND", toComp: gnd.id, toPin: "GND", color: "#475569", highlightedByAi: true },
              { id: `w_d5_${suffix}`, fromComp: bulbId, fromPin: "B", toComp: gnd.id, toPin: "GND", color: "#475569", highlightedByAi: true }
            );
          }
          summary = "Added 3.0s Timed Delay Relay + Lamp load & verified SPICE operating point.";
          firmwareSnippet = `\n// Added by FluxBench MCP\n// Timed Delay Relay armed for 3.0s delay-ON`;
        } else if (prompt.includes("buzzer") || prompt.includes("alarm") || prompt.includes("water")) {
          const buzId = `buz_ai_${suffix}`;
          addedComponents.push({
            id: buzId,
            kind: "buzzer",
            label: "Piezo Buzzer (AI)",
            x: 635,
            y: 120,
            schX: 575,
            schY: 115,
            value: 3.3,
            unit: "V",
            pins: ["+", "-"],
            params: { coilOhms: 180 },
            highlightedByAi: true,
          });
          if (src) {
            addedWires.push({
              id: `w_ai_1_${suffix}`,
              fromComp: src.id,
              fromPin: src.pins.includes("D8") ? "D8" : src.pins[0],
              toComp: buzId,
              toPin: "+",
              color: "#8b5cf6",
              highlightedByAi: true,
            });
          }
          if (gnd) {
            addedWires.push({
              id: `w_ai_2_${suffix}`,
              fromComp: buzId,
              fromPin: "-",
              toComp: gnd.id,
              toPin: "GND",
              color: "#475569",
              highlightedByAi: true,
            });
          }
          summary = "Added low-water Piezo Buzzer wired to GPIO D8 & verified thermal/current budget.";
          firmwareSnippet = `\n// Added by FluxBench MCP\nif (soilPct < 20) tone(PIN_D8, 2400);`;
        } else if (prompt.includes("filter") || prompt.includes("rc") || prompt.includes("smooth")) {
          const rId = `r_flt_${suffix}`;
          const cId = `c_flt_${suffix}`;
          addedComponents.push(
            {
              id: rId,
              kind: "resistor",
              label: "R_flt (1kΩ)",
              x: 535,
              y: 130,
              schX: 465,
              schY: 295,
              value: 1000,
              unit: "Ω",
              pins: ["A", "B"],
              highlightedByAi: true,
            },
            {
              id: cId,
              kind: "capacitor",
              label: "C_flt (10µF)",
              x: 625,
              y: 130,
              schX: 555,
              schY: 295,
              value: 10,
              unit: "µF",
              pins: ["+", "-"],
              highlightedByAi: true,
            }
          );
          if (src) {
            addedWires.push({
              id: `w_flt_1_${suffix}`,
              fromComp: src.id,
              fromPin: src.pins.includes("PWM") ? "PWM" : src.pins[0],
              toComp: rId,
              toPin: "A",
              color: "#8b5cf6",
              highlightedByAi: true,
            });
          }
          addedWires.push({
            id: `w_flt_2_${suffix}`,
            fromComp: rId,
            fromPin: "B",
            toComp: cId,
            toPin: "+",
            color: "#22d3ee",
            highlightedByAi: true,
          });
          if (gnd) {
            addedWires.push({
              id: `w_flt_3_${suffix}`,
              fromComp: cId,
              fromPin: "-",
              toComp: gnd.id,
              toPin: "GND",
              color: "#475569",
              highlightedByAi: true,
            });
          }
          summary = "Added 1kΩ + 10µF RC Low-Pass Filter (fc ≈ 15.9 Hz) on PWM rail & verified Bode response.";
          firmwareSnippet = `\n// Added RC Filter Smoothing (fc = 15.9 Hz)\nanalogWrite(PIN_PWM, smoothDuty);`;
        } else {
          const rId = `r_ai_${suffix}`;
          const ledId = `led_ai_${suffix}`;
          addedComponents.push(
            {
              id: rId,
              kind: "resistor",
              label: "R_status (330Ω)",
              x: 545,
              y: 195,
              schX: 480,
              schY: 300,
              value: 330,
              unit: "Ω",
              pins: ["A", "B"],
              highlightedByAi: true,
            },
            {
              id: ledId,
              kind: "led",
              label: "Cyan Status LED",
              x: 645,
              y: 195,
              schX: 570,
              schY: 300,
              value: 2.2,
              unit: "V",
              pins: ["+", "-"],
              params: { ledColor: "cyan", forwardV: 2.2 },
              highlightedByAi: true,
            }
          );
          if (src) {
            addedWires.push({
              id: `w_ai_r_${suffix}`,
              fromComp: src.id,
              fromPin: src.pins[0],
              toComp: rId,
              toPin: "A",
              color: "#8b5cf6",
              highlightedByAi: true,
            });
          }
          addedWires.push({
            id: `w_ai_l_${suffix}`,
            fromComp: rId,
            fromPin: "B",
            toComp: ledId,
            toPin: "+",
            color: "#22d3ee",
            highlightedByAi: true,
          });
          if (gnd) {
            addedWires.push({
              id: `w_ai_g_${suffix}`,
              fromComp: ledId,
              fromPin: "-",
              toComp: gnd.id,
              toPin: "GND",
              color: "#475569",
              highlightedByAi: true,
            });
          }
          summary = "Added current-limited Cyan Status LED (330Ω) & verified SPICE operating point.";
          firmwareSnippet = `\n// Added by FluxBench MCP\ndigitalWrite(STATUS_LED, HIGH);`;
        }

        const mergedComps = [...preset.components, ...addedComponents];
        const mergedWires = [...preset.wires, ...addedWires];
        const sim = runCircuitSimulation(mergedComps, mergedWires, DEFAULT_ENV, 0.25);
        const maxTemp = Math.max(
          ...Object.values(sim.componentStats).map((s) => s.tempC),
          DEFAULT_ENV.ambientTempC
        );

        metric("mcp.requests", 1, { method: "tools/call", outcome: "success" });
        return NextResponse.json(
          {
            jsonrpc: "2.0",
            id,
            result: {
              content: [
                {
                  type: "text",
                  text: JSON.stringify({
                    summary,
                    addedComponents,
                    addedWires,
                    firmwareSnippet,
                    verification: {
                      drcErrors: sim.drcIssues.filter((d) => d.severity === "error").length,
                      maxTempC: Number(maxTemp.toFixed(1)),
                      totalCurrentMa: Number((sim.totalCurrentA * 1000).toFixed(1)),
                      estBatteryHours: sim.estBatteryHours,
                      cutoffFreqHz: sim.cutoffFreqHz,
                    },
                  }),
                },
              ],
            },
          },
          { headers: CORS_HEADERS }
        );
      }

      metric("mcp.requests", 1, { method: "tools/call", outcome: "error" });
      return NextResponse.json(
        { jsonrpc: "2.0", id, error: { code: -32602, message: `Unknown tool: ${toolName}` } },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    metric("mcp.requests", 1, { method: "unknown", outcome: "error" });
    return NextResponse.json(
      { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } },
      { status: 400, headers: CORS_HEADERS }
    );
  } catch (err) {
    metric("mcp.requests", 1, { method: "parse_error", outcome: "error" });
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: err instanceof Error ? err.message : "Parse error" },
      },
      { status: 400, headers: CORS_HEADERS }
    );
  } finally {
    metric("mcp.duration_ms", performance.now() - startedAt, { method });
  }
}
