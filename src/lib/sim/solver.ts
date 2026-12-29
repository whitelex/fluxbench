import {
  canAutoPlugIntoBreadboard,
  findPluggedBreadboardHole,
  getPinOffset,
} from "./breadboard";
import type {
  BodePoint,
  CircuitComponent,
  CircuitWire,
  ComponentTelemetry,
  DrcIssue,
  EnvironmentState,
  LiveCodeOverrides,
  SimTelemetry,
} from "./types";

class DisjointSet {
  private parent = new Map<string, string>();

  find(x: string): string {
    if (!this.parent.has(x)) {
      this.parent.set(x, x);
      return x;
    }
    let root = x;
    while (this.parent.get(root) !== root) {
      root = this.parent.get(root)!;
    }
    let cur = x;
    while (cur !== root) {
      const next = this.parent.get(cur)!;
      this.parent.set(cur, root);
      cur = next;
    }
    return root;
  }

  union(a: string, b: string): void {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent.set(ra, rb);
  }
}

function solveLinearSystem(A: number[][], b: number[]): number[] {
  const n = b.length;
  if (n === 0) return [];
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxAbs = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(M[r][col]);
      if (val > maxAbs) {
        maxAbs = val;
        pivotRow = r;
      }
    }
    if (maxAbs < 1e-12) continue;
    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }
    const pivot = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / pivot;
      if (Math.abs(factor) < 1e-15) continue;
      for (let c = col; c <= n; c++) {
        M[r][c] -= factor * M[col][c];
      }
    }
  }

  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = M[i][n];
    for (let j = i + 1; j < n; j++) {
      sum -= M[i][j] * x[j];
    }
    const diag = M[i][i];
    x[i] = Math.abs(diag) > 1e-12 ? sum / diag : 0;
  }
  return x;
}

function pinKey(compId: string, pin: string): string {
  const netPin = compId === "__breadboard__" ? pin.split("@")[0] : pin;
  return `${compId}:${netPin}`;
}

export function isMcuKind(kind: CircuitComponent["kind"]): boolean {
  return kind === "mcu" || kind === "rpi_pico" || kind === "arduino_uno";
}

export function isBatteryOrSource(kind: CircuitComponent["kind"]): boolean {
  return (
    kind === "vsource" ||
    kind === "battery_aa" ||
    kind === "battery_4aa" ||
    kind === "battery_coin" ||
    kind === "battery_lipo" ||
    kind === "battery_9v" ||
    kind === "battery_car" ||
    kind === "solar_panel"
  );
}

export function runCircuitSimulation(
  components: CircuitComponent[],
  wires: CircuitWire[],
  env: EnvironmentState,
  simTimeSec: number,
  codeOverrides?: LiveCodeOverrides,
  breadboardCols = 22
): SimTelemetry {
  const activeComponents = components.filter((c) => c.placed !== false);
  const compMap = new Map(activeComponents.map((c) => [c.id, c]));
  const ds = new DisjointSet();
  const pluggedStrips: string[] = [];

  for (const c of activeComponents) {
    for (const p of c.pins) {
      const pk = pinKey(c.id, p);
      ds.find(pk);

      if (canAutoPlugIntoBreadboard(c.kind)) {
        const off = getPinOffset(c, p);
        const hole = findPluggedBreadboardHole(c.x + off.dx, c.y + off.dy, 8.5, 7.5, breadboardCols);
        if (hole) {
          const bbKey = pinKey("__breadboard__", hole.strip);
          ds.union(pk, bbKey);
          pluggedStrips.push(bbKey);
        }
      }
    }
  }

  for (const w of wires) {
    const fromValid = w.fromComp === "__breadboard__" || compMap.has(w.fromComp);
    const toValid = w.toComp === "__breadboard__" || compMap.has(w.toComp);
    if (fromValid && toValid) {
      ds.union(pinKey(w.fromComp, w.fromPin), pinKey(w.toComp, w.toPin));
    }
  }

  // Ground net resolution:
  // Only explicit `ground` symbols share a global 0V chassis net.
  // Do NOT silently union disconnected battery (−) or module GND pins —
  // learners must actually wire their return path to close the loop!
  let gndRoot: string | null = null;
  for (const c of activeComponents) {
    if (c.kind === "ground") {
      const r = ds.find(pinKey(c.id, c.pins[0] ?? "GND"));
      if (!gndRoot) gndRoot = r;
      else ds.union(gndRoot, r);
    }
  }
  // If no explicit ground symbol exists, pick ONE reference node as 0V without merging other nets
  if (!gndRoot) {
    for (const c of activeComponents) {
      if (isBatteryOrSource(c.kind) && c.pins.includes("-")) {
        gndRoot = ds.find(pinKey(c.id, "-"));
        break;
      }
    }
  }
  if (!gndRoot) {
    for (const c of activeComponents) {
      if (c.pins.includes("GND")) {
        gndRoot = ds.find(pinKey(c.id, "GND"));
        break;
      }
    }
  }
  if (gndRoot) gndRoot = ds.find(gndRoot);

  const netToIndex = new Map<string, number>();
  const allRoots = new Set<string>();
  for (const c of activeComponents) {
    for (const p of c.pins) {
      allRoots.add(ds.find(pinKey(c.id, p)));
    }
  }
  for (const w of wires) {
    if (w.fromComp === "__breadboard__") allRoots.add(ds.find(pinKey(w.fromComp, w.fromPin)));
    if (w.toComp === "__breadboard__") allRoots.add(ds.find(pinKey(w.toComp, w.toPin)));
  }
  for (const bbKey of pluggedStrips) {
    allRoots.add(ds.find(bbKey));
  }
  for (const r of allRoots) {
    if (r !== gndRoot) {
      netToIndex.set(r, netToIndex.size);
    }
  }

  const numNodes = netToIndex.size;

  type VBranch = {
    compId: string;
    posNet: string;
    negNet: string;
    voltage: number;
    esr: number;
  };
  const vBranches: VBranch[] = [];

  const batteryFactor = 0.85 + (env.batteryPct / 100) * 0.18;
  let primarySupplyV = 0;
  let totalCapacityMah = 2000;
  let primaryPwmDuty = codeOverrides?.pwmDutyOverride ?? 62;
  let primaryPwmFreqHz = 1000;

  const isBeamBroken = env.beamBlocked || env.beamBlockPct >= 50;
  const hasTrafficPins = activeComponents.some(
    (c) => isMcuKind(c.kind) && c.pins.includes("RED") && c.pins.includes("GRN")
  );
  const hasPianoKey = env.activePianoKey !== null;

  const externallyPoweredNets = new Set<string>();
  for (const c of activeComponents) {
    if (isBatteryOrSource(c.kind)) {
      const posNet = ds.find(pinKey(c.id, c.pins[0] ?? "+"));
      externallyPoweredNets.add(posNet);
    }
  }

  for (const c of activeComponents) {
    if (isBatteryOrSource(c.kind)) {
      const posNet = ds.find(pinKey(c.id, c.pins[0] ?? "+"));
      const negNet = ds.find(pinKey(c.id, c.pins[1] ?? "-"));
      const v =
        c.kind === "solar_panel"
          ? Number(((c.value || 5.5) * Math.min(1, Math.max(0.05, env.lightLux / 850))).toFixed(2))
          : c.kind === "vsource"
          ? c.value
          : c.value * batteryFactor;
      const defaultEsr =
        c.kind === "battery_coin"
          ? 15.0
          : c.kind === "solar_panel"
          ? 6.0
          : c.kind === "battery_9v"
          ? 1.5
          : c.kind === "battery_4aa"
          ? 0.6
          : c.kind === "battery_aa"
          ? 0.25
          : c.kind === "battery_lipo"
          ? 0.09
          : c.kind === "battery_car"
          ? 0.015
          : 0.08;
      primarySupplyV = Math.max(primarySupplyV, v);
      if (c.params?.capacityMah) totalCapacityMah = c.params.capacityMah;
      vBranches.push({
        compId: c.id,
        posNet,
        negNet,
        voltage: v,
        esr: c.params?.internalEsr ?? defaultEsr,
      });
    } else if (c.kind === "temp_sensor" && c.pins.includes("OUT") && c.pins.includes("GND")) {
      const vOut = Math.max(0.1, Math.min(2.0, 0.5 + env.ambientTempC * 0.01));
      vBranches.push({
        compId: `${c.id}_out`,
        posNet: ds.find(pinKey(c.id, "OUT")),
        negNet: ds.find(pinKey(c.id, "GND")),
        voltage: vOut,
        esr: 50,
      });
    } else if (c.kind === "pir_sensor" && c.pins.includes("OUT") && c.pins.includes("GND")) {
      vBranches.push({
        compId: `${c.id}_pir`,
        posNet: ds.find(pinKey(c.id, "OUT")),
        negNet: ds.find(pinKey(c.id, "GND")),
        voltage: c.params?.motionDetected ? 3.3 : 0.02,
        esr: 35,
      });
    } else if (c.kind === "sound_sensor" && c.pins.includes("OUT") && c.pins.includes("GND")) {
      vBranches.push({
        compId: `${c.id}_snd`,
        posNet: ds.find(pinKey(c.id, "OUT")),
        negNet: ds.find(pinKey(c.id, "GND")),
        voltage: c.params?.soundClap ? 3.3 : 0.02,
        esr: 35,
      });
    } else if (c.kind === "joystick" && c.pins.includes("VRX") && c.pins.includes("GND")) {
      const normX = ((c.params?.joystickX ?? 0) + 100) / 200;
      vBranches.push({
        compId: `${c.id}_vrx`,
        posNet: ds.find(pinKey(c.id, "VRX")),
        negNet: ds.find(pinKey(c.id, "GND")),
        voltage: normX * 3.3,
        esr: 45,
      });
    } else if (isMcuKind(c.kind)) {
      const gndPin = c.pins.includes("GND") ? "GND" : c.pins[c.pins.length - 1];
      const railV = (c.value || (c.kind === "arduino_uno" ? 5.0 : 3.3)) * Math.min(1.02, batteryFactor);
      primarySupplyV = Math.max(primarySupplyV, railV);
      primaryPwmDuty = codeOverrides?.pwmDutyOverride ?? c.params?.pwmDuty ?? 62;
      primaryPwmFreqHz = c.params?.pwmFreqHz ?? 1000;

      if (c.pins.includes("3V3")) {
        const railNet = ds.find(pinKey(c.id, "3V3"));
        if (!externallyPoweredNets.has(railNet)) {
          vBranches.push({
            compId: `${c.id}_rail`,
            posNet: railNet,
            negNet: ds.find(pinKey(c.id, gndPin)),
            voltage: 3.3 * Math.min(1.02, batteryFactor),
            esr: 0.12,
          });
        }
      }
      if (c.pins.includes("5V") || c.pins.includes("VBUS")) {
        const p5 = c.pins.includes("5V") ? "5V" : "VBUS";
        const railNet = ds.find(pinKey(c.id, p5));
        if (!externallyPoweredNets.has(railNet)) {
          vBranches.push({
            compId: `${c.id}_rail5v`,
            posNet: railNet,
            negNet: ds.find(pinKey(c.id, gndPin)),
            voltage: 5.0 * Math.min(1.02, batteryFactor),
            esr: 0.12,
          });
        }
      }
      if (c.pins.includes("PWM")) {
        vBranches.push({
          compId: `${c.id}_pwm`,
          posNet: ds.find(pinKey(c.id, "PWM")),
          negNet: ds.find(pinKey(c.id, gndPin)),
          voltage: railV * (primaryPwmDuty / 100),
          esr: 25,
        });
      }
      if (c.pins.includes("GP0") || c.pins.includes("GP2")) {
        const gp = c.pins.includes("GP0") ? "GP0" : "GP2";
        vBranches.push({
          compId: `${c.id}_${gp}`,
          posNet: ds.find(pinKey(c.id, gp)),
          negNet: ds.find(pinKey(c.id, gndPin)),
          voltage: railV,
          esr: 25,
        });
      }
      if (c.pins.includes("D8")) {
        const defaultAlarm =
          isBeamBroken ||
          env.lightLux < 150 ||
          env.soilMoisturePct < 35 ||
          hasPianoKey ||
          env.reactionGo;
        const alarmOn =
          codeOverrides?.d8Override !== undefined && codeOverrides.d8Override !== null
            ? codeOverrides.d8Override || hasPianoKey
            : defaultAlarm;
        vBranches.push({
          compId: `${c.id}_d8`,
          posNet: ds.find(pinKey(c.id, "D8")),
          negNet: ds.find(pinKey(c.id, gndPin)),
          voltage: alarmOn ? railV : 0.02,
          esr: 25,
        });
      }
      if (c.pins.includes("RED")) {
        vBranches.push({
          compId: `${c.id}_red`,
          posNet: ds.find(pinKey(c.id, "RED")),
          negNet: ds.find(pinKey(c.id, gndPin)),
          voltage: env.trafficPhase === "RED" ? railV : 0.02,
          esr: 25,
        });
      }
      if (c.pins.includes("YEL")) {
        vBranches.push({
          compId: `${c.id}_yel`,
          posNet: ds.find(pinKey(c.id, "YEL")),
          negNet: ds.find(pinKey(c.id, gndPin)),
          voltage: env.trafficPhase === "YELLOW" ? railV : 0.02,
          esr: 25,
        });
      }
      if (c.pins.includes("GRN")) {
        vBranches.push({
          compId: `${c.id}_grn`,
          posNet: ds.find(pinKey(c.id, "GRN")),
          negNet: ds.find(pinKey(c.id, gndPin)),
          voltage: env.trafficPhase === "GREEN" ? railV : 0.02,
          esr: 25,
        });
      }
    }
  }

  const size = numNodes + vBranches.length;
  let nodeV = new Array<number>(numNodes).fill(0);
  let branchI = new Array<number>(vBranches.length).fill(0);

  // 5 damped nonlinear iterations so cascaded active stages (Solar -> 7805 -> 555/Logic/Relay) converge cleanly
  for (let iter = 0; iter < 5; iter++) {
    const A: number[][] = Array.from({ length: size }, () => new Array<number>(size).fill(0));
    const b = new Array<number>(size).fill(0);

    for (let i = 0; i < numNodes; i++) {
      A[i][i] += 1e-7;
    }

    const stampResistor = (netA: string, netB: string, ohms: number) => {
      const g = 1 / Math.max(0.05, ohms);
      const ia = netToIndex.get(netA);
      const ib = netToIndex.get(netB);
      if (ia !== undefined) A[ia][ia] += g;
      if (ib !== undefined) A[ib][ib] += g;
      if (ia !== undefined && ib !== undefined) {
        A[ia][ib] -= g;
        A[ib][ia] -= g;
      }
    };

    const stampCurrentSource = (fromNet: string, toNet: string, amps: number) => {
      const ia = netToIndex.get(fromNet);
      const ib = netToIndex.get(toNet);
      if (ia !== undefined) b[ia] -= amps;
      if (ib !== undefined) b[ib] += amps;
    };

    const stampThevenin = (outNet: string, refNet: string, targetV: number, rOut = 30) => {
      stampResistor(outNet, refNet, rOut);
      stampCurrentSource(refNet, outNet, targetV / rOut);
    };

    const getNetV = (net: string) => {
      const idx = netToIndex.get(net);
      return idx === undefined ? 0 : nodeV[idx];
    };

    for (const c of activeComponents) {
      const p0 = c.pins[0] ? ds.find(pinKey(c.id, c.pins[0])) : null;
      const p1 = c.pins[1] ? ds.find(pinKey(c.id, c.pins[1])) : null;
      const p2 = c.pins[2] ? ds.find(pinKey(c.id, c.pins[2])) : null;
      const p3 = c.pins[3] ? ds.find(pinKey(c.id, c.pins[3])) : null;

      if (c.kind === "resistor" && p0 && p1) {
        stampResistor(p0, p1, Math.max(1, c.value));
      } else if (c.kind === "inductor" && p0 && p1) {
        stampResistor(p0, p1, 0.35);
      } else if (c.kind === "capacitor" && p0 && p1) {
        stampResistor(p0, p1, 2_000_000);
      } else if (c.kind === "supercapacitor" && p0 && p1) {
        const storedV = ((c.params?.chargePct ?? 0) / 100) * Math.min(5.5, c.value || 5.0);
        const extV = getNetV(p0) - getNetV(p1);
        if (storedV > 0.3 && extV < storedV - 0.15) {
          // Discharging stored energy back into connected load!
          stampThevenin(p0, p1, storedV, 12);
        } else {
          // Charging through low ESR
          stampResistor(p0, p1, 180);
        }
      } else if (c.kind === "fuse" && p0 && p1) {
        const vDiff = Math.abs(getNetV(p0) - getNetV(p1));
        const tripped = Boolean(c.params?.fuseBlown) || (iter > 0 && vDiff / 0.1 > (c.value || 1.0));
        stampResistor(p0, p1, tripped ? 10_000_000 : 0.1);
      } else if (c.kind === "blade_fuse" && p0 && p1) {
        const vDiff = Math.abs(getNetV(p0) - getNetV(p1));
        const ratingA = Math.max(0.5, c.value || 3.0);
        const tripped = Boolean(c.params?.fuseBlown) || (iter > 0 && vDiff / 0.08 > ratingA);
        stampResistor(p0, p1, tripped ? 10_000_000 : 0.08);
      } else if (c.kind === "fuse_box" && p0 && p1 && p2 && p3) {
        // BATT+(p0), IGN+(p1), F1(p2 1A from IGN+), F2(p3 3A from BATT+), F3(p4 5A from BATT+), GND(p5)
        const p4 = c.pins[4] ? ds.find(pinKey(c.id, c.pins[4])) : null;
        const blown = Boolean(c.params?.fuseBlown);
        stampResistor(p1, p2, blown ? 10_000_000 : 0.08);
        stampResistor(p0, p3, blown ? 10_000_000 : 0.08);
        if (p4) stampResistor(p0, p4, blown ? 10_000_000 : 0.08);
      } else if (c.kind === "led_12v" && p0 && p1) {
        // 12V panel indicator with internal current-limiting resistor (~600Ω)
        stampResistor(p0, p1, 600);
      } else if (c.kind === "dual_door_sensor" && p0 && p1 && p2 && p3) {
        // Two electrically isolated dry contacts driven by one magnet (A1-A2, B1-B2)
        const r = c.params?.doorOpen ? 0.15 : 10_000_000;
        stampResistor(p0, p1, r);
        stampResistor(p2, p3, r);
      } else if (c.kind === "ignition_switch" && p0 && p1 && p2 && p3) {
        // BAT (p0), ACC (p1), RUN (p2), START (p3)
        const pos = c.params?.ignitionPos ?? "OFF";
        stampResistor(p0, p1, pos === "ACC" || pos === "RUN" ? 0.15 : 10_000_000);
        stampResistor(p0, p2, pos === "RUN" || pos === "START" ? 0.15 : 10_000_000);
        stampResistor(p0, p3, pos === "START" ? 0.15 : 10_000_000);
      } else if (c.kind === "relay_12v_spdt" && p0 && p1 && p2 && p3) {
        // 86 (p0 coil+), 85 (p1 coil-), 30 (p2 COM), 87a (p3 NC), 87 (p4 NO)
        const p4 = c.pins[4] ? ds.find(pinKey(c.id, c.pins[4])) : null;
        stampResistor(p0, p1, 85); // Typical ~85Ω 12V automotive coil (~140mA)
        const coilV = getNetV(p0) - getNetV(p1);
        const energized = coilV >= 7.5;
        const welded = Boolean(c.params?.weldedContact);
        stampResistor(p2, p3, welded || !energized ? 0.12 : 10_000_000);
        if (p4) stampResistor(p2, p4, energized ? 0.12 : 10_000_000);
      } else if (c.kind === "oneshot_timer" && p0 && p1 && p2 && p3) {
        // V+ (p0), GND (p1), TRIG (p2), COM (p3), NO (p4)
        const p4 = c.pins[4] ? ds.find(pinKey(c.id, c.pins[4])) : null;
        const standbyA = Math.max(0.001, (c.params?.standbyMa ?? 5) / 1000);
        const standbyR = Math.max(100, 12.6 / standbyA);
        stampResistor(p0, p1, standbyR);
        // Weak internal pull-up on TRIG (~10kΩ) so grounded dry contact drops TRIG LOW
        stampResistor(p0, p2, 10_000);
        const vSup = getNetV(p0) - getNetV(p1);
        const trigLow = vSup >= 8.5 && getNetV(p2) - getNetV(p1) < 2.0;
        const pulseOn =
          vSup >= 8.5 &&
          !c.params?.heldLockout &&
          (Boolean(c.params?.pulseActive) || (trigLow && Boolean(c.params?.manualTrigger)));
        if (p4) stampResistor(p3, p4, pulseOn ? 0.15 : 10_000_000);
      } else if (c.kind === "switch" && p0 && p1) {
        const closed = c.params?.closed !== false;
        stampResistor(p0, p1, closed ? 0.15 : 10_000_000);
      } else if (c.kind === "button" && p0 && p1) {
        const closed = Boolean(c.params?.pressed || hasPianoKey || env.reactionGo);
        stampResistor(p0, p1, closed ? 0.35 : 10_000_000);
      } else if (c.kind === "relay" && p0 && p1 && p2 && p3) {
        // COIL+ (p0), GND (p1), COM (p2), NO (p3)
        stampResistor(p0, p1, 140);
        const coilV = getNetV(p0) - getNetV(p1);
        stampResistor(p2, p3, coilV >= 2.6 ? 0.2 : 10_000_000);
      } else if (c.kind === "delay_timer" && p0 && p1 && p2 && p3) {
        // IN+ (p0), GND (p1), COM (p2), NO (p3)
        stampResistor(p0, p1, 220);
        const inV = getNetV(p0) - getNetV(p1);
        const triggered = inV >= 2.4 || Boolean(c.params?.manualTrigger);
        const delaySec = Math.max(0.5, c.params?.delaySec ?? 3.0);
        const mode = c.params?.delayMode ?? "on_delay";
        let contactClosed = false;
        if (triggered) {
          if (mode === "cycle") {
            contactClosed = Math.floor(simTimeSec / delaySec) % 2 === 0;
          } else {
            const start = c.params?.triggerStartSec;
            const elapsed = start !== null && start !== undefined ? Math.max(0, simTimeSec - start) : 0;
            contactClosed = mode === "on_delay" ? elapsed >= delaySec : elapsed < delaySec;
          }
        }
        stampResistor(p2, p3, contactClosed ? 0.2 : 10_000_000);
      } else if (c.kind === "dip_switch" && gndRoot) {
        const bits = c.params?.dipBits ?? [true, false, true, false];
        [p0, p1, p2, p3].forEach((pNet, idx) => {
          if (pNet) {
            stampThevenin(pNet, gndRoot, bits[idx] ? (primarySupplyV > 0 ? Math.min(5, primarySupplyV) : 5.0) : 0.02, 50);
          }
        });
      } else if (c.kind === "buck_converter" && p0 && p1 && p2) {
        // IN+ (p0), GND (p1), OUT+ (p2)
        const vIn = getNetV(p0) - getNetV(p1);
        const targetOut = Math.max(1.2, Math.min(12, c.value || 5.0));
        stampResistor(p0, p1, 600);
        if (vIn >= targetOut + 0.6) {
          stampThevenin(p2, p1, targetOut, 0.35);
        } else if (vIn > 1.2) {
          stampThevenin(p2, p1, Math.max(0, vIn - 0.5), 1.5);
        }
      } else if (c.kind === "incandescent_lamp" && p0 && p1) {
        stampResistor(p0, p1, 48);
      } else if (c.kind === "car_horn" && p0 && p1) {
        stampResistor(p0, p1, 16);
      } else if (c.kind === "potentiometer" && p0 && p1) {
        const wiper = Math.max(0.02, Math.min(0.98, (c.params?.wiperPct ?? 50) / 100));
        const totalR = Math.max(100, c.value || 10000);
        if (p2) {
          stampResistor(p0, p1, totalR * wiper);
          stampResistor(p1, p2, totalR * (1 - wiper));
        } else {
          stampResistor(p0, p1, totalR * wiper);
        }
      } else if (c.kind === "ldr" && p0 && p1) {
        const effLux = isBeamBroken ? 12 : Math.max(20, env.lightLux * (1 - env.beamBlockPct / 130));
        const ldrOhms = Math.max(350, Math.min(80_000, 180_000 / Math.max(4, effLux)));
        stampResistor(p0, p1, ldrOhms);
      } else if (c.kind === "moisture" && p0 && p1) {
        const ohms = 45_000 - (env.soilMoisturePct / 100) * 43_000;
        stampResistor(p0, p1, Math.max(1000, ohms));
      } else if ((c.kind === "led" || c.kind === "diode") && p0 && p1) {
        const vf = c.kind === "diode" ? 0.7 : c.params?.forwardV ?? 2.0;
        const vd = getNetV(p0) - getNetV(p1);
        if (iter === 0 || vd >= vf * 0.72) {
          const rOn = c.kind === "diode" ? 6 : 18;
          stampResistor(p0, p1, rOn);
          stampCurrentSource(p1, p0, vf / rOn);
        } else {
          stampResistor(p0, p1, 5_000_000);
        }
      } else if (c.kind === "zener" && p0 && p1) {
        const vd = getNetV(p0) - getNetV(p1);
        const vz = c.value || 5.1;
        if (vd >= 0.65) {
          stampResistor(p0, p1, 8);
          stampCurrentSource(p1, p0, 0.7 / 8);
        } else if (-vd >= vz * 0.9) {
          stampResistor(p0, p1, 10);
          stampCurrentSource(p0, p1, vz / 10);
        } else {
          stampResistor(p0, p1, 5_000_000);
        }
      } else if (c.kind === "reg_7805" && p0 && p1 && p2) {
        // IN (p0), GND (p1), OUT (p2)
        const vIn = getNetV(p0) - getNetV(p1);
        stampResistor(p0, p1, 450);
        if (vIn >= 5.5) {
          stampThevenin(p2, p1, 5.0, 0.8);
        } else if (vIn > 1.0) {
          stampThevenin(p2, p1, Math.max(0, vIn - 1.2), 2.5);
        }
      } else if (c.kind === "ic_555" && p0 && p1 && p2) {
        // VCC (p0), GND (p1), OUT (p2)
        const vcc = getNetV(p0) - getNetV(p1);
        stampResistor(p0, p1, 320);
        const highPhase = Math.floor(simTimeSec * 2.5) % 2 === 0;
        if (vcc >= 3.0) {
          stampThevenin(p2, p1, highPhase ? Math.max(0, vcc - 0.6) : 0.05, 35);
        }
      } else if (c.kind === "ic_l293d" && p0 && p1 && p2 && p3) {
        // VCC (p0), IN1 (p1), OUT1 (p2), GND (p3)
        const vcc = getNetV(p0) - getNetV(p3);
        const in1 = getNetV(p1) - getNetV(p3);
        stampResistor(p0, p3, 250);
        if (vcc >= 3.5) {
          stampThevenin(p2, p3, in1 > 1.5 ? vcc - 0.8 : 0.1, 4);
        }
      } else if (
        (c.kind === "logic_and" || c.kind === "logic_or" || c.kind === "logic_xor") &&
        p0 &&
        p1 &&
        p2 &&
        gndRoot
      ) {
        const aHi = getNetV(p0) >= 1.6;
        const bHi = getNetV(p1) >= 1.6;
        const outHi =
          c.kind === "logic_and"
            ? aHi && bHi
            : c.kind === "logic_or"
            ? aHi || bHi
            : aHi !== bHi;
        stampThevenin(p2, gndRoot, outHi ? 5.0 : 0.02, 40);
      } else if (c.kind === "logic_not" && p0 && p1 && gndRoot) {
        const aHi = getNetV(p0) >= 1.6;
        stampThevenin(p1, gndRoot, !aHi ? 5.0 : 0.02, 40);
      } else if (c.kind === "rgb_led" && p0 && p1 && p2) {
        const gndPin = c.pins[3] ? ds.find(pinKey(c.id, c.pins[3])) : p2;
        for (const chNet of [p0, p1, p2]) {
          if (chNet === gndPin) continue;
          const vd = getNetV(chNet) - getNetV(gndPin);
          if (iter === 0 || vd >= 1.6) {
            stampResistor(chNet, gndPin, 22);
            stampCurrentSource(gndPin, chNet, 2.0 / 22);
          } else {
            stampResistor(chNet, gndPin, 5_000_000);
          }
        }
      } else if (c.kind === "mosfet" && p0 && p1 && p2) {
        const vgs = getNetV(p0) - getNetV(p2);
        const vth = 1.6;
        const rdsOn = c.params?.rdsOn ?? 0.65;
        stampResistor(p0, p2, 10_000_000);
        if (iter === 0 || vgs > vth) {
          const overdrive = Math.max(0.25, vgs - vth);
          const channelR = Math.min(500, rdsOn * (2.6 / overdrive));
          stampResistor(p1, p2, channelR);
        } else {
          stampResistor(p1, p2, 5_000_000);
        }
      } else if (c.kind === "bjt" && p0 && p1 && p2) {
        const vbe = getNetV(p0) - getNetV(p2);
        stampResistor(p0, p2, vbe > 0.6 ? 1200 : 1_000_000);
        if (iter === 0 || vbe > 0.62) {
          stampResistor(p1, p2, 4.5);
        } else {
          stampResistor(p1, p2, 5_000_000);
        }
      } else if (c.kind === "opamp" && p0 && p1 && p2) {
        stampResistor(p0, p1, 2_000_000);
        const vDiff = getNetV(p0) - getNetV(p1);
        const targetV = Math.max(0, Math.min(primarySupplyV || 5, 2.5 + vDiff * 12));
        if (gndRoot) stampThevenin(p2, gndRoot, targetV, 80);
      } else if (isMcuKind(c.kind) && p0) {
        const gndPinName = c.pins.includes("GND") ? "GND" : c.pins[c.pins.length - 1];
        const gNet = ds.find(pinKey(c.id, gndPinName));
        if (externallyPoweredNets.has(p0)) {
          stampResistor(p0, gNet, 95);
        }
      } else if (c.kind === "motor" && p0 && p1) {
        stampResistor(p0, p1, c.params?.coilOhms ?? 11.5);
      } else if (c.kind === "servo" && p0) {
        const gNet = c.pins.includes("GND") ? ds.find(pinKey(c.id, "GND")) : p1;
        if (gNet) stampResistor(p0, gNet, 45);
      } else if (c.kind === "buzzer" && p0 && p1) {
        stampResistor(p0, p1, c.params?.coilOhms ?? 180);
      } else if (
        (c.kind === "oled" ||
          c.kind === "lcd_16x2" ||
          c.kind === "led_matrix" ||
          c.kind === "neopixel" ||
          c.kind === "seven_seg") &&
        p0
      ) {
        const gNet = c.pins.includes("GND") ? ds.find(pinKey(c.id, "GND")) : p1;
        if (gNet) stampResistor(p0, gNet, c.kind === "neopixel" ? 95 : 165);
      } else if (
        (c.kind === "ultrasonic" ||
          c.kind === "temp_sensor" ||
          c.kind === "pir_sensor" ||
          c.kind === "sound_sensor" ||
          c.kind === "joystick" ||
          c.kind === "keypad") &&
        p0
      ) {
        const gNet = c.pins.includes("GND") ? ds.find(pinKey(c.id, "GND")) : p1;
        if (gNet) stampResistor(p0, gNet, 350);
      }
    }

    vBranches.forEach((vb, k) => {
      const row = numNodes + k;
      const ip = netToIndex.get(vb.posNet);
      const ineg = netToIndex.get(vb.negNet);
      if (ip !== undefined) {
        A[ip][row] += 1;
        A[row][ip] += 1;
      }
      if (ineg !== undefined) {
        A[ineg][row] -= 1;
        A[row][ineg] -= 1;
      }
      A[row][row] -= vb.esr;
      b[row] = vb.voltage;
    });

    const sol = solveLinearSystem(A, b);
    const nextNodeV = sol.slice(0, numNodes);
    nodeV = nodeV.map((oldV, idx) =>
      iter === 0 ? nextNodeV[idx] : oldV * 0.35 + nextNodeV[idx] * 0.65
    );
    branchI = sol.slice(numNodes);
  }

  const getSolvedNetV = (net: string): number => {
    const idx = netToIndex.get(net);
    return idx === undefined ? 0 : nodeV[idx];
  };

  const componentStats: Record<string, ComponentTelemetry> = {};
  const drcIssues: DrcIssue[] = [];
  let totalCurrentA = 0;
  let totalPowerW = 0;
  let buzzerActiveHz = 0;

  let sampleR = 1000;
  let sampleC = 10e-6;

  for (const c of activeComponents) {
    const p0 = c.pins[0] ? ds.find(pinKey(c.id, c.pins[0])) : "";
    const p1 = c.pins[1] ? ds.find(pinKey(c.id, c.pins[1])) : "";
    const p2 = c.pins[2] ? ds.find(pinKey(c.id, c.pins[2])) : "";
    const v0 = p0 ? getSolvedNetV(p0) : 0;
    const v1 = p1 ? getSolvedNetV(p1) : 0;
    const v2 = p2 ? getSolvedNetV(p2) : 0;

    let vDrop = Math.abs(v0 - v1);
    let currentA = 0;
    let powerW = 0;
    let litIntensity = 0;
    let stateLabel = "OK";
    let servoAngleDeg: number | undefined;
    let fuseTripped = false;
    let relayEnergized = false;
    let timerRemainingSec: number | undefined;
    let timerProgress: number | undefined;
    let hornActive = false;
    let overcurrentSmoke = false;

    if (c.kind === "resistor") {
      sampleR = Math.max(10, c.value);
      currentA = vDrop / Math.max(1, c.value);
      powerW = vDrop * currentA;
      stateLabel = `${(currentA * 1000).toFixed(1)} mA`;
    } else if (c.kind === "capacitor") {
      sampleC = Math.max(1e-9, (c.value || 10) * 1e-6);
      currentA = vDrop / 2_000_000;
      stateLabel = `${vDrop.toFixed(2)} V`;
    } else if (c.kind === "supercapacitor") {
      const pct = Math.round(c.params?.chargePct ?? Math.min(100, (vDrop / Math.max(1, c.value || 5)) * 100));
      currentA = vDrop / 180;
      litIntensity = pct / 100;
      stateLabel = `${pct}% (${vDrop.toFixed(1)}V)`;
    } else if (c.kind === "inductor") {
      currentA = vDrop / 0.35;
      powerW = vDrop * currentA;
      stateLabel = `${(currentA * 1000).toFixed(0)} mA`;
    } else if (c.kind === "fuse") {
      const estI = vDrop / 0.1;
      fuseTripped = Boolean(c.params?.fuseBlown) || estI > (c.value || 1.0);
      currentA = fuseTripped ? 0 : estI;
      stateLabel = fuseTripped ? "BLOWN! (Click Reset)" : `${(currentA * 1000).toFixed(0)} mA OK`;
      if (fuseTripped) {
        overcurrentSmoke = true;
        drcIssues.push({
          id: `fuse-${c.id}`,
          severity: "error",
          message: `${c.label} tripped (> ${c.value || 1.0}A overcurrent) — double-click Fuse to reset.`,
          componentId: c.id,
        });
      }
    } else if (c.kind === "blade_fuse") {
      const ratingA = Math.max(0.5, c.value || 3.0);
      const estI = vDrop / 0.08;
      fuseTripped = Boolean(c.params?.fuseBlown) || estI > ratingA;
      currentA = fuseTripped ? 0 : estI;
      stateLabel = fuseTripped ? `BLOWN (${ratingA}A)` : `${ratingA}A OK`;
      if (fuseTripped) {
        overcurrentSmoke = true;
        drcIssues.push({
          id: `bfuse-${c.id}`,
          severity: "error",
          message: `${c.label} (${ratingA}A blade fuse) blew — reset or check downstream load.`,
          componentId: c.id,
        });
      }
    } else if (c.kind === "fuse_box") {
      const blown = Boolean(c.params?.fuseBlown);
      const vBatt = Math.max(0, v0);
      currentA = blown ? 0 : vBatt > 1 ? 0.01 : 0;
      litIntensity = vBatt >= 8 ? 1 : 0;
      stateLabel = blown ? "FUSE BLOWN" : "F1 1A • F2 3A • F3 5A";
    } else if (c.kind === "led_12v") {
      currentA = Math.max(0, v0 - v1) / 600;
      powerW = Math.max(0, v0 - v1) * currentA;
      litIntensity = Math.min(1, Math.max(0, (v0 - v1 - 4.5) / 7.5));
      stateLabel = litIntensity > 0.2 ? "ON (12V)" : "OFF";
    } else if (c.kind === "dual_door_sensor") {
      const open = Boolean(c.params?.doorOpen);
      litIntensity = open ? 1 : 0;
      stateLabel = open ? "DOOR OPEN (A+B CLOSED)" : "DOOR CLOSED";
    } else if (c.kind === "ignition_switch") {
      const pos = c.params?.ignitionPos ?? "OFF";
      litIntensity = pos === "RUN" || pos === "START" ? 1 : pos === "ACC" ? 0.5 : 0;
      stateLabel = `KEY: ${pos}`;
    } else if (c.kind === "relay_12v_spdt") {
      const coilV = v0 - v1;
      relayEnergized = coilV >= 7.5;
      currentA = Math.max(0, coilV / 85);
      litIntensity = relayEnergized ? 1 : 0;
      stateLabel = c.params?.weldedContact
        ? "FAULT: 30-87a WELDED"
        : relayEnergized
        ? "IGN ON: 30→87 (87a OPEN)"
        : "ARMED: 30→87a (NC)";
    } else if (c.kind === "oneshot_timer") {
      const vSup = v0 - v1;
      const standbyMa = c.params?.standbyMa ?? 5;
      currentA = vSup >= 8.5 ? standbyMa / 1000 : 0;
      const trigLow = vSup >= 8.5 && v2 - v1 < 2.0;
      const pulseOn =
        vSup >= 8.5 &&
        !c.params?.heldLockout &&
        (Boolean(c.params?.pulseActive) || (trigLow && Boolean(c.params?.manualTrigger)));
      relayEnergized = pulseOn;
      litIntensity = pulseOn ? 1 : vSup >= 8.5 ? 0.35 : 0;
      stateLabel =
        vSup < 8.5
          ? "UNPOWERED"
          : c.params?.heldLockout
          ? "LOCKOUT (HELD >60s)"
          : pulseOn
          ? `SIREN PULSE (${c.value || 60}s)`
          : trigLow
          ? `TRIG LOW (${standbyMa}mA)`
          : `ARMED (${standbyMa}mA)`;
    } else if (c.kind === "switch") {
      const closed = c.params?.closed !== false;
      currentA = closed ? vDrop / 0.15 : 0;
      litIntensity = closed ? 1 : 0;
      stateLabel = closed ? "CLOSED (ON)" : "OPEN (OFF)";
    } else if (c.kind === "button") {
      const closed = Boolean(c.params?.pressed || hasPianoKey || env.reactionGo);
      currentA = closed ? vDrop / 0.35 : 0;
      litIntensity = closed ? 1 : 0;
      stateLabel = closed ? "PRESSED" : "OPEN";
    } else if (c.kind === "relay") {
      const coilV = v0 - v1;
      relayEnergized = coilV >= 2.6;
      currentA = Math.max(0, coilV / 140);
      litIntensity = relayEnergized ? 1 : 0;
      stateLabel = relayEnergized ? "CLICKED ON" : "IDLE (OPEN)";
    } else if (c.kind === "delay_timer") {
      const inV = v0 - v1;
      const triggered = inV >= 2.4 || Boolean(c.params?.manualTrigger);
      const delaySec = Math.max(0.5, c.params?.delaySec ?? 3.0);
      const mode = c.params?.delayMode ?? "on_delay";
      currentA = triggered ? Math.max(0.012, Math.abs(inV) / 220) : 0;
      if (!triggered) {
        relayEnergized = false;
        timerRemainingSec = delaySec;
        timerProgress = 0;
        stateLabel = `READY (${delaySec.toFixed(1)}s)`;
      } else if (mode === "cycle") {
        const phasePos = (simTimeSec % delaySec) / delaySec;
        relayEnergized = Math.floor(simTimeSec / delaySec) % 2 === 0;
        timerRemainingSec = Math.max(0, delaySec - (simTimeSec % delaySec));
        timerProgress = phasePos;
        stateLabel = relayEnergized
          ? `FLASH ON ${timerRemainingSec.toFixed(1)}s`
          : `FLASH OFF ${timerRemainingSec.toFixed(1)}s`;
      } else {
        const start = c.params?.triggerStartSec;
        const elapsed = start !== null && start !== undefined ? Math.max(0, simTimeSec - start) : 0;
        timerRemainingSec = Math.max(0, delaySec - elapsed);
        timerProgress = Math.min(1, elapsed / delaySec);
        if (mode === "on_delay") {
          relayEnergized = elapsed >= delaySec;
          stateLabel = relayEnergized ? "DELAY DONE: ON" : `WAIT ${timerRemainingSec.toFixed(1)}s`;
        } else {
          relayEnergized = elapsed < delaySec;
          stateLabel = relayEnergized ? `ON ${timerRemainingSec.toFixed(1)}s` : "AUTO-OFF";
        }
      }
      litIntensity = relayEnergized ? 1 : triggered ? 0.35 : 0;
    } else if (c.kind === "dip_switch") {
      const bits = c.params?.dipBits ?? [true, false, true, false];
      const str = bits.map((b) => (b ? "1" : "0")).join("");
      litIntensity = bits.some(Boolean) ? 1 : 0;
      stateLabel = `BIN ${str}`;
    } else if (c.kind === "buck_converter") {
      const vIn = v0 - v1;
      const targetOut = Math.max(1.2, Math.min(12, c.value || 5.0));
      currentA = vIn > 1.2 ? 0.025 : 0;
      powerW = vIn > 1.2 ? Math.max(0.02, vIn * currentA * 0.08) : 0;
      litIntensity = vIn >= targetOut + 0.6 ? 1 : 0;
      stateLabel = vIn >= targetOut + 0.6 ? `BUCK ${targetOut.toFixed(1)}V` : `IN ${vIn.toFixed(1)}V`;
    } else if (c.kind === "incandescent_lamp") {
      currentA = vDrop / 48;
      powerW = vDrop * currentA;
      litIntensity = Math.min(1.2, Math.max(0, (vDrop - 1.5) / 10.5));
      stateLabel = vDrop > 1.5 ? `GLOW ${(vDrop).toFixed(1)}V` : "OFF";
      if (vDrop > 16.5) {
        overcurrentSmoke = true;
        drcIssues.push({
          id: `bulb-${c.id}`,
          severity: "warning",
          message: `${c.label} overvolted at ${vDrop.toFixed(1)}V (>16V rated) — filament burning out!`,
          componentId: c.id,
        });
      }
    } else if (c.kind === "car_horn") {
      currentA = vDrop / 16;
      powerW = vDrop * currentA;
      hornActive = vDrop >= 5.5;
      litIntensity = hornActive ? 1 : 0;
      stateLabel = hornActive ? "HONK! 400/500Hz" : "SILENT";
    } else if (c.kind === "potentiometer") {
      const totalR = Math.max(100, c.value || 10000);
      const wiper = Math.max(0.02, Math.min(0.98, (c.params?.wiperPct ?? 50) / 100));
      currentA = vDrop / (totalR * wiper);
      powerW = vDrop * currentA;
      stateLabel = `${Math.round(wiper * 100)}% • ${v1.toFixed(2)} V`;
    } else if (c.kind === "ldr") {
      const effLux = isBeamBroken ? 12 : Math.max(20, env.lightLux * (1 - env.beamBlockPct / 130));
      const ldrOhms = Math.max(350, Math.min(80_000, 180_000 / Math.max(4, effLux)));
      currentA = vDrop / ldrOhms;
      powerW = vDrop * currentA;
      stateLabel = isBeamBroken ? "BLOCKED!" : `${Math.round(effLux)} lx`;
    } else if (c.kind === "temp_sensor") {
      const vOut = 0.5 + env.ambientTempC * 0.01;
      currentA = 0.0005;
      stateLabel = `${env.ambientTempC.toFixed(1)}°C (${vOut.toFixed(2)}V)`;
    } else if (c.kind === "pir_sensor") {
      litIntensity = c.params?.motionDetected ? 1 : 0;
      stateLabel = c.params?.motionDetected ? "MOTION! 3.3V" : "NO MOTION";
    } else if (c.kind === "sound_sensor") {
      litIntensity = c.params?.soundClap ? 1 : 0;
      stateLabel = c.params?.soundClap ? "CLAP! 3.3V" : "QUIET";
    } else if (c.kind === "joystick") {
      stateLabel = `X:${c.params?.joystickX ?? 0} Y:${c.params?.joystickY ?? 0}`;
    } else if (c.kind === "keypad") {
      stateLabel = `KEY: ${c.params?.lastKey ?? "#"}`;
    } else if (c.kind === "ultrasonic") {
      const vPwr = c.pins.includes("GND") ? Math.abs(v0 - getSolvedNetV(ds.find(pinKey(c.id, "GND")))) : vDrop;
      const dist = c.params?.distanceCm ?? 42;
      currentA = vPwr > 2.5 ? 0.015 : 0;
      litIntensity = vPwr > 2.5 ? 1 : 0;
      stateLabel = litIntensity > 0 ? `${dist} cm` : "NO PWR";
    } else if (c.kind === "moisture") {
      const ohms = Math.max(1000, 45_000 - (env.soilMoisturePct / 100) * 43_000);
      currentA = vDrop / ohms;
      powerW = vDrop * currentA;
      stateLabel = `${Math.round(env.soilMoisturePct)}% Wet`;
    } else if (c.kind === "led" || c.kind === "diode") {
      const vf = c.kind === "diode" ? 0.7 : c.params?.forwardV ?? 2.0;
      const forward = v0 - v1;
      if (forward > vf * 0.72) {
        currentA = Math.max(0, (forward - vf) / (c.kind === "diode" ? 6 : 18));
        powerW = forward * currentA;
        litIntensity = Math.min(1, currentA / 0.015);
        stateLabel =
          c.kind === "diode"
            ? `FWD ${(currentA * 1000).toFixed(0)}mA`
            : `${(currentA * 1000).toFixed(1)} mA ON`;
        if (c.kind === "led" && currentA > 0.035) {
          overcurrentSmoke = true;
          drcIssues.push({
            id: `overcurrent-${c.id}`,
            severity: "warning",
            message: `${c.label} drawing ${(currentA * 1000).toFixed(0)} mA (>30 mA rated) — add or increase series resistor.`,
            componentId: c.id,
          });
        }
      } else {
        stateLabel = c.kind === "diode" ? "BLOCKED" : "OFF";
      }
    } else if (c.kind === "zener") {
      const vd = v0 - v1;
      stateLabel = -vd >= (c.value || 5.1) * 0.85 ? `CLAMP ${c.value || 5.1}V` : `${vd.toFixed(2)}V`;
    } else if (c.kind === "reg_7805") {
      const vIn = v0 - v1;
      currentA = vIn > 1 ? 0.015 : 0;
      powerW = Math.max(0, (vIn - 5.0) * currentA);
      litIntensity = vIn >= 5.5 ? 1 : 0;
      stateLabel = vIn >= 5.5 ? "OUT 5.00V OK" : `LOW IN (${vIn.toFixed(1)}V)`;
    } else if (c.kind === "ic_555") {
      const vcc = v0 - v1;
      const hi = vcc >= 3.0 && Math.floor(simTimeSec * 2.5) % 2 === 0;
      litIntensity = hi ? 1 : 0;
      currentA = vcc >= 3.0 ? 0.012 : 0;
      stateLabel = vcc >= 3.0 ? (hi ? "PULSE HIGH" : "PULSE LOW") : "NO PWR";
    } else if (c.kind === "ic_l293d") {
      litIntensity = v0 >= 3.5 ? 1 : 0;
      stateLabel = litIntensity > 0 ? "H-BRIDGE ON" : "NO PWR";
    } else if (
      c.kind === "logic_and" ||
      c.kind === "logic_or" ||
      c.kind === "logic_xor" ||
      c.kind === "logic_not"
    ) {
      const outV = c.kind === "logic_not" ? v1 : v2;
      litIntensity = outV >= 2.0 ? 1 : 0;
      stateLabel = outV >= 2.0 ? "OUT: 1 (HIGH)" : "OUT: 0 (LOW)";
    } else if (c.kind === "rgb_led") {
      const activeV = Math.max(v0, v1, v2);
      currentA = activeV > 1.8 ? (activeV - 1.8) / 30 : 0;
      litIntensity = Math.min(1, currentA / 0.02);
      stateLabel = litIntensity > 0.1 ? `RGB ${(currentA * 1000).toFixed(0)}mA` : "OFF";
    } else if (c.kind === "mosfet") {
      const vgs = v0 - v2;
      const vds = Math.abs(v1 - v2);
      vDrop = vds;
      const rdsOn = c.params?.rdsOn ?? 0.65;
      if (vgs > 1.6) {
        const overdrive = Math.max(0.25, vgs - 1.6);
        const channelR = Math.min(500, rdsOn * (2.6 / overdrive));
        currentA = vds / channelR;
        powerW = vds * currentA + currentA * currentA * 0.42;
        litIntensity = Math.min(1, currentA / 1.0);
        stateLabel = `ON • Vgs ${vgs.toFixed(1)}V`;
      } else {
        stateLabel = `CUTOFF • Vgs ${vgs.toFixed(1)}V`;
      }
    } else if (c.kind === "bjt") {
      const vbe = v0 - v2;
      const vce = Math.abs(v1 - v2);
      vDrop = vce;
      if (vbe > 0.62) {
        currentA = vce / 4.5;
        powerW = vce * currentA;
        litIntensity = Math.min(1, currentA / 0.2);
        stateLabel = `ACTIVE • ${(currentA * 1000).toFixed(0)}mA`;
      } else {
        stateLabel = "CUTOFF";
      }
    } else if (c.kind === "opamp") {
      currentA = 0.002;
      stateLabel = `OUT ${v2.toFixed(2)}V`;
    } else if (c.kind === "motor") {
      const coilR = c.params?.coilOhms ?? 11.5;
      currentA = vDrop / coilR;
      powerW = vDrop * currentA;
      litIntensity = Math.min(1, currentA / 0.9);
      stateLabel = `${Math.round(litIntensity * 2400)} RPM`;
    } else if (c.kind === "servo") {
      const vPwr = c.pins.includes("GND") ? Math.abs(v0 - getSolvedNetV(ds.find(pinKey(c.id, "GND")))) : vDrop;
      currentA = vPwr > 2.5 ? 0.08 : 0;
      litIntensity = vPwr > 2.5 ? 1 : 0;
      const joy = activeComponents.find((x) => x.kind === "joystick");
      const angleSource = joy
        ? (((joy.params?.joystickX ?? 0) + 100) / 200) * 180
        : ((primaryPwmDuty || 50) / 100) * 180;
      servoAngleDeg = Math.round(angleSource);
      stateLabel = litIntensity > 0 ? `${servoAngleDeg}°` : "NO PWR";
    } else if (c.kind === "buzzer") {
      const coilR = c.params?.coilOhms ?? 180;
      currentA = vDrop / coilR;
      powerW = vDrop * currentA;
      litIntensity = vDrop > 1.2 ? 1 : 0;
      if (litIntensity > 0.5) {
        const pianoNotes = [261.63, 329.63, 392.0, 523.25];
        buzzerActiveHz =
          env.activePianoKey !== null
            ? pianoNotes[env.activePianoKey] ?? 440
            : codeOverrides?.toneHzOverride ?? 880;
      }
      stateLabel =
        litIntensity > 0.5
          ? `${Math.round(buzzerActiveHz)} Hz ON`
          : "SILENT";
    } else if (
      c.kind === "oled" ||
      c.kind === "lcd_16x2" ||
      c.kind === "led_matrix" ||
      c.kind === "neopixel" ||
      c.kind === "seven_seg"
    ) {
      const vPwr = c.pins.includes("GND") ? Math.abs(v0 - getSolvedNetV(ds.find(pinKey(c.id, "GND")))) : vDrop;
      const loadR = c.kind === "neopixel" ? 95 : 165;
      currentA = vPwr > 2.0 ? vPwr / loadR : 0;
      powerW = vPwr * currentA;
      litIntensity = vPwr > 2.0 ? 1 : 0;
      stateLabel = litIntensity > 0 ? `${(currentA * 1000).toFixed(0)}mA ON` : "NO PWR";
    } else if (isBatteryOrSource(c.kind)) {
      const idx = vBranches.findIndex((vb) => vb.compId === c.id);
      currentA = idx >= 0 ? Math.abs(branchI[idx]) : 0;
      powerW = vDrop * currentA;
      totalCurrentA += currentA;
      totalPowerW += powerW;
      stateLabel =
        c.kind === "solar_panel"
          ? `${vDrop.toFixed(2)}V (${Math.round(env.lightLux)} lx)`
          : `${vDrop.toFixed(2)}V / ${(currentA * 1000).toFixed(0)}mA`;
    } else if (isMcuKind(c.kind)) {
      const idx = vBranches.findIndex(
        (vb) => vb.compId === `${c.id}_rail` || vb.compId === `${c.id}_rail5v`
      );
      const railI = idx >= 0 ? Math.abs(branchI[idx]) : 0.045;
      currentA = railI + 0.038;
      powerW = (c.value || 3.3) * currentA;
      totalCurrentA += currentA;
      totalPowerW += powerW;
      litIntensity = 1;
      stateLabel = hasTrafficPins ? `SIGNAL: ${env.trafficPhase}` : `PWM ${primaryPwmDuty}%`;
    } else if (c.kind === "ground") {
      stateLabel = "0.00 V REF";
    }

    const maxPowerW =
      c.params?.maxPowerW ?? (c.kind === "mosfet" ? 1.6 : c.kind === "resistor" ? 0.25 : 2.5);
    const rThetaJa =
      c.params?.rThetaJa ?? (c.kind === "mosfet" ? 34 : c.kind === "resistor" ? 95 : 22);
    const tempC = env.ambientTempC + powerW * rThetaJa;
    const thermalRatio = Math.min(1.5, Math.max(0, (tempC - env.ambientTempC) / 68));
    const soaWarning =
      tempC >= 75 ||
      (!isBatteryOrSource(c.kind) && c.kind !== "motor" && powerW > maxPowerW);
    const smoking = env.realisticFailures && (overcurrentSmoke || tempC >= 85);

    if (soaWarning) {
      drcIssues.push({
        id: `thermal-${c.id}`,
        severity: tempC >= 95 ? "error" : "warning",
        message: `${c.label} at ${tempC.toFixed(1)} °C (${powerW.toFixed(2)} W) — approaching thermal SOA limit.`,
        componentId: c.id,
      });
    }

    componentStats[c.id] = {
      voltageDrop: Number(vDrop.toFixed(3)),
      nodeVPos: Number(v0.toFixed(3)),
      nodeVNeg: Number(v1.toFixed(3)),
      currentA: Number(currentA.toFixed(4)),
      powerW: Number(powerW.toFixed(3)),
      tempC: Number(tempC.toFixed(1)),
      thermalRatio,
      soaWarning,
      smoking,
      fuseTripped,
      relayEnergized,
      timerRemainingSec,
      timerProgress,
      hornActive,
      litIntensity,
      stateLabel,
      servoAngleDeg,
    };
  }

  if (totalCurrentA === 0) {
    totalCurrentA = Object.values(componentStats).reduce((acc, s) => Math.max(acc, s.currentA), 0);
    totalPowerW = Object.values(componentStats).reduce((acc, s) => acc + s.powerW, 0);
  }

  const wireCurrents: Record<string, { currentA: number; direction: 1 | -1 }> = {};
  for (const w of wires) {
    const sFrom = componentStats[w.fromComp];
    const sTo = componentStats[w.toComp];
    const netFrom = ds.find(pinKey(w.fromComp, w.fromPin));
    const vNet = getSolvedNetV(netFrom);
    const touchesBb = w.fromComp === "__breadboard__" || w.toComp === "__breadboard__";
    const estI = Math.max(
      sFrom?.currentA ?? 0,
      sTo?.currentA ?? 0,
      touchesBb && totalCurrentA > 0.001 ? totalCurrentA : 0
    );
    wireCurrents[w.id] = {
      currentA: estI,
      direction: vNet >= 0.05 ? 1 : -1,
    };
  }

  // Expose pin voltages AND breadboard strip voltages + continuity net IDs for the Virtual Multimeter!
  const nodeVoltages: Record<string, number> = {};
  for (const c of activeComponents) {
    for (const p of c.pins) {
      nodeVoltages[pinKey(c.id, p)] = Number(getSolvedNetV(ds.find(pinKey(c.id, p))).toFixed(2));
    }
  }

  const stripVoltages: Record<string, number> = {};
  const stripNetIds: Record<string, string> = {};
  const allStripNames = ["RAIL_TOP_POS", "RAIL_TOP_NEG", "RAIL_BOT_POS", "RAIL_BOT_NEG"];
  for (let col = 0; col < breadboardCols; col++) {
    allStripNames.push(`COL_${col}_TOP`, `COL_${col}_BOT`);
  }
  for (const strip of allStripNames) {
    const key = pinKey("__breadboard__", strip);
    const root = ds.find(key);
    stripNetIds[strip] = root;
    stripVoltages[strip] = Number(getSolvedNetV(root).toFixed(2));
  }

  const fc = Math.max(120, Math.min(250_000, 1 / (2 * Math.PI * sampleR * sampleC)));
  const bodeData: BodePoint[] = [];
  const freqSteps = 32;
  for (let i = 0; i < freqSteps; i++) {
    const exp = 1 + (i / (freqSteps - 1)) * 5;
    const f = Math.pow(10, exp);
    const ratio = f / fc;
    const mag = 1 / Math.sqrt(1 + ratio * ratio);
    const gainDb = 20 * Math.log10(Math.max(1e-4, mag));
    const phaseDeg = -Math.atan(ratio) * (180 / Math.PI);
    bodeData.push({
      freqHz: f,
      gainDb: Number(gainDb.toFixed(2)),
      phaseDeg: Number(phaseDeg.toFixed(1)),
    });
  }

  const tolerances = [-0.18, -0.13, -0.09, -0.05, -0.02, 0.02, 0.06, 0.1, 0.14, 0.19];
  const monteCarloCurves = tolerances.map((delta, idx) => {
    const fcVar = fc * (1 + delta);
    const passbandOffset = (idx - 4.5) * 0.45;
    return bodeData.map((pt) => {
      const ratio = pt.freqHz / fcVar;
      const mag = 1 / Math.sqrt(1 + ratio * ratio);
      return Number((passbandOffset + 20 * Math.log10(Math.max(1e-4, mag))).toFixed(2));
    });
  });

  const samples = 120;
  const timeMs: number[] = [];
  const ch1Pwm: number[] = [];
  const ch2Analog: number[] = [];
  const ch3Current: number[] = [];
  const ch4Logic: number[] = [];

  const dutyFrac = primaryPwmDuty / 100;
  const periodMs = 1000 / Math.max(100, primaryPwmFreqHz);
  const phaseShift = (simTimeSec * 1.4) % periodMs;
  let rcState = primarySupplyV * dutyFrac;
  const alpha = Math.min(0.45, Math.max(0.06, 0.16 * (1000 / Math.max(200, sampleR))));

  for (let i = 0; i < samples; i++) {
    const tm = (i / (samples - 1)) * 4.0;
    timeMs.push(Number(tm.toFixed(3)));
    const cyc = ((tm + phaseShift) % periodMs) / periodMs;
    const pwmV = cyc < dutyFrac ? primarySupplyV : 0;
    rcState = rcState + alpha * (pwmV - rcState);
    const rippleI = totalCurrentA * (0.78 + 0.35 * (cyc < dutyFrac ? 1 : 0.2));
    const bit = ((Math.floor(i / 4) * 7 + 3) % 5) < 2 ? 1 : 0;

    ch1Pwm.push(Number(pwmV.toFixed(3)));
    ch2Analog.push(Number(rcState.toFixed(3)));
    ch3Current.push(Number(rippleI.toFixed(3)));
    ch4Logic.push(bit);
  }

  const usableMah = totalCapacityMah * (env.batteryPct / 100);
  const estBatteryHours = totalCurrentA > 0.002 ? usableMah / (totalCurrentA * 1000) : 99.9;

  return {
    nodeVoltages,
    stripVoltages,
    stripNetIds,
    componentStats,
    wireCurrents,
    totalCurrentA: Number(totalCurrentA.toFixed(3)),
    totalPowerW: Number(totalPowerW.toFixed(2)),
    supplyVoltageV: Number(primarySupplyV.toFixed(2)),
    estBatteryHours: Number(Math.min(999, estBatteryHours).toFixed(1)),
    cutoffFreqHz: Number(fc.toFixed(0)),
    drcIssues,
    bodeData,
    monteCarloCurves,
    waveforms: { timeMs, ch1Pwm, ch2Analog, ch3Current, ch4Logic },
    i2cDecoded: [
      { addr: "0x3C", reg: "OLED_FRAME", data: `V=${primarySupplyV.toFixed(2)}V` },
      { addr: "0x48", reg: "TEMP_REG", data: `${env.ambientTempC.toFixed(1)}°C` },
      { addr: "0x23", reg: "LUX_DATA", data: `${Math.round(isBeamBroken ? 12 : env.lightLux)} lx` },
    ],
    mcuPins: [
      { pin: "GPIO4", mode: "PWM", value: `${primaryPwmDuty}%`, level: primaryPwmDuty / 100 },
      {
        pin: "GPIO12",
        mode: "OUT",
        value: isBeamBroken || env.soilMoisturePct < 35 ? "HIGH 3.3V" : "LOW 0.0V",
        level: isBeamBroken || env.soilMoisturePct < 35 ? 1 : 0,
      },
      {
        pin: "ADC0",
        mode: "ANALOG",
        value: `${(primarySupplyV * (isBeamBroken ? 0.18 : 0.76)).toFixed(2)} V`,
        level: isBeamBroken ? 0.18 : 0.76,
      },
      { pin: "I2C_SDA", mode: "BUS", value: "0x3C ACK", level: 0.85 },
    ],
    buzzerActiveHz,
  };
}
