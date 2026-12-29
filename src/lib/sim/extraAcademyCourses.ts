import { canAutoPlugIntoBreadboard, findPluggedBreadboardHole, getPinOffset } from "./breadboard";
import { isBatteryOrSource } from "./solver";
import type { AcademyBuildStep, AcademyCheckContext } from "./academyCurriculum";
import type { CircuitComponent, CircuitProject, CircuitWire, ComponentKind } from "./types";

function getConnCount(comp: CircuitComponent, wires: CircuitWire[]): number {
  let count = 0;
  for (const w of wires) {
    if (w.fromComp === comp.id || w.toComp === comp.id) count++;
  }
  if (canAutoPlugIntoBreadboard(comp.kind)) {
    for (const p of comp.pins) {
      const off = getPinOffset(comp, p);
      if (findPluggedBreadboardHole(comp.x + off.dx, comp.y + off.dy)) {
        count++;
      }
    }
  }
  return count;
}

function hasSourceWired(ctx: AcademyCheckContext, specificKind?: ComponentKind): boolean {
  return ctx.components.some((c) => {
    if (c.placed === false) return false;
    const match = specificKind ? c.kind === specificKind : isBatteryOrSource(c.kind);
    if (!match) return false;
    return ctx.wires.filter((w) => w.fromComp === c.id || w.toComp === c.id).length >= 2;
  });
}

function hasKindWired(ctx: AcademyCheckContext, kind: ComponentKind, minConn = 2): boolean {
  return ctx.components.some(
    (c) => c.placed !== false && c.kind === kind && getConnCount(c, ctx.wires) >= minConn
  );
}

function countKind(ctx: AcademyCheckContext, kind: ComponentKind): number {
  return ctx.components.filter((c) => c.placed !== false && c.kind === kind).length;
}

function hasLitKind(ctx: AcademyCheckContext, kind: ComponentKind, minLit = 0.15): boolean {
  return ctx.components.some(
    (c) =>
      c.placed !== false &&
      c.kind === kind &&
      (ctx.telemetry.componentStats[c.id]?.litIntensity ?? 0) >= minLit
  );
}

export const EXTRA_ACADEMY_PRESETS: CircuitProject[] = [
  // Arduino Coding #1: Blink Your First LED ("Hello World")
  {
    id: "arduino-blink-led",
    name: "Arduino Coding #1: Blink an LED",
    subtitle: "Write and understand your very first Arduino program! Make an LED blink like a lighthouse using setup(), loop(), and delay().",
    category: "kids",
    difficulty: "Starter",
    durationMin: 10,
    tags: ["Arduino C++", "Coding", "LED", "Starter"],
    components: [
      { id: "uno1", kind: "arduino_uno", label: "Arduino Uno", x: 105, y: 195, schX: 110, schY: 185, value: 5.0, unit: "V", pins: ["5V", "3V3", "A0", "GND", "PWM", "D8", "SDA", "SCL"], params: { pwmDuty: 50, pwmFreqHz: 980 } },
      { id: "r1", kind: "resistor", label: "R1 (220Ω)", x: 319, y: 148, schX: 300, schY: 160, value: 220, unit: "Ω", pins: ["A", "B"] },
      { id: "led1", kind: "led", label: "Blink LED", x: 439, y: 148, schX: 430, schY: 160, value: 2.0, unit: "V", pins: ["+", "-"], params: { ledColor: "emerald", forwardV: 2.0 } },
    ],
    wires: [
      { id: "ab_1", fromComp: "uno1", fromPin: "D8", toComp: "r1", toPin: "A", color: "#f59e0b" },
      { id: "ab_2", fromComp: "r1", fromPin: "B", toComp: "led1", toPin: "+", color: "#22d3ee" },
      { id: "ab_3", fromComp: "led1", fromPin: "-", toComp: "uno1", toPin: "GND", color: "#3b82f6" },
    ],
    firmwareCpp: `// Arduino Coding #1: Blink Your First LED!\n// pinMode() tells Arduino pin D8 to send electricity OUT.\nvoid setup() {\n  pinMode(8, OUTPUT);\n}\n\n// loop() repeats forever: ON -> wait -> OFF -> wait!\nvoid loop() {\n  digitalWrite(8, HIGH); // Turn LED ON!\n  delay(500);            // Wait half a second\n  digitalWrite(8, LOW);  // Turn LED OFF!\n  delay(500);            // Wait half a second\n}`,
    firmwarePython: `# MicroPython Blink (same idea as Arduino!)\nimport time\nfrom machine import Pin\n\nled = Pin(8, Pin.OUT)\nwhile True:\n    led.value(1)     # Turn LED ON\n    time.sleep(0.5)  # Wait 0.5 seconds\n    led.value(0)     # Turn LED OFF\n    time.sleep(0.5)`,
    blocks: {
      trigger: "forever (inside Arduino loop)",
      condition: "send HIGH / LOW to pin D8",
      actions: [
        { color: "bg-emerald-500", icon: "💡", text: "turn LED ON for 0.5s" },
        { color: "bg-slate-600", icon: "🌑", text: "turn LED OFF for 0.5s" },
      ],
    },
    kidExplainer: "Blinking an LED is the very first program every robot engineer writes! Think of Arduino like a tiny chef reading a recipe: setup() gets the kitchen ready ONCE, and loop() repeats the recipe FOREVER—turn pin D8 ON, wait half a second, turn it OFF, wait, repeat!",
  },

  // Arduino Coding #2: Button-Controlled LED (If / Else Logic)
  {
    id: "arduino-button-lamp",
    name: "Arduino Coding #2: Button If/Else",
    subtitle: "Teach your Arduino to make decisions! Press a button and watch if/else code turn your LED ON instantly.",
    category: "kids",
    difficulty: "Beginner",
    durationMin: 12,
    tags: ["Arduino C++", "If/Else", "Button"],
    components: [
      { id: "uno1", kind: "arduino_uno", label: "Arduino Uno", x: 105, y: 195, schX: 110, schY: 185, value: 5.0, unit: "V", pins: ["5V", "3V3", "A0", "GND", "PWM", "D8", "SDA", "SCL"], params: { pwmDuty: 50, pwmFreqHz: 980 } },
      { id: "btn1", kind: "button", label: "Magic Button", x: 279, y: 115, schX: 280, schY: 100, value: 0, unit: "Ω", pins: ["A", "B"], params: { pressed: false } },
      { id: "r1", kind: "resistor", label: "R1 (220Ω)", x: 319, y: 205, schX: 300, schY: 210, value: 220, unit: "Ω", pins: ["A", "B"] },
      { id: "led1", kind: "led", label: "Lamp LED", x: 439, y: 205, schX: 430, schY: 210, value: 2.0, unit: "V", pins: ["+", "-"], params: { ledColor: "amber", forwardV: 2.0 } },
    ],
    wires: [
      { id: "bl_1", fromComp: "uno1", fromPin: "5V", toComp: "btn1", toPin: "A", color: "#ef4444" },
      { id: "bl_2", fromComp: "btn1", fromPin: "B", toComp: "uno1", toPin: "A0", color: "#a855f7" },
      { id: "bl_3", fromComp: "uno1", fromPin: "D8", toComp: "r1", toPin: "A", color: "#f59e0b" },
      { id: "bl_4", fromComp: "r1", fromPin: "B", toComp: "led1", toPin: "+", color: "#22d3ee" },
      { id: "bl_5", fromComp: "led1", fromPin: "-", toComp: "uno1", toPin: "GND", color: "#3b82f6" },
    ],
    firmwareCpp: `// Arduino Coding #2: Making Decisions with if / else!\nvoid setup() {\n  pinMode(A0, INPUT);   // Listen to the button\n  pinMode(8, OUTPUT);   // Control the LED\n}\n\nvoid loop() {\n  if (digitalRead(A0) == HIGH) {\n    digitalWrite(8, HIGH); // Button pressed -> LED ON!\n  } else {\n    digitalWrite(8, LOW);  // Released -> LED OFF!\n  }\n}`,
    firmwarePython: `# MicroPython if / else decision\nfrom machine import Pin\nbutton = Pin(0, Pin.IN)\nled = Pin(8, Pin.OUT)\n\nwhile True:\n    if button.value() == 1:\n        led.value(1)  # ON!\n    else:\n        led.value(0)  # OFF!`,
    blocks: {
      trigger: "forever (inside Arduino loop)",
      condition: "if [Magic Button] is pressed",
      actions: [
        { color: "bg-amber-500", icon: "✨", text: "turn Lamp LED ON!" },
        { color: "bg-slate-600", icon: "🛑", text: "else keep LED OFF" },
      ],
    },
    kidExplainer: "How do smart gadgets know when you press a button? They ask a question called an IF statement! 'IF the button is pressed, turn the light ON. ELSE, keep it OFF!' Every video game, elevator, and robot uses if/else decisions just like this!",
  },

  // Arduino Coding #3: Breathing LED with PWM (analogWrite)
  {
    id: "arduino-pwm-dimmer",
    name: "Arduino Coding #3: Breathing LED (PWM)",
    subtitle: "Use a for-loop and analogWrite() to fade an LED smoothly bright and dim like a sleeping robot!",
    category: "kids",
    difficulty: "Beginner",
    durationMin: 15,
    tags: ["Arduino C++", "PWM", "For Loop"],
    components: [
      { id: "uno1", kind: "arduino_uno", label: "Arduino Uno", x: 105, y: 195, schX: 110, schY: 185, value: 5.0, unit: "V", pins: ["5V", "3V3", "A0", "GND", "PWM", "D8", "SDA", "SCL"], params: { pwmDuty: 60, pwmFreqHz: 980 } },
      { id: "r1", kind: "resistor", label: "R1 (220Ω)", x: 319, y: 148, schX: 300, schY: 160, value: 220, unit: "Ω", pins: ["A", "B"] },
      { id: "led1", kind: "led", label: "Fade LED", x: 439, y: 148, schX: 430, schY: 160, value: 2.0, unit: "V", pins: ["+", "-"], params: { ledColor: "cyan", forwardV: 2.0 } },
    ],
    wires: [
      { id: "pw_1", fromComp: "uno1", fromPin: "PWM", toComp: "r1", toPin: "A", color: "#22d3ee" },
      { id: "pw_2", fromComp: "r1", fromPin: "B", toComp: "led1", toPin: "+", color: "#10b981" },
      { id: "pw_3", fromComp: "led1", fromPin: "-", toComp: "uno1", toPin: "GND", color: "#3b82f6" },
    ],
    firmwareCpp: `// Arduino Coding #3: Smooth Breathing LED with PWM!\n// analogWrite(pin, 0..255) blinks super fast to dim the LED.\nvoid setup() {\n  pinMode(9, OUTPUT); // PWM pin!\n}\n\nvoid loop() {\n  // Fade UP (0 = dark, 255 = full bright)\n  for (int b = 0; b <= 255; b += 5) {\n    analogWrite(9, b);\n    delay(20);\n  }\n  // Fade DOWN\n  for (int b = 255; b >= 0; b -= 5) {\n    analogWrite(9, b);\n    delay(20);\n  }\n}`,
    firmwarePython: `# MicroPython PWM Breathing LED\nimport time\nfrom machine import Pin, PWM\n\nled = PWM(Pin(9), freq=1000)\nwhile True:\n    for duty in range(0, 65535, 1024):\n        led.duty_u16(duty)\n        time.sleep(0.02)`,
    blocks: {
      trigger: "forever (inside Arduino loop)",
      condition: "count brightness from 0 → 255 → 0",
      actions: [
        { color: "bg-cyan-500", icon: "🌬️", text: "analogWrite(PWM) fades LED smoothly!" },
      ],
    },
    kidExplainer: "Arduino pins can only be ON (5V) or OFF (0V)—so how do they dim an LED? With a magic trick called PWM! They flicker the LED ON and OFF hundreds of times per second so fast your eyes blend it into a smooth glow. Try moving the PWM slider on the Arduino!",
  },

  // 0. Optional Dedicated Lesson: How to Use a Breadboard
  {
    id: "breadboard-basics-quest",
    name: "How to Use a Breadboard",
    subtitle: "Learn power rails (+ / −), 5-hole vertical strips (a–e / f–j), and the center trench hands-on!",
    category: "kids",
    difficulty: "Starter",
    durationMin: 8,
    tags: ["Breadboard", "Power Rails", "Starter"],
    components: [
      { id: "bat1", kind: "battery_9v", label: "9V Battery", x: 68, y: 210, schX: 75, schY: 185, value: 9.0, unit: "V", pins: ["+", "-"], params: { capacityMah: 550, internalEsr: 1.5 } },
      { id: "r1", kind: "resistor", label: "R1 (330Ω)", x: 259, y: 148, schX: 240, schY: 160, value: 330, unit: "Ω", pins: ["A", "B"] },
      { id: "led1", kind: "led", label: "Green LED", x: 379, y: 148, schX: 390, schY: 160, value: 2.0, unit: "V", pins: ["+", "-"], params: { ledColor: "emerald", forwardV: 2.0 } },
    ],
    wires: [
      { id: "bb_p", fromComp: "bat1", fromPin: "+", toComp: "__breadboard__", toPin: "RAIL_TOP_POS@0", color: "#ef4444" },
      { id: "bb_n", fromComp: "bat1", fromPin: "-", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@0", color: "#3b82f6" },
      { id: "bb_1", fromComp: "__breadboard__", fromPin: "RAIL_TOP_POS@4", toComp: "r1", toPin: "A", color: "#ef4444" },
      { id: "bb_2", fromComp: "r1", fromPin: "B", toComp: "led1", toPin: "+", color: "#f59e0b" },
      { id: "bb_3", fromComp: "led1", fromPin: "-", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@13", color: "#3b82f6" },
    ],
    firmwareCpp: `// Breadboard Basics (No Code Needed!)\n// Red (+) & Blue (-) rails run SIDEWAYS.\n// Lettered columns (a-e, f-j) connect UP & DOWN in groups of 5.`,
    firmwarePython: `# Breadboard Basics\n# Remember: you can toggle the Breadboard ON/OFF in any lab!`,
    blocks: {
      trigger: "when 9V powers the sideways rails",
      condition: "R1 & LED bridge from (+) to (−)",
      actions: [
        { color: "bg-red-500", icon: "↔️", text: "share (+) and (−) along the rails" },
        { color: "bg-emerald-500", icon: "💡", text: "light the Green LED safely (~20 mA)" },
      ],
    },
    kidExplainer: "A breadboard is just hidden metal clips inside plastic! Long red (+) and blue (−) rails run sideways, while the middle holes connect up-and-down in groups of 5 separated by the center trench.",
  },

  // 16. Advanced Real-World Build: Rear Cargo Door Warning + Alarm (GMC Cube Van 12V)
  {
    id: "van-cargo-door-alarm",
    name: "Van Cargo Door Warning + Alarm",
    subtitle: "Protect the tools inside a delivery van! Blast a 60-second siren if someone opens the back door when parked, or light a gentle dash warning when driving.",
    category: "kids",
    difficulty: "Pro",
    durationMin: 30,
    tags: ["12V Automotive", "Fuse Box", "Relay 30/87a", "One-Shot Timer"],
    components: [
      { id: "bat_van", kind: "battery_car", label: "BATT 12.6V (75Ah)", x: 68, y: 200, schX: 60, schY: 185, value: 12.6, unit: "V", pins: ["+", "-"], params: { capacityMah: 75000, internalEsr: 0.015 } },
      { id: "ign_sw", kind: "ignition_switch", label: "IGN RUN/START", x: 165, y: 105, schX: 160, schY: 85, value: 12, unit: "V", pins: ["BAT", "ACC", "RUN", "START"], params: { ignitionPos: "OFF" } },
      { id: "l1", kind: "led_12v", label: "L1 Red 12V LED", x: 165, y: 190, schX: 400, schY: 140, value: 12, unit: "V", pins: ["+", "-"], params: { ledColor: "rose" } },
      { id: "s1", kind: "switch", label: "S1 ARM (Hidden)", x: 165, y: 265, schX: 310, schY: 185, value: 0, unit: "Ω", pins: ["A", "B"], params: { closed: true } },
      { id: "fbox", kind: "fuse_box", label: "Fuse Box (F1–F3)", x: 305, y: 175, schX: 250, schY: 160, value: 12, unit: "V", pins: ["BATT+", "IGN+", "F1", "F2", "F3", "GND"], params: { fuseBlown: false } },
      { id: "k1", kind: "relay_12v_spdt", label: "K1 SPDT", x: 465, y: 165, schX: 450, schY: 185, value: 12, unit: "V", pins: ["86", "85", "30", "87a", "87"], params: { weldedContact: false, coilSuppressed: true } },
      { id: "t1", kind: "oneshot_timer", label: "T1 60s One-Shot", x: 495, y: 265, schX: 590, schY: 220, value: 60, unit: "s", pins: ["V+", "GND", "TRIG", "COM", "NO"], params: { standbyMa: 5, delaySec: 60, pulseActive: false, heldLockout: false, manualTrigger: true } },
      { id: "siren1", kind: "car_horn", label: "12V Siren (≤2A)", x: 635, y: 255, schX: 720, schY: 220, value: 12, unit: "V", pins: ["+", "-"] },
      { id: "door1", kind: "dual_door_sensor", label: "Door Reed A+B", x: 705, y: 175, schX: 310, schY: 285, value: 0, unit: "Ω", pins: ["A1", "A2", "B1", "B2"], params: { doorOpen: false } },
    ],
    wires: [
      // Battery feeds Fuse Box BATT+ & GND Bus, plus Ignition BAT
      { id: "vc_g0", fromComp: "bat_van", fromPin: "-", toComp: "fbox", toPin: "GND", color: "#3b82f6" },
      { id: "vc_b1", fromComp: "bat_van", fromPin: "+", toComp: "fbox", toPin: "BATT+", color: "#ef4444" },
      { id: "vc_i1", fromComp: "bat_van", fromPin: "+", toComp: "ign_sw", toPin: "BAT", color: "#ef4444" },
      // Ignition RUN/START -> Fuse Box IGN+ -> F1 (1A) -> L1+ & K1-86
      { id: "vc_i2", fromComp: "ign_sw", fromPin: "RUN", toComp: "fbox", toPin: "IGN+", color: "#f59e0b" },
      { id: "vc_i3", fromComp: "fbox", fromPin: "F1", toComp: "l1", toPin: "+", color: "#f59e0b" },
      { id: "vc_i4", fromComp: "fbox", fromPin: "F1", toComp: "k1", toPin: "86", color: "#f59e0b" },
      // L1- -> Contact A (door1) -> Fuse Box GND Bus
      { id: "vc_la", fromComp: "l1", fromPin: "-", toComp: "door1", toPin: "A1", color: "#38bdf8" },
      { id: "vc_ga", fromComp: "door1", fromPin: "A2", toComp: "fbox", toPin: "GND", color: "#3b82f6" },
      // K1-85 -> Fuse Box GND Bus
      { id: "vc_k85", fromComp: "k1", fromPin: "85", toComp: "fbox", toPin: "GND", color: "#3b82f6" },
      // Constant +12V Armed Branch: Fuse Box F2 (3A) -> S1 -> K1-30
      { id: "vc_a2", fromComp: "fbox", fromPin: "F2", toComp: "s1", toPin: "A", color: "#ef4444" },
      { id: "vc_a3", fromComp: "s1", fromPin: "B", toComp: "k1", toPin: "30", color: "#ef4444" },
      // K1-87a (NC) -> T1 V+ & T1 COM (87 unused!)
      { id: "vc_t1", fromComp: "k1", fromPin: "87a", toComp: "t1", toPin: "V+", color: "#22d3ee" },
      { id: "vc_t2", fromComp: "k1", fromPin: "87a", toComp: "t1", toPin: "COM", color: "#22d3ee" },
      { id: "vc_tg", fromComp: "t1", fromPin: "GND", toComp: "fbox", toPin: "GND", color: "#3b82f6" },
      // T1 TRIG -> Contact B (isolated!) -> Fuse Box GND Bus
      { id: "vc_tb", fromComp: "t1", fromPin: "TRIG", toComp: "door1", toPin: "B1", color: "#a855f7" },
      { id: "vc_gb", fromComp: "door1", fromPin: "B2", toComp: "fbox", toPin: "GND", color: "#3b82f6" },
      // T1 NO -> Siren+ -> Fuse Box GND Bus
      { id: "vc_s1", fromComp: "t1", fromPin: "NO", toComp: "siren1", toPin: "+", color: "#10b981" },
      { id: "vc_s2", fromComp: "siren1", fromPin: "-", toComp: "fbox", toPin: "GND", color: "#3b82f6" },
    ],
    // Top-view GMC Cube Van outline (hood, cab, cargo box, side mirrors & rear roll-up door)
    drawings: [
      // Hood & Cab body
      {
        id: "van_cab",
        closed: true,
        color: "#38bdf8",
        width: 2.5,
        fill: "#0ea5e9",
        fillOpacity: 0.06,
        points: [
          { x: 20, y: 120 },
          { x: 40, y: 80 },
          { x: 220, y: 60 },
          { x: 220, y: 320 },
          { x: 40, y: 300 },
          { x: 20, y: 260 },
        ],
      },
      // Windshield line
      {
        id: "van_windshield",
        color: "#7dd3fc",
        width: 2,
        dashed: true,
        points: [
          { x: 110, y: 74 },
          { x: 110, y: 306 },
        ],
      },
      // Driver & passenger side mirrors
      {
        id: "van_mirror_l",
        closed: true,
        color: "#64748b",
        width: 2,
        fill: "#334155",
        fillOpacity: 0.35,
        points: [{ x: 135, y: 50 }, { x: 165, y: 50 }, { x: 165, y: 66 }, { x: 135, y: 66 }],
      },
      {
        id: "van_mirror_r",
        closed: true,
        color: "#64748b",
        width: 2,
        fill: "#334155",
        fillOpacity: 0.35,
        points: [{ x: 135, y: 314 }, { x: 165, y: 314 }, { x: 165, y: 330 }, { x: 135, y: 330 }],
      },
      // Main Cube Van Cargo Box
      {
        id: "van_box",
        closed: true,
        color: "#94a3b8",
        width: 3,
        fill: "#64748b",
        fillOpacity: 0.08,
        points: [
          { x: 225, y: 40 },
          { x: 760, y: 40 },
          { x: 760, y: 340 },
          { x: 225, y: 340 },
        ],
      },
      // Rear Roll-Up Door indicator
      {
        id: "van_rear_door",
        color: "#f43f5e",
        width: 4,
        dashed: true,
        points: [
          { x: 760, y: 75 },
          { x: 760, y: 305 },
        ],
      },
      // Front headlights accent
      {
        id: "van_hl_l",
        color: "#fde047",
        width: 4,
        points: [{ x: 28, y: 125 }, { x: 28, y: 145 }],
      },
      {
        id: "van_hl_r",
        color: "#fde047",
        width: 4,
        points: [{ x: 28, y: 235 }, { x: 28, y: 255 }],
      },
    ],
    labels: [
      { id: "lbl_hood", x: 64, y: 56, text: "HOOD / ENGINE", color: "#0284c7", size: 10, bold: true },
      { id: "lbl_cab", x: 168, y: 36, text: "CABIN (DASH)", color: "#0369a1", size: 10.5, bold: true },
      { id: "lbl_fbox", x: 305, y: 358, text: "FUSE PANEL & GND BUS", color: "#6d28d9", size: 9.5, bold: true },
      { id: "lbl_box", x: 430, y: 28, text: "CUBE VAN CARGO BOX (TOP VIEW)", color: "#334155", size: 11.5, bold: true },
      { id: "lbl_door", x: 716, y: 358, text: "REAR ROLL-UP DOOR", color: "#e11d48", size: 10, bold: true },
    ],
    firmwareCpp: `// Pure Hardwired 12V Automotive Safety Logic (No MCU Needed!)\n// Ignition OFF + S1 ON + Door Open -> T1 fires one 60s siren pulse.\n// Ignition RUN or START -> K1 energizes, opening 30-87a (kills T1 & siren) and lighting L1 if door open!`,
    firmwarePython: `# Bench Qualification Truth Table:\n# RUN/START + Door Open -> L1 ON, Siren OFF (T1 unpowered)\n# OFF + S1 ON + Door Open -> One 60s siren pulse, then lockout if held >90s`,
    blocks: {
      trigger: "when someone opens the back cargo door",
      condition: "key is OFF & secret switch S1 is ON",
      actions: [
        { color: "bg-rose-500", icon: "🚨", text: "sound the siren for 60 seconds (then rest so the battery lives!)" },
        { color: "bg-amber-500", icon: "🔑", text: "if the key is ON (driving), keep the siren quiet & light the red dash LED" },
      ],
    },
    kidExplainer: "Imagine you own a work van full of expensive tools! You want TWO smart jobs from one back-door magnet: (1) While driving, a red light on the dash warns you if you forgot to close the back door. (2) While parked with the key OFF and your hidden ARM switch (S1) flipped ON, opening the back door blasts a loud siren for 60 seconds so thieves run away without draining your battery! A central Fuse Box acts like your home's breaker box, and the Relay acts like a smart referee that silences the siren whenever the key is turned ON.",
  },

  // 1. Solar Sunbeam Garden Light
  {
    id: "solar-sunbeam-lamp",
    name: "Solar Sunbeam Garden Light",
    subtitle: "Harvest real sunlight with a 5V Solar Panel to power a safe, glowing garden LED!",
    category: "kids",
    difficulty: "Starter",
    durationMin: 10,
    tags: ["Solar Panel", "Clean Energy", "LED"],
    components: [
      { id: "sol1", kind: "solar_panel", label: "Solar Panel 5V", x: 68, y: 195, schX: 75, schY: 185, value: 5.5, unit: "V", pins: ["+", "-"], params: { internalEsr: 6 } },
      { id: "r1", kind: "resistor", label: "R1 (220Ω)", x: 259, y: 148, schX: 240, schY: 160, value: 220, unit: "Ω", pins: ["A", "B"] },
      { id: "led1", kind: "led", label: "Garden LED", x: 379, y: 148, schX: 390, schY: 160, value: 2.0, unit: "V", pins: ["+", "-"], params: { ledColor: "emerald", forwardV: 2.0 } },
    ],
    wires: [
      { id: "ss_p", fromComp: "sol1", fromPin: "+", toComp: "__breadboard__", toPin: "RAIL_TOP_POS@0", color: "#ef4444" },
      { id: "ss_n", fromComp: "sol1", fromPin: "-", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@0", color: "#3b82f6" },
      { id: "ss_1", fromComp: "__breadboard__", fromPin: "RAIL_TOP_POS@4", toComp: "r1", toPin: "A", color: "#ef4444" },
      { id: "ss_2", fromComp: "r1", fromPin: "B", toComp: "led1", toPin: "+", color: "#f59e0b" },
      { id: "ss_3", fromComp: "led1", fromPin: "-", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@13", color: "#3b82f6" },
    ],
    firmwareCpp: `// Pure Solar Hardware Circuit (No Code Needed!)\n// Solar Panel voltage scales directly with Sunlight (Lux).`,
    firmwarePython: `# Pure Solar Hardware Circuit\n# Sunlight (Lux) -> Solar Panel Voltage -> Resistor -> LED`,
    blocks: {
      trigger: "when Sunlight hits Solar Panel",
      condition: "if Sunlight > 300 Lux",
      actions: [
        { color: "bg-amber-500", icon: "☀️", text: "generate up to 5.5V clean DC power" },
        { color: "bg-emerald-500", icon: "💡", text: "glow Garden LED safely via 220Ω" },
      ],
    },
    kidExplainer: "Photons of sunlight knock electrons loose inside silicon solar cells! Slide the Sunlight slider up and down to see the LED brighten and dim live.",
  },

  // 2. Solar Supercapacitor Power Bank
  {
    id: "solar-supercap-bank",
    name: "Solar Supercapacitor Bank",
    subtitle: "Catch sunlight with a solar panel and save that energy inside a super-fast mini battery to glow a night LED!",
    category: "kids",
    difficulty: "Beginner",
    durationMin: 15,
    tags: ["Solar Panel", "Supercapacitor", "Diode"],
    components: [
      { id: "sol1", kind: "solar_panel", label: "Solar Panel 5V", x: 68, y: 195, schX: 70, schY: 185, value: 5.5, unit: "V", pins: ["+", "-"], params: { internalEsr: 6 } },
      { id: "d1", kind: "diode", label: "Blocking Diode", x: 219, y: 132, schX: 190, schY: 140, value: 0.7, unit: "V", pins: ["A", "K"] },
      { id: "sc1", kind: "supercapacitor", label: "1F Supercap", x: 339, y: 164, schX: 310, schY: 185, value: 5.0, unit: "V", pins: ["+", "-"], params: { chargePct: 0 } },
      { id: "r1", kind: "resistor", label: "R1 (330Ω)", x: 439, y: 148, schX: 430, schY: 140, value: 330, unit: "Ω", pins: ["A", "B"] },
      { id: "led1", kind: "led", label: "Night LED", x: 539, y: 148, schX: 540, schY: 140, value: 2.2, unit: "V", pins: ["+", "-"], params: { ledColor: "cyan", forwardV: 2.2 } },
    ],
    wires: [
      { id: "sc_p", fromComp: "sol1", fromPin: "+", toComp: "__breadboard__", toPin: "RAIL_TOP_POS@0", color: "#ef4444" },
      { id: "sc_n", fromComp: "sol1", fromPin: "-", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@0", color: "#3b82f6" },
      { id: "sc_1", fromComp: "__breadboard__", fromPin: "RAIL_TOP_POS@2", toComp: "d1", toPin: "A", color: "#ef4444" },
      { id: "sc_2", fromComp: "d1", fromPin: "K", toComp: "sc1", toPin: "+", color: "#f59e0b" },
      { id: "sc_3", fromComp: "sc1", fromPin: "-", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@11", color: "#3b82f6" },
      { id: "sc_4", fromComp: "sc1", fromPin: "+", toComp: "r1", toPin: "A", color: "#22d3ee" },
      { id: "sc_5", fromComp: "r1", fromPin: "B", toComp: "led1", toPin: "+", color: "#10b981" },
      { id: "sc_6", fromComp: "led1", fromPin: "-", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@20", color: "#3b82f6" },
    ],
    firmwareCpp: `// Solar Energy Storage Circuit\n// Diode prevents the Supercapacitor from draining back into the Solar Panel at night!`,
    firmwarePython: `# Solar Panel -> Diode (one-way valve) -> 1F Supercapacitor -> Night LED`,
    blocks: {
      trigger: "in bright sunlight",
      condition: "Diode allows one-way charging",
      actions: [
        { color: "bg-emerald-500", icon: "🔋", text: "fill 1F Supercapacitor energy bank" },
        { color: "bg-cyan-500", icon: "✨", text: "power Cyan Night LED smoothly" },
      ],
    },
    kidExplainer: "The Diode works like a one-way check valve so stored electricity in your 1F Supercapacitor can't leak backward into the Solar Panel in the dark!",
  },

  // 3. Pocket Coin-Cell Flashlight
  {
    id: "coin-flashlight-quest",
    name: "Pocket Coin-Cell Flashlight",
    subtitle: "Build your very first breadboard flashlight using a 3V CR2032 coin battery and slide switch!",
    category: "kids",
    difficulty: "Starter",
    durationMin: 8,
    tags: ["CR2032 3V", "Switch", "Starter"],
    components: [
      { id: "coin1", kind: "battery_coin", label: "CR2032 3V", x: 189, y: 148, schX: 85, schY: 185, value: 3.0, unit: "V", pins: ["+", "-"], params: { capacityMah: 225, internalEsr: 12 } },
      { id: "sw1", kind: "switch", label: "Power Switch", x: 319, y: 148, schX: 230, schY: 160, value: 0, unit: "Ω", pins: ["A", "B"], params: { closed: true } },
      { id: "r1", kind: "resistor", label: "R1 (100Ω)", x: 419, y: 148, schX: 370, schY: 160, value: 100, unit: "Ω", pins: ["A", "B"] },
      { id: "led1", kind: "led", label: "Flashlight LED", x: 519, y: 148, schX: 500, schY: 160, value: 2.0, unit: "V", pins: ["+", "-"], params: { ledColor: "amber", forwardV: 2.0 } },
    ],
    wires: [
      { id: "cf_1", fromComp: "coin1", fromPin: "+", toComp: "sw1", toPin: "A", color: "#ef4444" },
      { id: "cf_2", fromComp: "sw1", fromPin: "B", toComp: "r1", toPin: "A", color: "#f59e0b" },
      { id: "cf_3", fromComp: "r1", fromPin: "B", toComp: "led1", toPin: "+", color: "#22d3ee" },
      { id: "cf_4", fromComp: "led1", fromPin: "-", toComp: "coin1", toPin: "-", color: "#3b82f6" },
    ],
    firmwareCpp: `// Classic Series Flashlight Loop:\n// CR2032 (+) -> Switch -> 100Ω Resistor -> Amber LED -> CR2032 (−)`,
    firmwarePython: `# Flip the Slide Switch ON/OFF to open and break the electrical loop!`,
    blocks: {
      trigger: "when Slide Switch is ON",
      condition: "complete closed loop from 3V (+) to (−)",
      actions: [
        { color: "bg-amber-500", icon: "🔦", text: "shine Warm Amber Flashlight LED" },
      ],
    },
    kidExplainer: "Electricity only flows in a complete circle! Flipping the switch breaks the bridge so electrons stop right away.",
  },

  // 4. Car Dome Light & Headlight Timed Delay
  {
    id: "car-headlight-delay",
    name: "Car Headlight Timed Delay",
    subtitle: "Build a smart car headlight that waits 2 seconds before turning on—just like real cars!",
    category: "kids",
    difficulty: "Beginner",
    durationMin: 15,
    tags: ["12V Car Battery", "Timed Delay", "Headlight"],
    components: [
      { id: "car1", kind: "battery_car", label: "12V Car Battery", x: 68, y: 205, schX: 70, schY: 190, value: 12.6, unit: "V", pins: ["+", "-"], params: { capacityMah: 60000, internalEsr: 0.015 } },
      { id: "dly1", kind: "delay_timer", label: "Timed Delay (2s)", x: 279, y: 148, schX: 270, schY: 170, value: 2.0, unit: "s", pins: ["IN+", "GND", "COM", "NO"], params: { delaySec: 2.0, delayMode: "on_delay", triggerStartSec: null, manualTrigger: false } },
      { id: "bulb1", kind: "incandescent_lamp", label: "12V Headlight", x: 479, y: 148, schX: 480, schY: 170, value: 12.0, unit: "V", pins: ["A", "B"] },
    ],
    wires: [
      { id: "ch_p", fromComp: "car1", fromPin: "+", toComp: "__breadboard__", toPin: "RAIL_TOP_POS@0", color: "#ef4444" },
      { id: "ch_n", fromComp: "car1", fromPin: "-", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@0", color: "#3b82f6" },
      { id: "ch_1", fromComp: "__breadboard__", fromPin: "RAIL_TOP_POS@5", toComp: "dly1", toPin: "IN+", color: "#ef4444" },
      { id: "ch_2", fromComp: "dly1", fromPin: "GND", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@6", color: "#3b82f6" },
      { id: "ch_3", fromComp: "__breadboard__", fromPin: "RAIL_TOP_POS@7", toComp: "dly1", toPin: "COM", color: "#f59e0b" },
      { id: "ch_4", fromComp: "dly1", fromPin: "NO", toComp: "bulb1", toPin: "A", color: "#22d3ee" },
      { id: "ch_5", fromComp: "bulb1", fromPin: "B", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@18", color: "#3b82f6" },
    ],
    firmwareCpp: `// Automotive Delay Timer Module\n// Counts down 2.0s then snaps relay COM -> NO closed to light 12V Headlight!`,
    firmwarePython: `# Try switching the Delay Relay between Delay-ON, Delay-OFF, and Flasher modes!`,
    blocks: {
      trigger: "when 12V Ignition powers IN+",
      condition: "count down [2.0 seconds]",
      actions: [
        { color: "bg-amber-500", icon: "⏱️", text: "click Timed Delay Relay CLOSED" },
        { color: "bg-yellow-500", icon: "🚗", text: "illuminate 12V Tungsten Headlight!" },
      ],
    },
    kidExplainer: "Real cars use timed delay relays for dome lights, wiper intervals, and follow-me-home headlights! Watch the digital countdown hit 0.0s and click ON.",
  },

  // 5. 12V Race Car Horn & Safety Fuse
  {
    id: "car-horn-button-quest",
    name: "12V Race Car Horn & Fuse",
    subtitle: "Build a fused 12V steering-wheel horn circuit that blasts a real dual-tone honk!",
    category: "kids",
    difficulty: "Starter",
    durationMin: 10,
    tags: ["12V Car Battery", "Car Horn", "Fuse"],
    components: [
      { id: "car1", kind: "battery_car", label: "12V Car Battery", x: 68, y: 205, schX: 70, schY: 190, value: 12.6, unit: "V", pins: ["+", "-"], params: { capacityMah: 60000, internalEsr: 0.015 } },
      { id: "f1", kind: "fuse", label: "Safety Fuse 2A", x: 219, y: 132, schX: 200, schY: 150, value: 2.0, unit: "A", pins: ["A", "B"], params: { fuseBlown: false } },
      { id: "btn1", kind: "button", label: "Horn Button", x: 359, y: 132, schX: 340, schY: 150, value: 0, unit: "Ω", pins: ["A", "B"], params: { pressed: false } },
      { id: "horn1", kind: "car_horn", label: "12V Car Horn", x: 519, y: 148, schX: 500, schY: 160, value: 12, unit: "V", pins: ["+", "-"] },
    ],
    wires: [
      { id: "hr_p", fromComp: "car1", fromPin: "+", toComp: "__breadboard__", toPin: "RAIL_TOP_POS@0", color: "#ef4444" },
      { id: "hr_n", fromComp: "car1", fromPin: "-", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@0", color: "#3b82f6" },
      { id: "hr_1", fromComp: "__breadboard__", fromPin: "RAIL_TOP_POS@2", toComp: "f1", toPin: "A", color: "#ef4444" },
      { id: "hr_2", fromComp: "f1", fromPin: "B", toComp: "btn1", toPin: "A", color: "#f59e0b" },
      { id: "hr_3", fromComp: "btn1", fromPin: "B", toComp: "horn1", toPin: "+", color: "#22d3ee" },
      { id: "hr_4", fromComp: "horn1", fromPin: "-", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@19", color: "#3b82f6" },
    ],
    firmwareCpp: `// Automotive Horn Loop:\n// 12V Car Battery -> 2A Fuse -> Steering Wheel Button -> Dual-Tone Car Horn`,
    firmwarePython: `# Enable Sound in the top toolbar, then press the Horn Button to hear 400Hz + 500Hz!`,
    blocks: {
      trigger: "when Horn Button is pressed",
      condition: "if Safety Fuse is intact",
      actions: [
        { color: "bg-rose-500", icon: "📯", text: "blast Dual-Tone 400/500Hz Car Horn!" },
      ],
    },
    kidExplainer: "Car batteries pack huge energy, so every car circuit goes through a Safety Fuse first. Pressing the button sends 12V to vibrate the horn's twin metal diaphragms!",
  },

  // 6. 12V Car-to-5V USB Buck Charger
  {
    id: "car-usb-buck-charger",
    name: "12V Car-to-5V USB Charger",
    subtitle: "Safely turn a big 12V car battery into gentle 5V USB phone-charging power and show it on a screen!",
    category: "kids",
    difficulty: "Intermediate",
    durationMin: 18,
    tags: ["12V Car Battery", "Buck 12→5V", "16×2 LCD"],
    components: [
      { id: "car1", kind: "battery_car", label: "12V Car Battery", x: 68, y: 205, schX: 70, schY: 190, value: 12.6, unit: "V", pins: ["+", "-"], params: { capacityMah: 60000, internalEsr: 0.015 } },
      { id: "buck1", kind: "buck_converter", label: "Buck 12→5V", x: 249, y: 148, schX: 240, schY: 170, value: 5.0, unit: "V", pins: ["IN+", "GND", "OUT+"] },
      { id: "r1", kind: "resistor", label: "R1 (220Ω)", x: 379, y: 148, schX: 390, schY: 130, value: 220, unit: "Ω", pins: ["A", "B"] },
      { id: "led1", kind: "led", label: "5V Ready LED", x: 479, y: 148, schX: 500, schY: 130, value: 2.0, unit: "V", pins: ["+", "-"], params: { ledColor: "cyan", forwardV: 2.0 } },
      { id: "lcd1", kind: "lcd_16x2", label: "USB Meter LCD", x: 439, y: 248, schX: 460, schY: 250, value: 5.0, unit: "V", pins: ["VCC", "GND", "SDA"], params: { lcdText: "USB 5.0V READY" } },
    ],
    wires: [
      { id: "bk_p", fromComp: "car1", fromPin: "+", toComp: "__breadboard__", toPin: "RAIL_TOP_POS@0", color: "#ef4444" },
      { id: "bk_n", fromComp: "car1", fromPin: "-", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@0", color: "#3b82f6" },
      { id: "bk_1", fromComp: "__breadboard__", fromPin: "RAIL_TOP_POS@4", toComp: "buck1", toPin: "IN+", color: "#ef4444" },
      { id: "bk_2", fromComp: "buck1", fromPin: "GND", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@5", color: "#3b82f6" },
      { id: "bk_3", fromComp: "buck1", fromPin: "OUT+", toComp: "r1", toPin: "A", color: "#22d3ee" },
      { id: "bk_4", fromComp: "r1", fromPin: "B", toComp: "led1", toPin: "+", color: "#10b981" },
      { id: "bk_5", fromComp: "led1", fromPin: "-", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@18", color: "#3b82f6" },
      { id: "bk_6", fromComp: "buck1", fromPin: "OUT+", toComp: "lcd1", toPin: "VCC", color: "#22d3ee" },
      { id: "bk_7", fromComp: "lcd1", fromPin: "GND", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@15", color: "#3b82f6" },
    ],
    firmwareCpp: `// High-Efficiency 12V -> 5.0V USB Buck Converter\nlcd.print("USB 5.0V READY");`,
    firmwarePython: `# Plugging 5V USB electronics straight into 12V would fry them — Buck steps it down coolly!`,
    blocks: {
      trigger: "when 12V Car Battery feeds Buck IN+",
      condition: "regulate cleanly down to 5.0V",
      actions: [
        { color: "bg-cyan-500", icon: "⚡", text: "output steady 5.0V USB rail (92% eff)" },
        { color: "bg-emerald-500", icon: "📟", text: "display 'USB 5.0V READY' on LCD" },
      ],
    },
    kidExplainer: "Car cigarette-lighter phone chargers use a DC-DC Buck Converter just like this one to turn 12.6V into safe 5.0V USB power without getting scorching hot!",
  },

  // 7. Clap-On Bedroom Lamp
  {
    id: "clap-lamp-quest",
    name: "Clap-On Bedroom Lamp",
    subtitle: "Build a sound-activated lamp using a Microphone Sensor that lights up when you clap!",
    category: "kids",
    difficulty: "Beginner",
    durationMin: 12,
    tags: ["Sound Mic", "Clap Sensor", "LED"],
    components: [
      { id: "bat1", kind: "vsource", label: "5V Power Pack", x: 68, y: 195, schX: 70, schY: 185, value: 5.0, unit: "V", pins: ["+", "-"] },
      { id: "mic1", kind: "sound_sensor", label: "Sound Mic", x: 249, y: 148, schX: 230, schY: 170, value: 5, unit: "V", pins: ["VCC", "OUT", "GND"], params: { soundClap: false } },
      { id: "r1", kind: "resistor", label: "R1 (220Ω)", x: 379, y: 148, schX: 380, schY: 170, value: 220, unit: "Ω", pins: ["A", "B"] },
      { id: "led1", kind: "led", label: "Bedroom Lamp LED", x: 499, y: 148, schX: 500, schY: 170, value: 2.2, unit: "V", pins: ["+", "-"], params: { ledColor: "violet", forwardV: 2.2 } },
    ],
    wires: [
      { id: "cl_p", fromComp: "bat1", fromPin: "+", toComp: "__breadboard__", toPin: "RAIL_TOP_POS@0", color: "#ef4444" },
      { id: "cl_n", fromComp: "bat1", fromPin: "-", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@0", color: "#3b82f6" },
      { id: "cl_1", fromComp: "__breadboard__", fromPin: "RAIL_TOP_POS@4", toComp: "mic1", toPin: "VCC", color: "#ef4444" },
      { id: "cl_2", fromComp: "mic1", fromPin: "GND", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@6", color: "#3b82f6" },
      { id: "cl_3", fromComp: "mic1", fromPin: "OUT", toComp: "r1", toPin: "A", color: "#f59e0b" },
      { id: "cl_4", fromComp: "r1", fromPin: "B", toComp: "led1", toPin: "+", color: "#a855f7" },
      { id: "cl_5", fromComp: "led1", fromPin: "-", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@19", color: "#3b82f6" },
    ],
    firmwareCpp: `// Sound Sensor Comparator Output\n// Loud clap drives OUT = 3.3V HIGH -> Lights Violet Lamp!`,
    firmwarePython: `# Double-click the Sound Mic or tap 'Clap!' above the board to test!`,
    blocks: {
      trigger: "when Sound Mic hears a Clap!",
      condition: "Sound Sensor OUT jumps to 3.3V",
      actions: [
        { color: "bg-violet-500", icon: "👏", text: "switch Violet Bedroom Lamp ON!" },
      ],
    },
    kidExplainer: "Your hands create a pressure wave in the air! The microphone capsule turns that sound wave into a 3.3V electrical pulse that lights the LED.",
  },

  // 8. PIR Motion Spy Detector
  {
    id: "pir-spy-detector",
    name: "PIR Motion Spy Detector",
    subtitle: "Catch secret intruders with an infrared motion sensor wired to a red alert LED & buzzer!",
    category: "kids",
    difficulty: "Beginner",
    durationMin: 15,
    tags: ["PIR Motion", "Buzzer", "Security"],
    components: [
      { id: "bat1", kind: "vsource", label: "5V Power Pack", x: 68, y: 195, schX: 70, schY: 185, value: 5.0, unit: "V", pins: ["+", "-"] },
      { id: "pir1", kind: "pir_sensor", label: "PIR Motion Eye", x: 249, y: 148, schX: 220, schY: 170, value: 5, unit: "V", pins: ["VCC", "OUT", "GND"], params: { motionDetected: false } },
      { id: "r1", kind: "resistor", label: "R1 (220Ω)", x: 379, y: 132, schX: 370, schY: 120, value: 220, unit: "Ω", pins: ["A", "B"] },
      { id: "led1", kind: "led", label: "Alert Red LED", x: 479, y: 132, schX: 490, schY: 120, value: 2.0, unit: "V", pins: ["+", "-"], params: { ledColor: "rose", forwardV: 2.0 } },
      { id: "buz1", kind: "buzzer", label: "Spy Buzzer", x: 439, y: 232, schX: 440, schY: 240, value: 5, unit: "V", pins: ["+", "-"], params: { coilOhms: 160 } },
    ],
    wires: [
      { id: "pr_p", fromComp: "bat1", fromPin: "+", toComp: "__breadboard__", toPin: "RAIL_TOP_POS@0", color: "#ef4444" },
      { id: "pr_n", fromComp: "bat1", fromPin: "-", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@0", color: "#3b82f6" },
      { id: "pr_1", fromComp: "__breadboard__", fromPin: "RAIL_TOP_POS@4", toComp: "pir1", toPin: "VCC", color: "#ef4444" },
      { id: "pr_2", fromComp: "pir1", fromPin: "GND", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@6", color: "#3b82f6" },
      { id: "pr_3", fromComp: "pir1", fromPin: "OUT", toComp: "r1", toPin: "A", color: "#f59e0b" },
      { id: "pr_4", fromComp: "r1", fromPin: "B", toComp: "led1", toPin: "+", color: "#f43f5e" },
      { id: "pr_5", fromComp: "led1", fromPin: "-", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@18", color: "#3b82f6" },
      { id: "pr_6", fromComp: "pir1", fromPin: "OUT", toComp: "buz1", toPin: "+", color: "#22d3ee" },
      { id: "pr_7", fromComp: "buz1", fromPin: "-", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@16", color: "#3b82f6" },
    ],
    firmwareCpp: `// Passive Infrared (PIR) Detector\n// Warm body motion -> PIR OUT = 3.3V -> Alert LED + Piezo Buzzer!`,
    firmwarePython: `# Click 'Trigger Motion Wave' to walk past the Fresnel dome!`,
    blocks: {
      trigger: "when PIR Dome senses warm motion",
      condition: "OUT pin switches HIGH (3.3V)",
      actions: [
        { color: "bg-rose-500", icon: "🚨", text: "flash Red Alert LED" },
        { color: "bg-sky-500", icon: "🔊", text: "sound Spy Piezo Buzzer" },
      ],
    },
    kidExplainer: "The white dome on a PIR sensor is a Fresnel lens that spots invisible body heat moving across the room—just like automatic store doors!",
  },

  // 9. Joystick Robot Arm Servo
  {
    id: "joystick-servo-arm",
    name: "Joystick Robot Arm Servo",
    subtitle: "Steer a real rotating Micro Servo arm live using an analog 2-Axis Thumb Joystick!",
    category: "kids",
    difficulty: "Beginner",
    durationMin: 15,
    tags: ["Joystick", "Servo SG90", "Robotics"],
    components: [
      { id: "bat1", kind: "vsource", label: "5V Power Pack", x: 68, y: 195, schX: 70, schY: 185, value: 5.0, unit: "V", pins: ["+", "-"] },
      { id: "joy1", kind: "joystick", label: "Thumb Joystick", x: 269, y: 148, schX: 250, schY: 180, value: 5, unit: "V", pins: ["VCC", "VRX", "GND"], params: { joystickX: 0, joystickY: 0 } },
      { id: "srv1", kind: "servo", label: "Robot Servo Arm", x: 469, y: 148, schX: 460, schY: 180, value: 5, unit: "V", pins: ["VCC", "PWM", "GND"] },
    ],
    wires: [
      { id: "js_p", fromComp: "bat1", fromPin: "+", toComp: "__breadboard__", toPin: "RAIL_TOP_POS@0", color: "#ef4444" },
      { id: "js_n", fromComp: "bat1", fromPin: "-", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@0", color: "#3b82f6" },
      { id: "js_1", fromComp: "__breadboard__", fromPin: "RAIL_TOP_POS@5", toComp: "joy1", toPin: "VCC", color: "#ef4444" },
      { id: "js_2", fromComp: "joy1", fromPin: "GND", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@7", color: "#3b82f6" },
      { id: "js_3", fromComp: "__breadboard__", fromPin: "RAIL_TOP_POS@15", toComp: "srv1", toPin: "VCC", color: "#ef4444" },
      { id: "js_4", fromComp: "srv1", fromPin: "GND", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@17", color: "#3b82f6" },
      { id: "js_5", fromComp: "joy1", fromPin: "VRX", toComp: "srv1", toPin: "PWM", color: "#f59e0b" },
    ],
    firmwareCpp: `// Joystick Analog Steering -> Servo Angle (0° to 180°)\nint angle = map(analogRead(VRX), 0, 1023, 0, 180);\nservo.write(angle);`,
    firmwarePython: `angle = int(((joy_x + 100) / 200) * 180)\nservo.set_angle(angle)`,
    blocks: {
      trigger: "when Joystick X moves left or right",
      condition: "map Joystick (-100..+100) to 0°..180°",
      actions: [
        { color: "bg-sky-500", icon: "🦾", text: "rotate Micro Servo Arm live!" },
      ],
    },
    kidExplainer: "Inside a game joystick are two tiny potentiometers! Moving the stick changes voltage smoothly, telling the robot servo what angle to rotate to.",
  },

  // 10. NeoPixel Rainbow Party Ring
  {
    id: "neopixel-party-ring",
    name: "NeoPixel Rainbow Party Ring",
    subtitle: "Wire a Slide Switch and an 8-LED NeoPixel Ring to launch a spinning rainbow light show!",
    category: "kids",
    difficulty: "Starter",
    durationMin: 10,
    tags: ["NeoPixel", "RGB", "Starter"],
    components: [
      { id: "bat1", kind: "vsource", label: "5V Power Pack", x: 68, y: 195, schX: 70, schY: 185, value: 5.0, unit: "V", pins: ["+", "-"] },
      { id: "sw1", kind: "switch", label: "Party Switch", x: 239, y: 148, schX: 230, schY: 160, value: 0, unit: "Ω", pins: ["A", "B"], params: { closed: true } },
      { id: "neo1", kind: "neopixel", label: "NeoPixel Ring", x: 429, y: 148, schX: 430, schY: 170, value: 5, unit: "V", pins: ["VCC", "DIN", "GND"] },
    ],
    wires: [
      { id: "np_p", fromComp: "bat1", fromPin: "+", toComp: "__breadboard__", toPin: "RAIL_TOP_POS@0", color: "#ef4444" },
      { id: "np_n", fromComp: "bat1", fromPin: "-", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@0", color: "#3b82f6" },
      { id: "np_1", fromComp: "__breadboard__", fromPin: "RAIL_TOP_POS@3", toComp: "sw1", toPin: "A", color: "#ef4444" },
      { id: "np_2", fromComp: "sw1", fromPin: "B", toComp: "neo1", toPin: "VCC", color: "#f59e0b" },
      { id: "np_3", fromComp: "neo1", fromPin: "GND", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@15", color: "#3b82f6" },
    ],
    firmwareCpp: `// WS2812B Addressable NeoPixel Ring\nfor (int i = 0; i < 8; i++) ring.setPixelColor(i, rainbow(i));\nring.show();`,
    firmwarePython: `for i in range(8):\n    ring[i] = wheel((i * 32 + tick) % 256)\nring.write()`,
    blocks: {
      trigger: "when Party Switch is ON",
      condition: "5V power reaches NeoPixel VCC & GND",
      actions: [
        { color: "bg-violet-500", icon: "🌈", text: "spin animated 8-LED Rainbow Ring!" },
      ],
    },
    kidExplainer: "Each tiny NeoPixel hides THREE mini LEDs (Red, Green, Blue) plus its own microscopic driver chip so one ring can display millions of colors!",
  },

  // 11. NE555 Police Strobe Blinker
  {
    id: "ne555-blinker-beacon",
    name: "NE555 Strobe Beacon (No Code!)",
    subtitle: "Make a cool blinking emergency beacon using the classic 555 timer chip—no coding needed!",
    category: "kids",
    difficulty: "Intermediate",
    durationMin: 18,
    tags: ["NE555 Timer", "7805 Reg", "9V Battery"],
    components: [
      { id: "bat1", kind: "battery_9v", label: "9V Battery", x: 68, y: 205, schX: 70, schY: 190, value: 9.0, unit: "V", pins: ["+", "-"], params: { capacityMah: 550, internalEsr: 1.5 } },
      { id: "reg1", kind: "reg_7805", label: "7805 5V Reg", x: 209, y: 148, schX: 190, schY: 170, value: 5.0, unit: "V", pins: ["IN", "GND", "OUT"] },
      { id: "t555", kind: "ic_555", label: "NE555 Timer", x: 349, y: 148, schX: 330, schY: 170, value: 2, unit: "Hz", pins: ["VCC", "GND", "OUT"] },
      { id: "r1", kind: "resistor", label: "R1 (220Ω)", x: 459, y: 148, schX: 450, schY: 170, value: 220, unit: "Ω", pins: ["A", "B"] },
      { id: "led1", kind: "led", label: "Strobe LED", x: 559, y: 148, schX: 560, schY: 170, value: 2.2, unit: "V", pins: ["+", "-"], params: { ledColor: "cyan", forwardV: 2.2 } },
    ],
    wires: [
      { id: "n5_p", fromComp: "bat1", fromPin: "+", toComp: "__breadboard__", toPin: "RAIL_TOP_POS@0", color: "#ef4444" },
      { id: "n5_n", fromComp: "bat1", fromPin: "-", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@0", color: "#3b82f6" },
      { id: "n5_1", fromComp: "__breadboard__", fromPin: "RAIL_TOP_POS@2", toComp: "reg1", toPin: "IN", color: "#ef4444" },
      { id: "n5_2", fromComp: "reg1", fromPin: "GND", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@3", color: "#3b82f6" },
      { id: "n5_3", fromComp: "reg1", fromPin: "OUT", toComp: "t555", toPin: "VCC", color: "#f59e0b" },
      { id: "n5_4", fromComp: "t555", fromPin: "GND", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@10", color: "#3b82f6" },
      { id: "n5_5", fromComp: "t555", fromPin: "OUT", toComp: "r1", toPin: "A", color: "#22d3ee" },
      { id: "n5_6", fromComp: "r1", fromPin: "B", toComp: "led1", toPin: "+", color: "#10b981" },
      { id: "n5_7", fromComp: "led1", fromPin: "-", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@21", color: "#3b82f6" },
    ],
    firmwareCpp: `// Zero-Code Classic Hardware Oscillator!\n// 9V -> 7805 (5.0V) -> NE555 Astable Pulse -> 220Ω -> Blinking Strobe LED`,
    firmwarePython: `# The NE555 chip has been blinking LEDs since 1971 — no computer required!`,
    blocks: {
      trigger: "when 7805 outputs clean 5.0V",
      condition: "NE555 Timer oscillates HIGH / LOW",
      actions: [
        { color: "bg-cyan-500", icon: "🚨", text: "pulse Cyan Strobe Beacon automatically!" },
      ],
    },
    kidExplainer: "Before microcontrollers existed, engineers built blinkers and sirens using the famous NE555 chip! The 7805 regulator safely trims 9V down to 5.0V first.",
  },

  // 12. Two-Key Secret Vault (AND Logic Gate)
  {
    id: "secret-and-vault",
    name: "Two-Key Secret Vault (AND Gate)",
    subtitle: "Build a digital logic lock that ONLY unlocks the green Vault LED when BOTH switches are ON!",
    category: "kids",
    difficulty: "Beginner",
    durationMin: 15,
    tags: ["AND Gate", "Binary Logic", "2 Switches"],
    components: [
      { id: "bat1", kind: "vsource", label: "5V Power Pack", x: 68, y: 195, schX: 70, schY: 185, value: 5.0, unit: "V", pins: ["+", "-"] },
      { id: "sw1", kind: "switch", label: "Key A Switch", x: 219, y: 116, schX: 200, schY: 120, value: 0, unit: "Ω", pins: ["A", "B"], params: { closed: true } },
      { id: "sw2", kind: "switch", label: "Key B Switch", x: 219, y: 232, schX: 200, schY: 230, value: 0, unit: "Ω", pins: ["A", "B"], params: { closed: true } },
      { id: "and1", kind: "logic_and", label: "AND Gate", x: 359, y: 164, schX: 340, schY: 175, value: 5, unit: "V", pins: ["A", "B", "Y"] },
      { id: "r1", kind: "resistor", label: "R1 (220Ω)", x: 469, y: 164, schX: 460, schY: 175, value: 220, unit: "Ω", pins: ["A", "B"] },
      { id: "led1", kind: "led", label: "Vault Open LED", x: 569, y: 164, schX: 565, schY: 175, value: 2.0, unit: "V", pins: ["+", "-"], params: { ledColor: "emerald", forwardV: 2.0 } },
    ],
    wires: [
      { id: "av_p", fromComp: "bat1", fromPin: "+", toComp: "__breadboard__", toPin: "RAIL_TOP_POS@0", color: "#ef4444" },
      { id: "av_n", fromComp: "bat1", fromPin: "-", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@0", color: "#3b82f6" },
      { id: "av_1", fromComp: "__breadboard__", fromPin: "RAIL_TOP_POS@2", toComp: "sw1", toPin: "A", color: "#ef4444" },
      { id: "av_2", fromComp: "__breadboard__", fromPin: "RAIL_TOP_POS@3", toComp: "sw2", toPin: "A", color: "#ef4444" },
      { id: "av_3", fromComp: "sw1", fromPin: "B", toComp: "and1", toPin: "A", color: "#f59e0b" },
      { id: "av_4", fromComp: "sw2", fromPin: "B", toComp: "and1", toPin: "B", color: "#f59e0b" },
      { id: "av_5", fromComp: "and1", fromPin: "Y", toComp: "r1", toPin: "A", color: "#10b981" },
      { id: "av_6", fromComp: "r1", fromPin: "B", toComp: "led1", toPin: "+", color: "#22d3ee" },
      { id: "av_7", fromComp: "led1", fromPin: "-", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@21", color: "#3b82f6" },
    ],
    firmwareCpp: `// Boolean Digital Logic: Y = A && B\n// Flip either switch OFF to test the truth table!`,
    firmwarePython: `vault_unlocked = key_a and key_b  # True ONLY when both are 1!`,
    blocks: {
      trigger: "check Key A & Key B inputs",
      condition: "if Key A == ON  AND  Key B == ON",
      actions: [
        { color: "bg-emerald-500", icon: "🔐", text: "set AND output Y = 1 & unlock Vault LED!" },
      ],
    },
    kidExplainer: "Computers are made of millions of tiny Logic Gates! An AND gate outputs 1 (HIGH) ONLY when Input A AND Input B are both turned ON.",
  },

  // 13. Electromagnetic Relay Doorbell
  {
    id: "doorbell-relay-click",
    name: "Electromagnetic Relay Doorbell",
    subtitle: "Press a button to energize a magnetic 5V Relay coil, hear it CLICK, and ring the chime!",
    category: "kids",
    difficulty: "Beginner",
    durationMin: 15,
    tags: ["5V Relay", "Audible Click", "Buzzer"],
    components: [
      { id: "bat1", kind: "vsource", label: "5V Power Pack", x: 68, y: 195, schX: 70, schY: 185, value: 5.0, unit: "V", pins: ["+", "-"] },
      { id: "btn1", kind: "button", label: "Doorbell Button", x: 199, y: 148, schX: 190, schY: 160, value: 0, unit: "Ω", pins: ["A", "B"], params: { pressed: false } },
      { id: "rel1", kind: "relay", label: "5V SPDT Relay", x: 339, y: 148, schX: 340, schY: 160, value: 5.0, unit: "V", pins: ["COIL+", "COIL-", "COM", "NO"] },
      { id: "buz1", kind: "buzzer", label: "Door Chime", x: 519, y: 148, schX: 500, schY: 160, value: 5.0, unit: "V", pins: ["+", "-"], params: { coilOhms: 150 } },
    ],
    wires: [
      { id: "dr_p", fromComp: "bat1", fromPin: "+", toComp: "__breadboard__", toPin: "RAIL_TOP_POS@0", color: "#ef4444" },
      { id: "dr_n", fromComp: "bat1", fromPin: "-", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@0", color: "#3b82f6" },
      { id: "dr_1", fromComp: "__breadboard__", fromPin: "RAIL_TOP_POS@1", toComp: "btn1", toPin: "A", color: "#ef4444" },
      { id: "dr_2", fromComp: "btn1", fromPin: "B", toComp: "rel1", toPin: "COIL+", color: "#f59e0b" },
      { id: "dr_3", fromComp: "rel1", fromPin: "COIL-", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@9", color: "#3b82f6" },
      { id: "dr_4", fromComp: "__breadboard__", fromPin: "RAIL_TOP_POS@10", toComp: "rel1", toPin: "COM", color: "#ef4444" },
      { id: "dr_5", fromComp: "rel1", fromPin: "NO", toComp: "buz1", toPin: "+", color: "#22d3ee" },
      { id: "dr_6", fromComp: "buz1", fromPin: "-", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@19", color: "#3b82f6" },
    ],
    firmwareCpp: `// Electromechanical Relay Isolation\n// Button powers Coil -> Magnet pulls switch COM->NO -> Rings Door Chime!`,
    firmwarePython: `# Enable Sound in the top toolbar and press the Doorbell Button to hear the Relay CLICK!`,
    blocks: {
      trigger: "when Doorbell Button is pressed",
      condition: "Electromagnet pulls Relay armature closed",
      actions: [
        { color: "bg-sky-500", icon: "🧲", text: "snap Relay switch COM → NO (CLICK!)" },
        { color: "bg-amber-500", icon: "🔔", text: "ring the Piezo Door Chime!" },
      ],
    },
    kidExplainer: "Inside a relay is a tiny electromagnet! When electricity flows through the coil, it magnetically pulls a metal lever to close a completely separate switch.",
  },

  // 14. Ultrasonic Car Parking Radar
  {
    id: "ultrasonic-parking-radar",
    name: "Ultrasonic Parking Radar",
    subtitle: "Wire a bat-like Ultrasonic Distance Sensor + 16×2 LCD screen to measure obstacles in centimeters!",
    category: "kids",
    difficulty: "Intermediate",
    durationMin: 18,
    tags: ["Ultrasonic", "16×2 LCD", "Distance"],
    components: [
      { id: "bat1", kind: "vsource", label: "5V Power Pack", x: 68, y: 195, schX: 70, schY: 185, value: 5.0, unit: "V", pins: ["+", "-"] },
      { id: "us1", kind: "ultrasonic", label: "Ultrasonic Eye", x: 249, y: 148, schX: 230, schY: 170, value: 42, unit: "cm", pins: ["VCC", "ECHO", "GND"], params: { distanceCm: 42 } },
      { id: "lcd1", kind: "lcd_16x2", label: "Radar LCD 16x2", x: 459, y: 148, schX: 440, schY: 170, value: 5, unit: "V", pins: ["VCC", "GND", "SDA"], params: { lcdText: "RADAR ACTIVE" } },
      { id: "r1", kind: "resistor", label: "R1 (220Ω)", x: 359, y: 248, schX: 350, schY: 260, value: 220, unit: "Ω", pins: ["A", "B"] },
      { id: "led1", kind: "led", label: "Brake Alert LED", x: 479, y: 248, schX: 470, schY: 260, value: 2.0, unit: "V", pins: ["+", "-"], params: { ledColor: "rose", forwardV: 2.0 } },
    ],
    wires: [
      { id: "ur_p", fromComp: "bat1", fromPin: "+", toComp: "__breadboard__", toPin: "RAIL_TOP_POS@0", color: "#ef4444" },
      { id: "ur_n", fromComp: "bat1", fromPin: "-", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@0", color: "#3b82f6" },
      { id: "ur_1", fromComp: "__breadboard__", fromPin: "RAIL_TOP_POS@4", toComp: "us1", toPin: "VCC", color: "#ef4444" },
      { id: "ur_2", fromComp: "us1", fromPin: "GND", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@6", color: "#3b82f6" },
      { id: "ur_3", fromComp: "__breadboard__", fromPin: "RAIL_TOP_POS@14", toComp: "lcd1", toPin: "VCC", color: "#ef4444" },
      { id: "ur_4", fromComp: "lcd1", fromPin: "GND", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@15", color: "#3b82f6" },
      { id: "ur_5", fromComp: "__breadboard__", fromPin: "RAIL_TOP_POS@9", toComp: "r1", toPin: "A", color: "#ef4444" },
      { id: "ur_6", fromComp: "r1", fromPin: "B", toComp: "led1", toPin: "+", color: "#f43f5e" },
      { id: "ur_7", fromComp: "led1", fromPin: "-", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@18", color: "#3b82f6" },
    ],
    firmwareCpp: `long distCm = readUltrasonicCm();\nlcd.print("DIST: " + String(distCm) + "cm");`,
    firmwarePython: `dist_cm = sonar.distance_cm()\nlcd.print(f"DIST: {dist_cm}cm")`,
    blocks: {
      trigger: "every 100 ms",
      condition: "bounce 40kHz sonar ping off wall",
      actions: [
        { color: "bg-emerald-500", icon: "📡", text: "show live distance on 16×2 LCD" },
        { color: "bg-rose-500", icon: "🛑", text: "glow Brake Alert LED" },
      ],
    },
    kidExplainer: "Just like a bat or dolphin, the Ultrasonic Sensor sends out high-pitched sound waves you can't hear and times how fast the echo bounces back!",
  },

  // 15. LED Matrix Emoji Billboard
  {
    id: "emoji-matrix-billboard",
    name: "LED Matrix Emoji Billboard",
    subtitle: "Power an 8×8 Pixel Matrix from a 4×AA Pack + 7805 Regulator and display Smile, Heart & Wave art!",
    category: "kids",
    difficulty: "Starter",
    durationMin: 12,
    tags: ["4×AA Pack", "8×8 Matrix", "DIP Switch"],
    components: [
      { id: "bat1", kind: "battery_4aa", label: "4×AA Pack (6V)", x: 68, y: 205, schX: 70, schY: 190, value: 6.0, unit: "V", pins: ["+", "-"], params: { capacityMah: 2400, internalEsr: 0.6 } },
      { id: "reg1", kind: "reg_7805", label: "7805 5V Reg", x: 219, y: 148, schX: 210, schY: 170, value: 5.0, unit: "V", pins: ["IN", "GND", "OUT"] },
      { id: "mat1", kind: "led_matrix", label: "Emoji Matrix", x: 399, y: 148, schX: 390, schY: 170, value: 5, unit: "V", pins: ["VCC", "DIN", "GND"], params: { matrixPattern: "smile" } },
      { id: "dip1", kind: "dip_switch", label: "Pattern DIP", x: 399, y: 248, schX: 390, schY: 260, value: 5, unit: "V", pins: ["SW1", "SW2", "SW3", "SW4"], params: { dipBits: [true, false, true, false] } },
    ],
    wires: [
      { id: "em_p", fromComp: "bat1", fromPin: "+", toComp: "__breadboard__", toPin: "RAIL_TOP_POS@0", color: "#ef4444" },
      { id: "em_n", fromComp: "bat1", fromPin: "-", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@0", color: "#3b82f6" },
      { id: "em_1", fromComp: "__breadboard__", fromPin: "RAIL_TOP_POS@3", toComp: "reg1", toPin: "IN", color: "#ef4444" },
      { id: "em_2", fromComp: "reg1", fromPin: "GND", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@4", color: "#3b82f6" },
      { id: "em_3", fromComp: "reg1", fromPin: "OUT", toComp: "mat1", toPin: "VCC", color: "#f59e0b" },
      { id: "em_4", fromComp: "mat1", fromPin: "GND", toComp: "__breadboard__", toPin: "RAIL_BOT_NEG@14", color: "#3b82f6" },
      { id: "em_5", fromComp: "dip1", fromPin: "SW1", toComp: "mat1", toPin: "DIN", color: "#22d3ee" },
    ],
    firmwareCpp: `// 8x8 LED Pixel Art Billboard\nmatrix.drawPattern(SMILE); // Click Matrix to pick Smile, Heart, or Wave!`,
    firmwarePython: `matrix.show("SMILE")  # Switch between Smile, Heart, and Wave pixel art!`,
    blocks: {
      trigger: "when 4×AA Pack powers 7805 Regulator",
      condition: "clean 5V lights 8×8 LED Matrix",
      actions: [
        { color: "bg-rose-500", icon: "😊", text: "draw glowing Smile, Heart & Wave art!" },
      ],
    },
    kidExplainer: "A giant stadium Jumbotron works just like this 8×8 Matrix—turning individual rows and columns of tiny LEDs ON to paint emojis and letters!",
  },
];

export const EXTRA_ACADEMY_GALLERY_CARDS = [
  { id: "arduino-blink-led", title: "Arduino Coding #1: Blink an LED", difficulty: "Starter", time: "10 min", hardware: "Arduino Uno + Resistor + LED + C++ Code", emoji: "🤖", accent: "from-sky-500/20 to-cyan-500/20 border-sky-400/40", presetId: "arduino-blink-led" },
  { id: "arduino-button-lamp", title: "Arduino Coding #2: Button If/Else", difficulty: "Beginner", time: "12 min", hardware: "Arduino Uno + Button + LED + If/Else", emoji: "🔘", accent: "from-amber-500/20 to-sky-500/20 border-amber-400/40", presetId: "arduino-button-lamp" },
  { id: "arduino-pwm-dimmer", title: "Arduino Coding #3: Breathing LED (PWM)", difficulty: "Beginner", time: "15 min", hardware: "Arduino Uno + PWM Pin + For Loop", emoji: "🌬️", accent: "from-cyan-500/20 to-indigo-500/20 border-cyan-400/40", presetId: "arduino-pwm-dimmer" },
  { id: "van-cargo-door-alarm", title: "Van Cargo Door Warning + Alarm", difficulty: "Advanced", time: "30 min", hardware: "12V Battery + Fuse Box + Relay + Timer + Door Magnet", emoji: "🚐", accent: "from-rose-500/20 to-amber-500/20 border-rose-400/40", presetId: "van-cargo-door-alarm" },
  { id: "breadboard-basics-quest", title: "How to Use a Breadboard", difficulty: "Starter", time: "8 min", hardware: "9V Battery + Breadboard Rails + LED", emoji: "🧰", accent: "from-cyan-500/20 to-emerald-500/20 border-cyan-400/40", presetId: "breadboard-basics-quest" },
  { id: "solar-sunbeam-lamp", title: "Solar Sunbeam Garden Light", difficulty: "Starter", time: "10 min", hardware: "Solar Panel 5V + Resistor + LED", emoji: "☀️", accent: "from-yellow-400/25 to-amber-500/20 border-amber-400/40", presetId: "solar-sunbeam-lamp" },
  { id: "solar-supercap-bank", title: "Solar Supercapacitor Bank", difficulty: "Beginner", time: "15 min", hardware: "Solar Panel + Diode + 1F Supercap", emoji: "🔋", accent: "from-emerald-400/25 to-yellow-400/20 border-emerald-400/40", presetId: "solar-supercap-bank" },
  { id: "coin-flashlight-quest", title: "Pocket Coin-Cell Flashlight", difficulty: "Starter", time: "8 min", hardware: "CR2032 3V + Switch + Amber LED", emoji: "🔦", accent: "from-amber-400/25 to-orange-400/20 border-amber-400/40", presetId: "coin-flashlight-quest" },
  { id: "car-headlight-delay", title: "Car Headlight Timed Delay", difficulty: "Beginner", time: "15 min", hardware: "12V Car Battery + Delay Relay + Bulb", emoji: "🚗", accent: "from-red-500/20 to-amber-500/20 border-red-400/40", presetId: "car-headlight-delay" },
  { id: "car-horn-button-quest", title: "12V Race Car Horn & Fuse", difficulty: "Starter", time: "10 min", hardware: "12V Car Battery + Fuse + Car Horn", emoji: "📯", accent: "from-rose-500/20 to-orange-500/20 border-rose-400/40", presetId: "car-horn-button-quest" },
  { id: "car-usb-buck-charger", title: "12V Car-to-5V USB Charger", difficulty: "Intermediate", time: "18 min", hardware: "12V Car Battery + Buck + 16×2 LCD", emoji: "⚡", accent: "from-sky-500/20 to-cyan-500/20 border-sky-400/40", presetId: "car-usb-buck-charger" },
  { id: "clap-lamp-quest", title: "Clap-On Bedroom Lamp", difficulty: "Beginner", time: "12 min", hardware: "5V Pack + Sound Mic + Violet LED", emoji: "👏", accent: "from-violet-500/20 to-fuchsia-500/20 border-violet-400/40", presetId: "clap-lamp-quest" },
  { id: "pir-spy-detector", title: "PIR Motion Spy Detector", difficulty: "Beginner", time: "15 min", hardware: "5V Pack + PIR Dome + Buzzer", emoji: "🕵️", accent: "from-teal-500/20 to-rose-500/20 border-teal-400/40", presetId: "pir-spy-detector" },
  { id: "joystick-servo-arm", title: "Joystick Robot Arm Servo", difficulty: "Beginner", time: "15 min", hardware: "5V Pack + 2-Axis Joystick + Servo", emoji: "🕹️", accent: "from-blue-500/20 to-cyan-500/20 border-blue-400/40", presetId: "joystick-servo-arm" },
  { id: "neopixel-party-ring", title: "NeoPixel Rainbow Party Ring", difficulty: "Starter", time: "10 min", hardware: "5V Pack + Switch + NeoPixel Ring", emoji: "🌈", accent: "from-pink-500/20 to-violet-500/20 border-pink-400/40", presetId: "neopixel-party-ring" },
  { id: "ne555-blinker-beacon", title: "NE555 Strobe Beacon", difficulty: "Intermediate", time: "18 min", hardware: "9V + 7805 + NE555 Timer + LED", emoji: "🚨", accent: "from-cyan-500/20 to-blue-600/20 border-cyan-400/40", presetId: "ne555-blinker-beacon" },
  { id: "secret-and-vault", title: "Two-Key Secret Vault", difficulty: "Beginner", time: "15 min", hardware: "5V Pack + 2 Switches + AND Gate", emoji: "🔐", accent: "from-emerald-500/20 to-teal-600/20 border-emerald-400/40", presetId: "secret-and-vault" },
  { id: "doorbell-relay-click", title: "Electromagnetic Relay Doorbell", difficulty: "Beginner", time: "15 min", hardware: "5V Pack + Button + 5V Relay + Chime", emoji: "🔔", accent: "from-sky-500/20 to-amber-500/20 border-sky-400/40", presetId: "doorbell-relay-click" },
  { id: "ultrasonic-parking-radar", title: "Ultrasonic Parking Radar", difficulty: "Intermediate", time: "18 min", hardware: "5V Pack + Ultrasonic + 16×2 LCD", emoji: "📡", accent: "from-indigo-500/20 to-cyan-500/20 border-indigo-400/40", presetId: "ultrasonic-parking-radar" },
  { id: "emoji-matrix-billboard", title: "LED Matrix Emoji Billboard", difficulty: "Starter", time: "12 min", hardware: "4×AA Pack + 7805 + 8×8 Matrix", emoji: "😊", accent: "from-rose-400/25 to-amber-400/20 border-rose-400/40", presetId: "emoji-matrix-billboard" },
];

export const EXTRA_ACADEMY_CURRICULUM: Record<string, AcademyBuildStep[]> = {
  "arduino-blink-led": [
    {
      id: "ab-1",
      title: "1. Place the Arduino Uno Brain & LED Parts",
      why: "Arduino Uno is a tiny computer! We'll add a 220Ω resistor (to protect the LED from too much current) and a green LED to blink.",
      howTo: "Add Arduino Uno, R1 (220Ω), and Blink LED from Course Parts below.",
      neededKinds: ["arduino_uno", "resistor", "led"],
      blueprintCompIds: ["uno1", "r1", "led1"],
      blueprintWireIds: [],
      check: (ctx) =>
        countKind(ctx, "arduino_uno") >= 1 &&
        countKind(ctx, "resistor") >= 1 &&
        countKind(ctx, "led") >= 1,
    },
    {
      id: "ab-2",
      title: "2. Wire Pin D8 → Resistor → LED → GND",
      why: "Our code sends electricity out of pin D8! It flows through the resistor to slow down, lights the LED, and returns to GND to finish the loop.",
      howTo: "Connect Arduino D8 → R1 (A), R1 (B) → LED (+), and LED (−) → Arduino GND.",
      neededKinds: [],
      blueprintCompIds: [],
      blueprintWireIds: ["ab_1", "ab_2", "ab_3"],
      check: (ctx) =>
        hasKindWired(ctx, "arduino_uno", 2) &&
        hasKindWired(ctx, "led", 2) &&
        ctx.isSimulating,
    },
    {
      id: "ab-3",
      title: "3. Read Your First Arduino Code! (setup & loop)",
      why: "Scroll down to the Interactive Code Lab and click 🤖 Arduino C++! Notice setup() configures pin 8 ONCE, and loop() flips it HIGH (ON) and LOW (OFF) with delay(500) forever!",
      howTo: "Open the 🤖 Arduino C++ tab below and trace each line from top to bottom!",
      neededKinds: [],
      blueprintCompIds: [],
      blueprintWireIds: [],
      check: (ctx) =>
        hasKindWired(ctx, "arduino_uno", 2) &&
        ctx.isSimulating &&
        hasLitKind(ctx, "led", 0.1),
    },
  ],

  "arduino-button-lamp": [
    {
      id: "bl-1",
      title: "1. Add Arduino Uno, Magic Button, Resistor & LED",
      why: "To make decisions, Arduino needs an INPUT (the Magic Button) and an OUTPUT (the amber Lamp LED).",
      howTo: "Place all 4 parts from Course Parts below!",
      neededKinds: ["arduino_uno", "button", "resistor", "led"],
      blueprintCompIds: ["uno1", "btn1", "r1", "led1"],
      blueprintWireIds: [],
      check: (ctx) =>
        countKind(ctx, "arduino_uno") >= 1 &&
        countKind(ctx, "button") >= 1 &&
        countKind(ctx, "led") >= 1,
    },
    {
      id: "bl-2",
      title: "2. Wire Button (5V → A0) & LED (D8 → GND)",
      why: "When you press the button, 5V rushes into pin A0 so Arduino knows it's pressed! Then our code turns D8 ON to light the LED.",
      howTo: "Wire 5V → Button (A), Button (B) → A0, then D8 → R1 → LED (+) → GND.",
      neededKinds: [],
      blueprintCompIds: [],
      blueprintWireIds: ["bl_1", "bl_2", "bl_3", "bl_4", "bl_5"],
      check: (ctx) =>
        hasKindWired(ctx, "arduino_uno", 3) &&
        hasKindWired(ctx, "button", 2) &&
        ctx.isSimulating,
    },
    {
      id: "bl-3",
      title: "3. Press the Button & Read the if / else Code!",
      why: "Open the 🤖 Arduino C++ tab below to see if (digitalRead(A0) == HIGH) in action! Press or double-click the button to test both branches.",
      howTo: "Double-click the Magic Button while the simulation is running!",
      neededKinds: [],
      blueprintCompIds: [],
      blueprintWireIds: [],
      check: (ctx) =>
        hasKindWired(ctx, "arduino_uno", 3) &&
        ctx.isSimulating &&
        ctx.components.some((c) => c.kind === "button" && c.params?.pressed),
    },
  ],

  "arduino-pwm-dimmer": [
    {
      id: "pw-1",
      title: "1. Place Arduino Uno, Resistor & Cyan Fade LED",
      why: "We'll use the special PWM pin to flicker the LED so fast your eyes see a smooth, glowing fade!",
      howTo: "Place Arduino Uno, R1 (220Ω), and Fade LED from Course Parts below.",
      neededKinds: ["arduino_uno", "resistor", "led"],
      blueprintCompIds: ["uno1", "r1", "led1"],
      blueprintWireIds: [],
      check: (ctx) =>
        countKind(ctx, "arduino_uno") >= 1 &&
        countKind(ctx, "resistor") >= 1 &&
        countKind(ctx, "led") >= 1,
    },
    {
      id: "pw-2",
      title: "2. Wire PWM Pin → Resistor → LED → GND",
      why: "Normal digital pins are only ON or OFF. The PWM pin lets analogWrite(0..255) control brightness smoothly!",
      howTo: "Connect Arduino PWM → R1 (A), R1 (B) → LED (+), and LED (−) → Arduino GND.",
      neededKinds: [],
      blueprintCompIds: [],
      blueprintWireIds: ["pw_1", "pw_2", "pw_3"],
      check: (ctx) =>
        hasKindWired(ctx, "arduino_uno", 2) &&
        hasKindWired(ctx, "led", 2) &&
        ctx.isSimulating,
    },
    {
      id: "pw-3",
      title: "3. Read the for-loop Code & Adjust PWM Brightness!",
      why: "Check the 🤖 Arduino C++ tab below! Two for-loops count brightness up from 0 to 255 and back down to 0 so the LED breathes smoothly.",
      howTo: "Click Arduino Uno and slide its PWM duty slider to watch the LED dim and brighten live!",
      neededKinds: [],
      blueprintCompIds: [],
      blueprintWireIds: [],
      check: (ctx) =>
        hasKindWired(ctx, "arduino_uno", 2) &&
        ctx.isSimulating &&
        hasLitKind(ctx, "led", 0.1),
    },
  ],

  "van-cargo-door-alarm": [
    {
      id: "vc-1",
      title: "1. Build the Safety Fuse Box & Driver's Warning Light",
      why: "First, let's build the van's power hub! Think of the Fuse Box like your home's breaker box: it sends safe power to every wire and gives every negative wire one shared road back to the battery. The Relay (K1) acts like a smart referee—when you turn the key to drive, it wakes up to light your red dash warning AND keep the loud alarm quiet!",
      howTo: "Add the 6 parts below, then snap in the wires from the checklist underneath. Every pin dot on the board is labeled so you can't get lost!",
      neededKinds: ["battery_car", "ignition_switch", "fuse_box", "led_12v", "relay_12v_spdt", "dual_door_sensor"],
      blueprintCompIds: ["bat_van", "ign_sw", "fbox", "l1", "k1", "door1"],
      blueprintWireIds: ["vc_g0", "vc_b1", "vc_i1", "vc_i2", "vc_i3", "vc_i4", "vc_la", "vc_ga", "vc_k85"],
      check: (ctx) =>
        countKind(ctx, "fuse_box") >= 1 &&
        countKind(ctx, "relay_12v_spdt") >= 1 &&
        countKind(ctx, "ignition_switch") >= 1 &&
        countKind(ctx, "dual_door_sensor") >= 1 &&
        ctx.wires.length >= 7,
    },
    {
      id: "vc-2",
      title: "2. Add the Secret Arm Switch (S1) & 60-Second Timer",
      why: "Why is there a hidden switch (S1)? Because if you're unloading tools all day, you don't want the alarm blasting every time you open the door! Tucked under the dash, S1 lets the driver turn the alarm ON or OFF like a secret code. The Timer (T1) makes sure the siren only rings for 60 seconds instead of draining the van's battery all night.",
      howTo: "Drop S1 (the Arm Switch) in the cabin and T1 (the Timer) in the cargo box. Connect Fuse Box F2 → S1 → Relay pin 30, then Relay 87a → Timer V+ & COM, and Timer GND → Fuse Box GND.",
      neededKinds: ["switch", "oneshot_timer"],
      blueprintCompIds: ["s1", "t1"],
      blueprintWireIds: ["vc_a2", "vc_a3", "vc_t1", "vc_t2", "vc_tg"],
      check: (ctx) =>
        countKind(ctx, "oneshot_timer") >= 1 &&
        countKind(ctx, "switch") >= 1 &&
        ctx.wires.length >= 12,
    },
    {
      id: "vc-3",
      title: "3. Connect the Back Door Sensor to the Loud Siren",
      why: "Notice how our Door Sensor has TWO separate switches inside (A and B)? Side A tells the dash light you're driving with the door open. Side B tells the siren someone opened the door while parked. Keeping them separate stops them from confusing each other!",
      howTo: "Add the 12V Siren in the cargo box! Wire Timer TRIG → Door Sensor B1 (and B2 → Fuse Box GND), then Timer NO → Siren (+) (and Siren (−) → Fuse Box GND).",
      neededKinds: ["car_horn"],
      blueprintCompIds: ["siren1"],
      blueprintWireIds: ["vc_tb", "vc_gb", "vc_s1", "vc_s2"],
      check: (ctx) => countKind(ctx, "car_horn") >= 1 && ctx.wires.length >= 16,
    },
    {
      id: "vc-4",
      title: "4. Test It Like a Real Mechanic!",
      why: "Let's make sure your van alarm passes both real-life tests: (1) Parked with the key OFF and secret switch ON, opening the back door should blast the siren! (2) Turn the key to RUN (driving), and the referee relay should silence the siren and light your red dash warning LED instead.",
      howTo: "Click Start/Run if it's paused, make sure Key is OFF and S1 is ON, then double-click the Door Sensor to OPEN the back door! (Then try turning the Key to RUN to watch the relay silence the siren!)",
      neededKinds: [],
      blueprintCompIds: [],
      blueprintWireIds: [],
      check: (ctx) =>
        ctx.isSimulating &&
        ctx.components.some((c) => c.kind === "dual_door_sensor" && c.params?.doorOpen) &&
        ctx.components.some((c) => c.kind === "oneshot_timer" && ctx.telemetry.componentStats[c.id]?.litIntensity >= 0.35),
    },
  ],

  "breadboard-basics-quest": [
    {
      id: "bb-1",
      title: "1. Power the Sideways Rails (+ and −)",
      why: "The long RED (+) and BLUE (−) strips run horizontally across the entire board so every part can share power and ground easily.",
      howTo: "Place the 9V Battery, then wire (+) to the top RED rail and (−) to the bottom BLUE rail.",
      neededKinds: ["battery_9v"],
      blueprintCompIds: ["bat1"],
      blueprintWireIds: ["bb_p", "bb_n"],
      check: (ctx) => hasSourceWired(ctx, "battery_9v"),
    },
    {
      id: "bb-2",
      title: "2. Plug Resistor & LED Into Separate Columns",
      why: "Inner holes a–e connect UP & DOWN in groups of 5. Placing both legs of a part in the same column would short them together!",
      howTo: "Place R1 (330Ω) and the Green LED onto the board across separate columns.",
      neededKinds: ["resistor", "led"],
      blueprintCompIds: ["r1", "led1"],
      blueprintWireIds: [],
      check: (ctx) => countKind(ctx, "resistor") >= 1 && countKind(ctx, "led") >= 1,
    },
    {
      id: "bb-3",
      title: "3. Connect From Rail → Resistor → LED → Return Rail",
      why: "Completing the path back to the BLUE (−) rail closes the circuit so ~20 mA flows safely through the LED.",
      howTo: "Wire Red (+) rail → R1 pin A, R1 pin B → LED (+), and LED (−) → Blue (−) rail!",
      neededKinds: [],
      blueprintCompIds: [],
      blueprintWireIds: ["bb_1", "bb_2", "bb_3"],
      check: (ctx) =>
        hasSourceWired(ctx, "battery_9v") && ctx.isSimulating && hasLitKind(ctx, "led", 0.15),
    },
  ],

  "solar-sunbeam-lamp": [
    {
      id: "ss-1",
      title: "1. Add the 5V Solar Panel & Wire Power Rails",
      why: "Solar cells turn sunlight directly into clean DC voltage — wiring (+) and (−) to the breadboard rails distributes sun power cleanly.",
      howTo: "Place Solar Panel 5V from Course Parts below. Wire (+) to the top red rail and (−) to the bottom blue rail.",
      neededKinds: ["solar_panel"],
      blueprintCompIds: ["sol1"],
      blueprintWireIds: ["ss_p", "ss_n"],
      check: (ctx) => hasSourceWired(ctx, "solar_panel"),
    },
    {
      id: "ss-2",
      title: "2. Seat the 220Ω Resistor & Garden LED",
      why: "Even solar power needs a resistor so your LED receives a gentle ~15 mA instead of burning out in bright noon sun!",
      howTo: "Place R1 (220Ω) and Garden LED onto the breadboard.",
      neededKinds: ["resistor", "led"],
      blueprintCompIds: ["r1", "led1"],
      blueprintWireIds: [],
      check: (ctx) => countKind(ctx, "resistor") >= 1 && countKind(ctx, "led") >= 1,
    },
    {
      id: "ss-3",
      title: "3. Wire the Solar Lamp Loop & Shine Sunlight!",
      why: "Connecting Red (+) → Resistor → LED (+) → LED (−) → Blue (−) completes the solar circuit.",
      howTo: "Connect the wires to light the Garden LED, then slide the ☀️ Sunlight slider above 500 Lux to shine full brightness!",
      neededKinds: [],
      blueprintCompIds: [],
      blueprintWireIds: ["ss_1", "ss_2", "ss_3"],
      check: (ctx) =>
        hasSourceWired(ctx, "solar_panel") &&
        ctx.isSimulating &&
        ctx.env.lightLux >= 500 &&
        hasLitKind(ctx, "led", 0.2),
    },
  ],

  "solar-supercap-bank": [
    {
      id: "sc-1",
      title: "1. Add Solar Panel 5V & Wire Power Rails",
      why: "The Solar Panel harvests daytime sunlight to charge your energy storage bank.",
      howTo: "Place Solar Panel 5V and wire (+) to top red rail and (−) to bottom blue rail.",
      neededKinds: ["solar_panel"],
      blueprintCompIds: ["sol1"],
      blueprintWireIds: ["sc_p", "sc_n"],
      check: (ctx) => hasSourceWired(ctx, "solar_panel"),
    },
    {
      id: "sc-2",
      title: "2. Wire Blocking Diode → 1F Supercapacitor",
      why: "A Diode lets current flow into the Supercapacitor during the day, but blocks it from leaking back out at night!",
      howTo: "Place Blocking Diode and 1F Supercap. Wire Top Red (+) → Diode (A→K) → Supercap (+) and Supercap (−) → Blue (−).",
      neededKinds: ["diode", "supercapacitor"],
      blueprintCompIds: ["d1", "sc1"],
      blueprintWireIds: ["sc_1", "sc_2", "sc_3"],
      check: (ctx) => hasKindWired(ctx, "diode", 2) && hasKindWired(ctx, "supercapacitor", 2),
    },
    {
      id: "sc-3",
      title: "3. Connect 330Ω Resistor & Cyan Night LED",
      why: "Your Supercapacitor feeds steady current through the 330Ω resistor to illuminate the Cyan Night LED.",
      howTo: "Place R1 (330Ω) and Night LED, and wire Supercap (+) → Resistor → LED → Blue (−) rail until the LED lights up!",
      neededKinds: ["resistor", "led"],
      blueprintCompIds: ["r1", "led1"],
      blueprintWireIds: ["sc_4", "sc_5", "sc_6"],
      check: (ctx) =>
        hasSourceWired(ctx, "solar_panel") &&
        hasKindWired(ctx, "supercapacitor", 2) &&
        ctx.isSimulating &&
        hasLitKind(ctx, "led", 0.15),
    },
  ],

  "coin-flashlight-quest": [
    {
      id: "cf-1",
      title: "1. Place the CR2032 3V Coin Battery",
      why: "Small coin cells power watches, AirTags, and mini flashlights with safe 3.0V power.",
      howTo: "Add CR2032 3V from the Course Parts tray onto the breadboard.",
      neededKinds: ["battery_coin"],
      blueprintCompIds: ["coin1"],
      blueprintWireIds: [],
      check: (ctx) => countKind(ctx, "battery_coin") >= 1,
    },
    {
      id: "cf-2",
      title: "2. Add Slide Switch, 100Ω Resistor & Amber LED",
      why: "The switch lets you turn your flashlight ON and OFF, while 100Ω keeps current safe.",
      howTo: "Place Power Switch, R1 (100Ω), and Flashlight LED onto the breadboard.",
      neededKinds: ["switch", "resistor", "led"],
      blueprintCompIds: ["sw1", "r1", "led1"],
      blueprintWireIds: [],
      check: (ctx) =>
        countKind(ctx, "switch") >= 1 && countKind(ctx, "resistor") >= 1 && countKind(ctx, "led") >= 1,
    },
    {
      id: "cf-3",
      title: "3. Wire the Flashlight Loop & Turn It ON!",
      why: "Connecting (+) → Switch → Resistor → LED → (−) completes a clean series loop.",
      howTo: "Wire all 4 parts in a circle and make sure your Slide Switch is ON so the Amber LED glows!",
      neededKinds: [],
      blueprintCompIds: [],
      blueprintWireIds: ["cf_1", "cf_2", "cf_3", "cf_4"],
      check: (ctx) =>
        countKind(ctx, "battery_coin") >= 1 &&
        hasKindWired(ctx, "switch", 2) &&
        ctx.isSimulating &&
        hasLitKind(ctx, "led", 0.15),
    },
  ],

  "car-headlight-delay": [
    {
      id: "ch-1",
      title: "1. Add the 12V Car Battery & Wire Power Rails",
      why: "Car headlights run on 12.6V lead-acid automotive batteries with tons of current capacity.",
      howTo: "Place 12V Car Battery and wire (+) to top red rail and (−) to bottom blue rail.",
      neededKinds: ["battery_car"],
      blueprintCompIds: ["car1"],
      blueprintWireIds: ["ch_p", "ch_n"],
      check: (ctx) => hasSourceWired(ctx, "battery_car"),
    },
    {
      id: "ch-2",
      title: "2. Place & Power the Timed Delay Relay (2s)",
      why: "The timer counts down 2 seconds after power arrives before clicking its heavy-duty switch closed!",
      howTo: "Add Timed Delay (2s). Wire Red (+) → IN+, Red (+) → COM, and GND → Blue (−).",
      neededKinds: ["delay_timer"],
      blueprintCompIds: ["dly1"],
      blueprintWireIds: ["ch_1", "ch_2", "ch_3"],
      check: (ctx) => hasKindWired(ctx, "delay_timer", 3),
    },
    {
      id: "ch-3",
      title: "3. Wire the 12V Headlight Bulb & Watch Countdown!",
      why: "When the 2-second timer hits 0.0s, COM connects to NO and sends 12.6V to glow the tungsten headlight!",
      howTo: "Add 12V Headlight, wire NO → Bulb (A) and Bulb (B) → Blue (−), then wait 2 seconds (or click Trigger Timer) until the Headlight glows!",
      neededKinds: ["incandescent_lamp"],
      blueprintCompIds: ["bulb1"],
      blueprintWireIds: ["ch_4", "ch_5"],
      check: (ctx) =>
        hasSourceWired(ctx, "battery_car") &&
        hasKindWired(ctx, "delay_timer", 3) &&
        ctx.isSimulating &&
        hasLitKind(ctx, "incandescent_lamp", 0.4),
    },
  ],

  "car-horn-button-quest": [
    {
      id: "hr-1",
      title: "1. Add 12V Car Battery & Wire Power Rails",
      why: "A real dual-tone automotive horn needs 12V DC power to vibrate its sound plates.",
      howTo: "Place 12V Car Battery and wire (+) to top red rail and (−) to bottom blue rail.",
      neededKinds: ["battery_car"],
      blueprintCompIds: ["car1"],
      blueprintWireIds: ["hr_p", "hr_n"],
      check: (ctx) => hasSourceWired(ctx, "battery_car"),
    },
    {
      id: "hr-2",
      title: "2. Wire Safety Fuse (2A) & Horn Button",
      why: "Every automotive horn circuit has a fuse right after the battery to stop wire shorts from catching fire!",
      howTo: "Place Safety Fuse 2A and Horn Button. Wire Top Red (+) → Fuse → Horn Button.",
      neededKinds: ["fuse", "button"],
      blueprintCompIds: ["f1", "btn1"],
      blueprintWireIds: ["hr_1", "hr_2"],
      check: (ctx) => hasKindWired(ctx, "fuse", 2) && hasKindWired(ctx, "button", 2),
    },
    {
      id: "hr-3",
      title: "3. Wire the 12V Car Horn & Honk It!",
      why: "Pressing the button closes the 12V loop through the Car Horn (turn Sound ON in the top bar to hear it!).",
      howTo: "Place 12V Car Horn, wire Button → Horn (+) and Horn (−) → Blue (−), then click the 📯 Honk Horn Button!",
      neededKinds: ["car_horn"],
      blueprintCompIds: ["horn1"],
      blueprintWireIds: ["hr_3", "hr_4"],
      check: (ctx) =>
        hasSourceWired(ctx, "battery_car") &&
        hasKindWired(ctx, "car_horn", 2) &&
        ctx.isSimulating &&
        ctx.components.some(
          (c) => c.kind === "car_horn" && Boolean(ctx.telemetry.componentStats[c.id]?.hornActive)
        ),
    },
  ],

  "car-usb-buck-charger": [
    {
      id: "bk-1",
      title: "1. Add 12V Car Battery & Wire Power Rails",
      why: "Car dashboards supply ~12.6V, which is way too high for 5V USB gadgets!",
      howTo: "Place 12V Car Battery and wire (+) to top red rail and (−) to bottom blue rail.",
      neededKinds: ["battery_car"],
      blueprintCompIds: ["car1"],
      blueprintWireIds: ["bk_p", "bk_n"],
      check: (ctx) => hasSourceWired(ctx, "battery_car"),
    },
    {
      id: "bk-2",
      title: "2. Wire the DC-DC Buck Converter (12V → 5V)",
      why: "The Buck Converter switches at high frequency to step 12.6V down to a cool, steady 5.0V!",
      howTo: "Place Buck 12→5V and wire Red (+) → IN+ and GND → Blue (−).",
      neededKinds: ["buck_converter"],
      blueprintCompIds: ["buck1"],
      blueprintWireIds: ["bk_1", "bk_2"],
      check: (ctx) => hasKindWired(ctx, "buck_converter", 2) && hasLitKind(ctx, "buck_converter", 0.5),
    },
    {
      id: "bk-3",
      title: "3. Power the 5V Ready LED & USB Meter LCD",
      why: "Now both your 5V indicator LED and 16×2 LCD can run safely off the regulated 5.0V OUT+ pin!",
      howTo: "Place R1 (220Ω), 5V Ready LED, and USB Meter LCD. Wire them from Buck OUT+ back to the Blue (−) rail!",
      neededKinds: ["resistor", "led", "lcd_16x2"],
      blueprintCompIds: ["r1", "led1", "lcd1"],
      blueprintWireIds: ["bk_3", "bk_4", "bk_5", "bk_6", "bk_7"],
      check: (ctx) =>
        hasKindWired(ctx, "buck_converter", 3) &&
        hasKindWired(ctx, "lcd_16x2", 2) &&
        ctx.isSimulating &&
        hasLitKind(ctx, "led", 0.2),
    },
  ],

  "clap-lamp-quest": [
    {
      id: "cl-1",
      title: "1. Add 5V Power Pack & Wire Power Rails",
      why: "The microphone amplifier needs 5V power to listen for claps.",
      howTo: "Place 5V Power Pack and wire (+) to top red rail and (−) to bottom blue rail.",
      neededKinds: ["vsource"],
      blueprintCompIds: ["bat1"],
      blueprintWireIds: ["cl_p", "cl_n"],
      check: (ctx) => hasSourceWired(ctx),
    },
    {
      id: "cl-2",
      title: "2. Wire Sound Mic → 220Ω Resistor → Violet LED",
      why: "When the mic hears a loud clap, its OUT pin jumps to 3.3V and drives your Bedroom Lamp LED!",
      howTo: "Place Sound Mic, R1 (220Ω), and Bedroom Lamp LED. Power Mic VCC/GND, then wire OUT → Resistor → LED → Blue (−).",
      neededKinds: ["sound_sensor", "resistor", "led"],
      blueprintCompIds: ["mic1", "r1", "led1"],
      blueprintWireIds: ["cl_1", "cl_2", "cl_3", "cl_4", "cl_5"],
      check: (ctx) =>
        hasKindWired(ctx, "sound_sensor", 3) &&
        hasKindWired(ctx, "resistor", 2) &&
        hasKindWired(ctx, "led", 2),
    },
    {
      id: "cl-3",
      title: "3. Clap to Switch On Your Lamp!",
      why: "Clapping triggers the sound comparator HIGH so current flows through the Violet LED.",
      howTo: "Click the 👏 Clap! button above the breadboard (or double-click the Sound Mic) to light up the lamp!",
      neededKinds: [],
      blueprintCompIds: [],
      blueprintWireIds: [],
      check: (ctx) =>
        hasKindWired(ctx, "sound_sensor", 3) &&
        ctx.isSimulating &&
        hasLitKind(ctx, "led", 0.15),
    },
  ],

  "pir-spy-detector": [
    {
      id: "pr-1",
      title: "1. Add 5V Power Pack & Wire Power Rails",
      why: "Your security station starts with steady 5V power along the breadboard rails.",
      howTo: "Place 5V Power Pack and wire (+) to top red rail and (−) to bottom blue rail.",
      neededKinds: ["vsource"],
      blueprintCompIds: ["bat1"],
      blueprintWireIds: ["pr_p", "pr_n"],
      check: (ctx) => hasSourceWired(ctx),
    },
    {
      id: "pr-2",
      title: "2. Place PIR Motion Eye, Alert LED, 220Ω & Buzzer",
      why: "When warm motion crosses the PIR dome, OUT triggers both the flashing Red LED and Spy Buzzer at once!",
      howTo: "Place PIR Motion Eye, R1 (220Ω), Alert Red LED, and Spy Buzzer, then wire PIR OUT to both outputs returning to Blue (−).",
      neededKinds: ["pir_sensor", "resistor", "led", "buzzer"],
      blueprintCompIds: ["pir1", "r1", "led1", "buz1"],
      blueprintWireIds: ["pr_1", "pr_2", "pr_3", "pr_4", "pr_5", "pr_6", "pr_7"],
      check: (ctx) =>
        hasKindWired(ctx, "pir_sensor", 3) &&
        hasKindWired(ctx, "led", 2) &&
        hasKindWired(ctx, "buzzer", 2),
    },
    {
      id: "pr-3",
      title: "3. Wave Past the PIR Sensor to Fire the Alarm!",
      why: "Testing your detector verifies both visual and sound alerts activate on motion.",
      howTo: "Click 👋 Trigger Motion above the breadboard (or double-click the PIR dome) to fire the spy alarm!",
      neededKinds: [],
      blueprintCompIds: [],
      blueprintWireIds: [],
      check: (ctx) =>
        hasKindWired(ctx, "pir_sensor", 3) &&
        ctx.isSimulating &&
        hasLitKind(ctx, "led", 0.15),
    },
  ],

  "joystick-servo-arm": [
    {
      id: "js-1",
      title: "1. Add 5V Power Pack & Wire Power Rails",
      why: "Both the Thumb Joystick and Micro Servo need clean 5V power from the breadboard rails.",
      howTo: "Place 5V Power Pack and wire (+) to top red rail and (−) to bottom blue rail.",
      neededKinds: ["vsource"],
      blueprintCompIds: ["bat1"],
      blueprintWireIds: ["js_p", "js_n"],
      check: (ctx) => hasSourceWired(ctx),
    },
    {
      id: "js-2",
      title: "2. Wire Thumb Joystick & Robot Servo Arm",
      why: "Connecting Joystick VRX to Servo PWM sends your thumb angle straight to the servo motor!",
      howTo: "Place Thumb Joystick & Robot Servo Arm. Wire both VCC/GND to the rails, and connect Joystick VRX → Servo PWM.",
      neededKinds: ["joystick", "servo"],
      blueprintCompIds: ["joy1", "srv1"],
      blueprintWireIds: ["js_1", "js_2", "js_3", "js_4", "js_5"],
      check: (ctx) => hasKindWired(ctx, "joystick", 3) && hasKindWired(ctx, "servo", 3),
    },
    {
      id: "js-3",
      title: "3. Steer the Robot Arm With the Joystick!",
      why: "Moving Joystick X changes VRX voltage from 0V to 3.3V, swinging the servo arm from 0° to 180°.",
      howTo: "Drag the 🕹️ Joystick X slider above the breadboard left or right past ±30% to watch the servo arm swing!",
      neededKinds: [],
      blueprintCompIds: [],
      blueprintWireIds: [],
      check: (ctx) =>
        hasKindWired(ctx, "servo", 3) &&
        ctx.isSimulating &&
        ctx.components.some(
          (c) => c.kind === "joystick" && Math.abs(c.params?.joystickX ?? 0) >= 30
        ),
    },
  ],

  "neopixel-party-ring": [
    {
      id: "np-1",
      title: "1. Add 5V Power Pack & Wire Power Rails",
      why: "An 8-LED NeoPixel ring runs cleanly on 5V DC power.",
      howTo: "Place 5V Power Pack and wire (+) to top red rail and (−) to bottom blue rail.",
      neededKinds: ["vsource"],
      blueprintCompIds: ["bat1"],
      blueprintWireIds: ["np_p", "np_n"],
      check: (ctx) => hasSourceWired(ctx),
    },
    {
      id: "np-2",
      title: "2. Wire Party Switch & NeoPixel Ring",
      why: "Placing a switch in series lets you launch the rainbow light show whenever you want!",
      howTo: "Place Party Switch and NeoPixel Ring. Wire Red (+) → Switch → NeoPixel VCC and NeoPixel GND → Blue (−).",
      neededKinds: ["switch", "neopixel"],
      blueprintCompIds: ["sw1", "neo1"],
      blueprintWireIds: ["np_1", "np_2", "np_3"],
      check: (ctx) =>
        hasKindWired(ctx, "switch", 2) &&
        hasKindWired(ctx, "neopixel", 2) &&
        ctx.isSimulating &&
        hasLitKind(ctx, "neopixel", 0.2),
    },
  ],

  "ne555-blinker-beacon": [
    {
      id: "n5-1",
      title: "1. Add 9V Battery & Wire Power Rails",
      why: "9V batteries are super handy, but our 5V NE555 circuit will use a regulator to step 9V cleanly down to 5.0V!",
      howTo: "Place 9V Battery and wire (+) to top red rail and (−) to bottom blue rail.",
      neededKinds: ["battery_9v"],
      blueprintCompIds: ["bat1"],
      blueprintWireIds: ["n5_p", "n5_n"],
      check: (ctx) => hasSourceWired(ctx, "battery_9v"),
    },
    {
      id: "n5-2",
      title: "2. Wire 7805 5V Regulator → NE555 Timer",
      why: "The 7805 regulates 9V into rock-solid 5.0V so the NE555 Timer oscillates cleanly.",
      howTo: "Place 7805 5V Reg and NE555 Timer. Wire Red (+) → 7805 IN, 7805 OUT → NE555 VCC, and both GNDs to Blue (−).",
      neededKinds: ["reg_7805", "ic_555"],
      blueprintCompIds: ["reg1", "t555"],
      blueprintWireIds: ["n5_1", "n5_2", "n5_3", "n5_4"],
      check: (ctx) => hasKindWired(ctx, "reg_7805", 3) && hasKindWired(ctx, "ic_555", 2),
    },
    {
      id: "n5-3",
      title: "3. Connect 220Ω Resistor & Strobe LED to NE555 OUT",
      why: "NE555 OUT alternates HIGH and LOW automatically — flashing your Cyan Strobe LED with zero code!",
      howTo: "Place R1 (220Ω) and Strobe LED, and wire NE555 OUT → Resistor → LED → Blue (−) rail!",
      neededKinds: ["resistor", "led"],
      blueprintCompIds: ["r1", "led1"],
      blueprintWireIds: ["n5_5", "n5_6", "n5_7"],
      check: (ctx) =>
        hasKindWired(ctx, "ic_555", 3) &&
        hasKindWired(ctx, "resistor", 2) &&
        hasKindWired(ctx, "led", 2) &&
        ctx.isSimulating,
    },
  ],

  "secret-and-vault": [
    {
      id: "av-1",
      title: "1. Add 5V Power Pack & Wire Power Rails",
      why: "Digital logic gates use 5V as '1' (HIGH) and 0V as '0' (LOW).",
      howTo: "Place 5V Power Pack and wire (+) to top red rail and (−) to bottom blue rail.",
      neededKinds: ["vsource"],
      blueprintCompIds: ["bat1"],
      blueprintWireIds: ["av_p", "av_n"],
      check: (ctx) => hasSourceWired(ctx),
    },
    {
      id: "av-2",
      title: "2. Wire Two Key Switches into the AND Gate",
      why: "Both Key A and Key B feed separate inputs (A and B) on the 74HC08 AND Gate.",
      howTo: "Place Key A Switch, Key B Switch, and AND Gate. Wire Red (+) through each switch into inputs A and B.",
      neededKinds: ["switch", "logic_and"],
      blueprintCompIds: ["sw1", "sw2", "and1"],
      blueprintWireIds: ["av_1", "av_2", "av_3", "av_4"],
      check: (ctx) => countKind(ctx, "switch") >= 2 && hasKindWired(ctx, "logic_and", 2),
    },
    {
      id: "av-3",
      title: "3. Wire Output Y → 220Ω Resistor → Vault Open LED",
      why: "Only when BOTH Key A and Key B are ON will output Y jump to 5V and unlock your green LED!",
      howTo: "Place R1 (220Ω) and Vault Open LED, wire AND Y → Resistor → LED → Blue (−), and flip both switches ON!",
      neededKinds: ["resistor", "led"],
      blueprintCompIds: ["r1", "led1"],
      blueprintWireIds: ["av_5", "av_6", "av_7"],
      check: (ctx) =>
        hasKindWired(ctx, "logic_and", 3) &&
        ctx.isSimulating &&
        hasLitKind(ctx, "led", 0.2),
    },
  ],

  "doorbell-relay-click": [
    {
      id: "dr-1",
      title: "1. Add 5V Power Pack & Wire Power Rails",
      why: "The 5V rail powers both the electromagnetic coil side and the doorbell chime side.",
      howTo: "Place 5V Power Pack and wire (+) to top red rail and (−) to bottom blue rail.",
      neededKinds: ["vsource"],
      blueprintCompIds: ["bat1"],
      blueprintWireIds: ["dr_p", "dr_n"],
      check: (ctx) => hasSourceWired(ctx),
    },
    {
      id: "dr-2",
      title: "2. Wire Doorbell Button → 5V Relay Coil",
      why: "Pressing the button energizes COIL+ / COIL− to magnetize the relay and snap its internal switch!",
      howTo: "Place Doorbell Button and 5V SPDT Relay. Wire Red (+) → Button → COIL+ and COIL− → Blue (−).",
      neededKinds: ["button", "relay"],
      blueprintCompIds: ["btn1", "rel1"],
      blueprintWireIds: ["dr_1", "dr_2", "dr_3"],
      check: (ctx) => hasKindWired(ctx, "button", 2) && hasKindWired(ctx, "relay", 2),
    },
    {
      id: "dr-3",
      title: "3. Wire Relay COM/NO → Door Chime & Ring It!",
      why: "When the relay clicks closed, power flows from COM → NO to ring the Piezo Door Chime!",
      howTo: "Place Door Chime, wire Red (+) → COM, NO → Chime (+), Chime (−) → Blue (−), then press the 🔔 Doorbell Button!",
      neededKinds: ["buzzer"],
      blueprintCompIds: ["buz1"],
      blueprintWireIds: ["dr_4", "dr_5", "dr_6"],
      check: (ctx) =>
        hasKindWired(ctx, "relay", 4) &&
        hasKindWired(ctx, "buzzer", 2) &&
        ctx.isSimulating &&
        ctx.components.some(
          (c) => c.kind === "relay" && Boolean(ctx.telemetry.componentStats[c.id]?.relayEnergized)
        ),
    },
  ],

  "ultrasonic-parking-radar": [
    {
      id: "ur-1",
      title: "1. Add 5V Power Pack & Wire Power Rails",
      why: "Both the Ultrasonic sonar eye and the 16×2 LCD screen run on 5V.",
      howTo: "Place 5V Power Pack and wire (+) to top red rail and (−) to bottom blue rail.",
      neededKinds: ["vsource"],
      blueprintCompIds: ["bat1"],
      blueprintWireIds: ["ur_p", "ur_n"],
      check: (ctx) => hasSourceWired(ctx),
    },
    {
      id: "ur-2",
      title: "2. Wire Ultrasonic Sensor & 16×2 Radar LCD",
      why: "The Ultrasonic sensor measures distance in centimeters while the LCD displays live telemetry!",
      howTo: "Place Ultrasonic Eye and Radar LCD 16x2, wiring both VCC pins to Red (+) and GND pins to Blue (−).",
      neededKinds: ["ultrasonic", "lcd_16x2"],
      blueprintCompIds: ["us1", "lcd1"],
      blueprintWireIds: ["ur_1", "ur_2", "ur_3", "ur_4"],
      check: (ctx) => hasKindWired(ctx, "ultrasonic", 2) && hasKindWired(ctx, "lcd_16x2", 2),
    },
    {
      id: "ur-3",
      title: "3. Add Brake Alert LED & Test Distance Slider!",
      why: "Wiring the 220Ω resistor and Red LED adds a visual bumper warning when a car backs close to the wall.",
      howTo: "Place R1 (220Ω) and Brake Alert LED, wire them across the rails, then slide 📡 Wall Distance below 25 cm!",
      neededKinds: ["resistor", "led"],
      blueprintCompIds: ["r1", "led1"],
      blueprintWireIds: ["ur_5", "ur_6", "ur_7"],
      check: (ctx) =>
        hasKindWired(ctx, "ultrasonic", 2) &&
        ctx.isSimulating &&
        hasLitKind(ctx, "led", 0.2) &&
        ctx.components.some(
          (c) => c.kind === "ultrasonic" && (c.params?.distanceCm ?? 42) <= 25
        ),
    },
  ],

  "emoji-matrix-billboard": [
    {
      id: "em-1",
      title: "1. Add 4×AA Battery Pack (6V) & Wire Rails",
      why: "Four AA batteries in series give 6.0V — plenty of battery life for a bright 64-LED matrix!",
      howTo: "Place 4×AA Pack (6V) and wire (+) to top red rail and (−) to bottom blue rail.",
      neededKinds: ["battery_4aa"],
      blueprintCompIds: ["bat1"],
      blueprintWireIds: ["em_p", "em_n"],
      check: (ctx) => hasSourceWired(ctx, "battery_4aa"),
    },
    {
      id: "em-2",
      title: "2. Wire 7805 5V Regulator → 8×8 Emoji Matrix",
      why: "The 7805 regulator keeps your 8×8 LED Matrix safely at 5.0V even with fresh 6V AA cells.",
      howTo: "Place 7805 5V Reg and Emoji Matrix. Wire Red (+) → 7805 IN, 7805 OUT → Matrix VCC, and both GNDs to Blue (−).",
      neededKinds: ["reg_7805", "led_matrix"],
      blueprintCompIds: ["reg1", "mat1"],
      blueprintWireIds: ["em_1", "em_2", "em_3", "em_4"],
      check: (ctx) =>
        hasKindWired(ctx, "reg_7805", 3) &&
        hasKindWired(ctx, "led_matrix", 2) &&
        ctx.isSimulating &&
        hasLitKind(ctx, "led_matrix", 0.2),
    },
    {
      id: "em-3",
      title: "3. Connect 4-Way DIP Switch & Pick an Emoji!",
      why: "A 4-bit DIP switch lets you select between Smile, Heart, and Wave pixel patterns!",
      howTo: "Place Pattern DIP, wire SW1 → Matrix DIN, and click Smile / Heart / Wave above the breadboard!",
      neededKinds: ["dip_switch"],
      blueprintCompIds: ["dip1"],
      blueprintWireIds: ["em_5"],
      check: (ctx) =>
        hasKindWired(ctx, "led_matrix", 3) &&
        hasKindWired(ctx, "dip_switch", 1) &&
        ctx.isSimulating &&
        hasLitKind(ctx, "led_matrix", 0.2),
    },
  ],
};
