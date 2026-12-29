import { canAutoPlugIntoBreadboard, findPluggedBreadboardHole, getPinOffset } from "./breadboard";
import { EXTRA_ACADEMY_CURRICULUM } from "./extraAcademyCourses";
import { isBatteryOrSource, isMcuKind } from "./solver";
import type {
  CircuitComponent,
  CircuitWire,
  ComponentKind,
  EnvironmentState,
  SimTelemetry,
} from "./types";

export interface AcademyBuildStep {
  id: string;
  title: string;
  why: string;
  howTo: string;
  neededKinds: ComponentKind[];
  /** Blueprint component IDs from the preset that belong to this step (for ghost placement & optional "Help Wire This Step") */
  blueprintCompIds: string[];
  /** Blueprint wire IDs from the preset that belong to this step */
  blueprintWireIds: string[];
  check: (ctx: AcademyCheckContext) => boolean;
}

export interface AcademyCheckContext {
  components: CircuitComponent[];
  wires: CircuitWire[];
  telemetry: SimTelemetry;
  env: EnvironmentState;
  isSimulating: boolean;
  pianoPlayed: boolean;
  hottestTemp: number;
}

/** Count how many explicit wires OR breadboard auto-plugged pins a component has */
function getConnectionCount(comp: CircuitComponent, wires: CircuitWire[]): number {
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

function hasPowerWired(ctx: AcademyCheckContext): boolean {
  const sources = ctx.components.filter((c) => c.placed !== false && isBatteryOrSource(c.kind));
  return sources.some((src) => {
    const wireCount = ctx.wires.filter((w) => w.fromComp === src.id || w.toComp === src.id).length;
    return wireCount >= 2;
  });
}

function hasMcuWired(ctx: AcademyCheckContext, minWires = 1): boolean {
  const mcus = ctx.components.filter((c) => c.placed !== false && isMcuKind(c.kind));
  return mcus.some(
    (m) => ctx.wires.filter((w) => w.fromComp === m.id || w.toComp === m.id).length >= minWires
  );
}

function countKind(ctx: AcademyCheckContext, kind: ComponentKind): number {
  return ctx.components.filter((c) => c.placed !== false && c.kind === kind).length;
}

function hasKindConnected(ctx: AcademyCheckContext, kind: ComponentKind, minConn = 1): boolean {
  return ctx.components.some(
    (c) => c.placed !== false && c.kind === kind && getConnectionCount(c, ctx.wires) >= minConn
  );
}

function hasLitLed(ctx: AcademyCheckContext): boolean {
  return ctx.components.some(
    (c) =>
      c.placed !== false &&
      c.kind === "led" &&
      (ctx.telemetry.componentStats[c.id]?.litIntensity ?? 0) > 0.15
  );
}

const BASE_ACADEMY_CURRICULUM: Record<string, AcademyBuildStep[]> = {
  "traffic-light-quest": [
    {
      id: "tl-1",
      title: "1. Add & Wire the 5V Power Pack",
      why: "Every circuit needs a power source pushing electricity out of (+) and pulling it back into (−).",
      howTo:
        "Add the 5V Power Pack from the Parts Tray below. Click its red (+) terminal and connect it to the top red (+) rail, then connect blue (−) to the bottom blue (−) rail.",
      neededKinds: ["vsource"],
      blueprintCompIds: ["bat1"],
      blueprintWireIds: ["tw_bp", "tw_bn"],
      check: (ctx) => hasPowerWired(ctx),
    },
    {
      id: "tl-2",
      title: "2. Place the FluxUNO Brain & Wire Ground",
      why: "The microcontroller switches the Red, Yellow, and Green lights in sequence — it must share Ground (−) with the battery.",
      howTo:
        "Add FluxUNO 5V from the Parts Tray, then wire its GND pin to any hole on the bottom blue (−) rail.",
      neededKinds: ["arduino_uno"],
      blueprintCompIds: ["mcu1"],
      blueprintWireIds: ["tw_mg"],
      check: (ctx) => hasPowerWired(ctx) && hasMcuWired(ctx, 1),
    },
    {
      id: "tl-3",
      title: "3. Seat 3 Resistors (220Ω) & 3 Traffic LEDs",
      why: "Resistors act like traffic cops for electricity — without them, too much current would burn out your LEDs!",
      howTo:
        "Add 3 Resistors (220Ω) and 3 LEDs (Red, Yellow, Green) onto the breadboard. Drag them to tidy rows — press R if you want to rotate a part!",
      neededKinds: ["resistor", "led"],
      blueprintCompIds: ["r_red", "led_red", "r_yel", "led_yel", "r_grn", "led_grn"],
      blueprintWireIds: [],
      check: (ctx) => countKind(ctx, "resistor") >= 3 && countKind(ctx, "led") >= 3,
    },
    {
      id: "tl-4",
      title: "4. Wire the 3 Light Lanes & Run Simulation!",
      why: "Each lane needs a complete loop: MCU output pin → Resistor → LED (+) → LED (−) → bottom blue (−) rail.",
      howTo:
        "Connect RED, YEL, and GRN pins through each Resistor & LED back to the bottom blue (−) rail, then watch the lights cycle live!",
      neededKinds: [],
      blueprintCompIds: [],
      blueprintWireIds: ["tw1", "tw2", "tw3", "tw4", "tw5", "tw6", "tw7", "tw8", "tw9"],
      check: (ctx) =>
        hasPowerWired(ctx) &&
        hasMcuWired(ctx, 2) &&
        countKind(ctx, "led") >= 3 &&
        ctx.isSimulating &&
        hasLitLed(ctx),
    },
    {
      id: "tl-5",
      title: "5. Read the Arduino Traffic Light Code! 💻",
      why: "Wires connect the lights, and Arduino CODE is the brain! Inside loop(), the Arduino turns Red ON while waiting (delay), switches to Green, then Yellow—repeating forever just like a real street corner!",
      howTo:
        "Scroll down to the Interactive Code Lab and click the 🤖 Arduino C++ tab to read setup() and loop(). (Try switching to the Schematic & Code view later to edit the code yourself!)",
      neededKinds: [],
      blueprintCompIds: [],
      blueprintWireIds: [],
      check: (ctx) =>
        hasPowerWired(ctx) &&
        hasMcuWired(ctx, 2) &&
        countKind(ctx, "led") >= 3 &&
        ctx.isSimulating &&
        hasLitLed(ctx),
    },
  ],

  "laser-tripwire-quest": [
    {
      id: "lt-1",
      title: "1. Add 5V Power Pack & Wire the Breadboard Rails",
      why: "Powering the red (+) and blue (−) rails turns the whole breadboard into a tidy power strip for your alarm.",
      howTo:
        "Add the 5V Power Pack from the Parts Tray, then wire (+) to the top red rail and (−) to the bottom blue rail.",
      neededKinds: ["vsource"],
      blueprintCompIds: ["bat1"],
      blueprintWireIds: ["kw_bp", "kw_bn"],
      check: (ctx) => hasPowerWired(ctx),
    },
    {
      id: "lt-2",
      title: "2. Add FluxUNO 5V & Connect 5V + GND",
      why: "The FluxUNO brain monitors the laser sensor and decides when to fire the siren!",
      howTo:
        "Add FluxUNO 5V from the Parts Tray, then wire its 5V pin to the top red (+) rail and GND to the bottom blue (−) rail.",
      neededKinds: ["arduino_uno"],
      blueprintCompIds: ["mcu1"],
      blueprintWireIds: ["kw_mv", "kw_mg"],
      check: (ctx) => hasPowerWired(ctx) && hasMcuWired(ctx, 2),
    },
    {
      id: "lt-3",
      title: "3. Build the Laser Light Sensor (LDR + 10kΩ Resistor)",
      why: "An LDR changes resistance when light hits it. Pairing it with a 10kΩ resistor creates a voltage divider the brain can read!",
      howTo:
        "Add the Light Sensor (LDR) and a 10kΩ Resistor onto the breadboard. Wire Top Red (+) → LDR → 10kΩ Resistor → Bottom Blue (−).",
      neededKinds: ["ldr", "resistor"],
      blueprintCompIds: ["ldr1", "r_pull"],
      blueprintWireIds: ["kw1", "kw2", "kw3"],
      check: (ctx) =>
        hasKindConnected(ctx, "ldr", 2) && hasKindConnected(ctx, "resistor", 2),
    },
    {
      id: "lt-4",
      title: "4. Add & Wire the Alarm Buzzer + Red Alert LED",
      why: "Pin D8 drives both the loud Piezo Buzzer and the flashing Red LED (protected by a 220Ω resistor) when an intruder trips the beam.",
      howTo:
        "Add the Red Alarm LED, a 220Ω Resistor, and the Alarm Buzzer. Wire Pin D8 to both the LED+Resistor loop and the Buzzer, returning to the blue (−) rail.",
      neededKinds: ["led", "resistor", "buzzer"],
      blueprintCompIds: ["led_alarm", "r_led", "buz1"],
      blueprintWireIds: ["kw4", "kw5", "kw6", "kw7", "kw8"],
      check: (ctx) =>
        hasKindConnected(ctx, "buzzer", 2) &&
        hasKindConnected(ctx, "led", 2) &&
        countKind(ctx, "resistor") >= 2,
    },
    {
      id: "lt-5",
      title: "5. Test It! Slide the Intruder Hand Across the Laser",
      why: "Blocking the laser spikes the LDR resistance so FluxUNO triggers Pin D8 HIGH!",
      howTo:
        "Make sure Simulation is running, then drag the 🖐️ Intruder Hand slider past 50% to trip your alarm!",
      neededKinds: [],
      blueprintCompIds: [],
      blueprintWireIds: [],
      check: (ctx) =>
        hasPowerWired(ctx) &&
        hasKindConnected(ctx, "ldr", 2) &&
        hasKindConnected(ctx, "buzzer", 2) &&
        ctx.isSimulating &&
        (ctx.env.beamBlocked || ctx.env.beamBlockPct >= 50),
    },
  ],

  "banana-piano-quest": [
    {
      id: "bp-1",
      title: "1. Add the 3.7V LiPo Battery & Wire Power Rails",
      why: "A rechargeable LiPo battery delivers clean portable 3.7V power to the breadboard rails.",
      howTo:
        "Add LiPo Pack 3.7V from the Parts Tray. Wire its red (+) lead to the top red rail and blue (−) lead to the bottom blue rail.",
      neededKinds: ["battery_lipo"],
      blueprintCompIds: ["bat1"],
      blueprintWireIds: ["bp_p", "bp_n"],
      check: (ctx) => hasPowerWired(ctx),
    },
    {
      id: "bp-2",
      title: "2. Add Raspberry Pi Pico & Power It",
      why: "The Pi Pico detects banana touches and generates exact musical frequencies (C4, E4, G4, C5).",
      howTo:
        "Add Raspberry Pi Pico from the Parts Tray, then wire 3V3 to the top red (+) rail and GND to the bottom blue (−) rail.",
      neededKinds: ["rpi_pico"],
      blueprintCompIds: ["mcu1"],
      blueprintWireIds: ["bp_mv", "bp_mg"],
      check: (ctx) => hasPowerWired(ctx) && hasMcuWired(ctx, 2),
    },
    {
      id: "bp-3",
      title: "3. Wire the Banana Touch Switch, 220Ω Resistor & Beat LED",
      why: "Touching a fruit closes the switch loop and lights the Cyan Beat LED in time with your music!",
      howTo:
        "Add Pushbutton (Banana Keys), a 220Ω Resistor, and a Cyan LED. Wire Top Red (+) → Button → Resistor → LED → Bottom Blue (−).",
      neededKinds: ["button", "resistor", "led"],
      blueprintCompIds: ["btn1", "r_note", "led_note"],
      blueprintWireIds: ["bp1", "bp2", "bp3", "bp4"],
      check: (ctx) =>
        hasKindConnected(ctx, "button", 2) &&
        hasKindConnected(ctx, "resistor", 2) &&
        hasKindConnected(ctx, "led", 2),
    },
    {
      id: "bp-4",
      title: "4. Connect the Piezo Speaker to Pin D8",
      why: "The Piezo crystal vibrates hundreds of times per second to turn electrical pulses into musical notes.",
      howTo:
        "Add Piezo Buzzer from the Parts Tray. Wire (+) to Pi Pico's D8 pin and (−) to the bottom blue (−) rail.",
      neededKinds: ["buzzer"],
      blueprintCompIds: ["buz1"],
      blueprintWireIds: ["bp5", "bp6"],
      check: (ctx) => hasKindConnected(ctx, "buzzer", 2),
    },
    {
      id: "bp-5",
      title: "5. Play a Song on the Banana Keys!",
      why: "Turn on sound in the top bar (optional) and tap any fruit key to test your homemade instrument.",
      howTo: "Tap any of the 4 🍌 Banana Keys below the breadboard to hear real notes!",
      neededKinds: [],
      blueprintCompIds: [],
      blueprintWireIds: [],
      check: (ctx) =>
        hasPowerWired(ctx) &&
        hasKindConnected(ctx, "buzzer", 2) &&
        ctx.isSimulating &&
        ctx.pianoPlayed,
    },
  ],

  "smart-plant-mcp": [
    {
      id: "sp-1",
      title: "1. Add 3.7V LiPo Battery & Wire Power Rails",
      why: "Your automated garden runs off a rechargeable LiPo battery wired to the top (+) and bottom (−) rails.",
      howTo:
        "Add LiPo Pack 3.7V from the Parts Tray and connect (+) to the top red rail and (−) to the bottom blue rail.",
      neededKinds: ["battery_lipo"],
      blueprintCompIds: ["bat1"],
      blueprintWireIds: ["pw_bp", "pw_bn"],
      check: (ctx) => hasPowerWired(ctx),
    },
    {
      id: "sp-2",
      title: "2. Add ESP32-S3 & Soil Moisture Probe",
      why: "Wet soil conducts electricity better than dry soil, letting the ESP32 measure when the plant is thirsty!",
      howTo:
        "Add ESP32-S3 MCU and Soil Moisture Probe. Wire both to the top red (+) rail and bottom blue (−) rail.",
      neededKinds: ["mcu", "moisture"],
      blueprintCompIds: ["mcu1", "probe1"],
      blueprintWireIds: ["pw0", "pw9", "pw1", "pw2"],
      check: (ctx) => hasMcuWired(ctx, 2) && hasKindConnected(ctx, "moisture", 2),
    },
    {
      id: "sp-3",
      title: "3. Connect the OLED Status Screen",
      why: "The OLED displays live soil moisture and voltage so you can inspect your plant at a glance.",
      howTo:
        "Add OLED 0x3C from the Parts Tray, then wire VCC to the top red (+) rail and GND to the bottom blue (−) rail.",
      neededKinds: ["oled"],
      blueprintCompIds: ["oled1"],
      blueprintWireIds: ["pw3", "pw4"],
      check: (ctx) => hasKindConnected(ctx, "oled", 2),
    },
    {
      id: "sp-4",
      title: "4. Add MOSFET Driver & Water Pump Motor",
      why: "Motors need way more current than an MCU pin can supply! A MOSFET acts like a super-strong electronic switch controlled by Pin D8.",
      howTo:
        "Add MOSFET N-Ch and DC Motor (Water Pump). Wire D8 → Gate (G), Red (+) → Pump (+) → Pump (−) → Drain (D), and Source (S) → Blue (−).",
      neededKinds: ["mosfet", "motor"],
      blueprintCompIds: ["q1", "pump1"],
      blueprintWireIds: ["pw5", "pw6", "pw7", "pw8"],
      check: (ctx) => hasKindConnected(ctx, "mosfet", 2) && hasKindConnected(ctx, "motor", 2),
    },
    {
      id: "sp-5",
      title: "5. Water the Plant Past 55% Moisture!",
      why: "Once the soil is wet enough, the ESP32 switches MOSFET Q1 OFF so you never over-water.",
      howTo: "Drag the 💧 Water Plant slider above 55% to complete the smart irrigation test!",
      neededKinds: [],
      blueprintCompIds: [],
      blueprintWireIds: [],
      check: (ctx) =>
        hasPowerWired(ctx) &&
        hasKindConnected(ctx, "motor", 2) &&
        hasKindConnected(ctx, "moisture", 2) &&
        ctx.isSimulating &&
        ctx.env.soilMoisturePct >= 55,
    },
  ],

  "buck-thermal-lab": [
    {
      id: "th-1",
      title: "1. Add the 12V Bench PSU & Wire Power Rails",
      why: "Motors and power stages run at higher voltages (12V), where heat becomes a real engineering challenge!",
      howTo:
        "Add Bench PSU (12V) from the Parts Tray and connect (+) to the top red rail and (−) to the bottom blue rail.",
      neededKinds: ["vsource"],
      blueprintCompIds: ["psu1"],
      blueprintWireIds: ["bw_p", "bw_n"],
      check: (ctx) => hasPowerWired(ctx),
    },
    {
      id: "th-2",
      title: "2. Add Gate Resistor, Bulk Capacitor & MOSFET Q1",
      why: "The bulk capacitor smooths power spikes while MOSFET Q1 switches heavy motor current.",
      howTo:
        "Add a 100Ω Resistor, 100µF Capacitor, and MOSFET N-Ch. Wire (+) → R_gate → Gate (G), (+) → Drain (D), and Capacitor across (+) and (−) rails.",
      neededKinds: ["resistor", "capacitor", "mosfet"],
      blueprintCompIds: ["r_gate", "c_bulk", "q1"],
      blueprintWireIds: ["bw1", "bw2", "bw3", "bw8", "bw9"],
      check: (ctx) =>
        hasKindConnected(ctx, "mosfet", 2) &&
        hasKindConnected(ctx, "resistor", 2) &&
        hasKindConnected(ctx, "capacitor", 2),
    },
    {
      id: "th-3",
      title: "3. Wire Inductor (47µH), DC Motor & 10Ω Sense Resistor",
      why: "Current flows from MOSFET Source → Inductor → DC Motor → Sense Resistor → Blue (−) rail, heating up Q1!",
      howTo:
        "Add Inductor (47µH), DC Motor, and a 10Ω Resistor. Wire them in series from Q1 Source (S) back to the bottom blue (−) rail.",
      neededKinds: ["inductor", "motor", "resistor"],
      blueprintCompIds: ["l1", "m1", "r_sense"],
      blueprintWireIds: ["bw4", "bw5", "bw6", "bw7"],
      check: (ctx) =>
        hasKindConnected(ctx, "inductor", 2) &&
        hasKindConnected(ctx, "motor", 2) &&
        countKind(ctx, "resistor") >= 2 &&
        ctx.telemetry.totalCurrentA > 0.05,
    },
    {
      id: "th-4",
      title: "4. Cool MOSFET Q1 Below 70°C!",
      why: "Heat grows with the square of current (P = I² × R). Lowering voltage cuts current and brings Q1 back to safe temperature!",
      howTo:
        "Watch the thermal heatmap glow, then lower the ⚡ PSU slider to 6V or below until Q1 cools under 70°C!",
      neededKinds: [],
      blueprintCompIds: [],
      blueprintWireIds: [],
      check: (ctx) =>
        hasKindConnected(ctx, "mosfet", 2) &&
        hasKindConnected(ctx, "motor", 2) &&
        ctx.isSimulating &&
        ctx.telemetry.supplyVoltageV <= 7.0 &&
        ctx.hottestTemp < 70,
    },
  ],

  "esp32-pwm-workbench": [
    {
      id: "ep-1",
      title: "1. Add 3.7V LiPo Battery & Wire Power Rails",
      why: "First, feed clean 3.7V power onto the top red (+) rail and ground onto the bottom blue (−) rail.",
      howTo:
        "Add LiPo Pack 3.7V from the Parts Tray, then wire (+) to the top red rail and (−) to the bottom blue rail.",
      neededKinds: ["battery_lipo"],
      blueprintCompIds: ["bat1"],
      blueprintWireIds: ["w_bat_p", "w_bat_n"],
      check: (ctx) => hasPowerWired(ctx),
    },
    {
      id: "ep-2",
      title: "2. Place ESP32-S3 MCU & Connect 3V3 + GND",
      why: "The ESP32-S3 reads the dimmer knob and outputs a fast PWM signal to smoothly control brightness.",
      howTo:
        "Add ESP32-S3 MCU from the Parts Tray and connect 3V3 to the top red (+) rail and GND to the bottom blue (−) rail.",
      neededKinds: ["mcu"],
      blueprintCompIds: ["mcu1"],
      blueprintWireIds: ["w_mcu_v", "w_mcu_g"],
      check: (ctx) => hasPowerWired(ctx) && hasMcuWired(ctx, 2),
    },
    {
      id: "ep-3",
      title: "3. Build the Dimmer Knob & RC Smoothing Filter",
      why: "The Potentiometer adjusts voltage, and the 10µF Capacitor smooths noisy ripples into a steady analog signal.",
      howTo:
        "Add a Potentiometer (10kΩ) and Capacitor (10µF). Wire Pot outer pins to (+) & (−), and connect Wiper (W) → Capacitor (+) → Blue (−).",
      neededKinds: ["potentiometer", "capacitor"],
      blueprintCompIds: ["pot1", "c1"],
      blueprintWireIds: ["w10", "w11", "w12", "w13"],
      check: (ctx) =>
        hasKindConnected(ctx, "potentiometer", 2) && hasKindConnected(ctx, "capacitor", 2),
    },
    {
      id: "ep-4",
      title: "4. Add LEDs, 220Ω Resistors, MOSFET & OLED Scope",
      why: "Now connect your indicator LEDs and live I2C OLED display so you can see the PWM wave in action!",
      howTo:
        "Add Resistor(s), LED(s), MOSFET Q1, and OLED 0x3C. Wire them between the red (+) rail, PWM/Q1, and blue (−) rail so at least one LED lights up!",
      neededKinds: ["resistor", "led", "mosfet", "oled"],
      blueprintCompIds: ["r1", "led1", "r2", "led2", "q1", "oled1"],
      blueprintWireIds: ["w1", "w2", "w3", "w4", "w5", "w5b", "w6", "w7", "w8", "w9"],
      check: (ctx) =>
        hasPowerWired(ctx) &&
        hasKindConnected(ctx, "oled", 2) &&
        countKind(ctx, "resistor") >= 1 &&
        ctx.isSimulating &&
        hasLitLed(ctx),
    },
  ],
};

export const ACADEMY_CURRICULUM: Record<string, AcademyBuildStep[]> = {
  ...BASE_ACADEMY_CURRICULUM,
  ...EXTRA_ACADEMY_CURRICULUM,
};
