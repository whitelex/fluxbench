import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Cpu, Gauge, ShieldCheck, Zap } from "lucide-react";
import { SeoPageShell, type FaqItem } from "@/components/seo/SeoPageShell";

export const metadata: Metadata = {
  title: "Free Virtual Breadboard & Online Circuit Simulator",
  description:
    "Wire and simulate real electronic circuits on an expandable virtual breadboard in your browser. 56+ components, live electron flow, multimeter, and Kid-Safe mode.",
  keywords: [
    "virtual breadboard",
    "breadboard simulator",
    "breadboard simulator online",
    "online circuit simulator",
    "free circuit simulator",
    "online digital circuit simulator",
    "circuit builder",
  ],
  alternates: {
    canonical: "/breadboard-simulator",
  },
  openGraph: {
    title: "Virtual Breadboard & Online Circuit Simulator — FluxBench",
    description:
      "Free browser breadboard studio with 56+ components, real power rails, live current animations, digital multimeter, and 21+ hands-on labs.",
    url: "https://www.fluxbench.org/breadboard-simulator",
  },
};

const COMPONENT_GROUPS = [
  {
    title: "Power & Automotive",
    items: [
      "AA, 4×AA, CR2032 Coin, 9V & LiPo Batteries",
      "12V Car Battery (75Ah), Ignition Switch & Blade Fuses",
      "5V Solar Panel, DC-DC Buck Converter & Bench PSU",
    ],
  },
  {
    title: "Passives, Relays & Controls",
    items: [
      "Expandable Solderless Breadboard (Real Connected Strips)",
      "Resistors, Capacitors, 1F Supercapacitor & Inductors",
      "Potentiometer, Pushbutton, 4-Way DIP Switch, 5V/12V SPDT & Timed Delay Relays",
    ],
  },
  {
    title: "ICs, Logic Gates & Microcontrollers",
    items: [
      "ESP32-S3, Arduino Uno (AVR 5V) & Raspberry Pi Pico (RP2040)",
      "74HC08 AND, 74HC32 OR, 74HC04 NOT & 74HC86 XOR Logic Gates",
      "NE555 Timer, LM358 Op-Amp, L293D H-Bridge, N-Ch MOSFET, 2N2222 BJT & 7805 Reg",
    ],
  },
  {
    title: "Sensors, Displays & Outputs",
    items: [
      "LDR Light, TMP36 Temp, Ultrasonic, Soil Moisture, PIR Motion, Mic & Joystick",
      "OLED 0x3C, 16×2 LCD, 8×8 LED Matrix, 7-Segment & WS2812 NeoPixel Ring",
      "Red/Green/RGB LEDs, Piezo Buzzer, 12V Car Horn, Headlight Bulb, DC Motor & SG90 Servo",
    ],
  },
];

const FAQS: FaqItem[] = [
  {
    question: "Does FluxBench simulate real breadboard internal strip connections?",
    answer:
      "Yes. FluxBench models real solderless breadboard top/bottom power rails and vertical 5-hole terminal strips, with automatic pin snapping so components plug in just like a physical breadboard.",
  },
  {
    question: "Is FluxBench safe for beginners and students learning electronics?",
    answer:
      "Yes. You can keep Kid-Safe mode enabled for gentle guidance, or toggle Realistic Magic Smoke mode when you want to see blown fuses, overheated MOSFETs, and burned LEDs.",
  },
  {
    question: "Do I need to download software or create an account to use the breadboard?",
    answer:
      "No. FluxBench runs instantly in Chrome, Edge, Firefox, or Safari with zero downloads. An account is only needed if you want cloud saves on MongoDB Atlas or personal MCP API keys.",
  },
];

export default function BreadboardSimulatorPage() {
  return (
    <SeoPageShell
      currentPath="/breadboard-simulator"
      breadcrumbLabel="Virtual Breadboard Simulator"
      launchHref="/?view=breadboard"
      launchLabel="Open Breadboard Studio"
      faqs={FAQS}
    >
      <section className="space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-cyan-500/15 text-cyan-200 border border-cyan-400/35">
          <Cpu className="w-3.5 h-3.5" />
          <span>Free Online Circuit Simulator • 56+ Interactive Components</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white max-w-4xl leading-[1.08]">
          Free{" "}
          <span className="bg-gradient-to-r from-cyan-400 via-teal-300 to-emerald-400 bg-clip-text text-transparent">
            Virtual Breadboard
          </span>{" "}
          &amp; Online Circuit Simulator
        </h1>

        <p className="text-base sm:text-lg text-slate-300 max-w-3xl leading-relaxed">
          Snap real components onto an expandable breadboard, route color-coded jumper wires, and
          watch animated electron flow live. Built for students, makers, and electrical engineers
          who want a fast, accurate <strong>online breadboard simulator</strong> without installs.
        </p>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/?view=breadboard"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-sm sm:text-base shadow-lg shadow-cyan-500/25 transition"
          >
            <Zap className="w-4 h-4" />
            <span>Start Wiring on Breadboard</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/labs"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#161c2b] hover:bg-[#1e2639] border border-[#2c3650] text-slate-100 font-bold text-sm sm:text-base transition"
          >
            <span>Browse 21+ Guided Labs</span>
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-[#263044] bg-[#121723] p-5 space-y-2">
          <Gauge className="w-5 h-5 text-cyan-400" />
          <h2 className="font-bold text-base text-white">Handheld Multimeter &amp; Scope</h2>
          <p className="text-sm text-slate-300">
            Touch virtual red and black probes anywhere on the board to read DC voltage, current,
            and continuity, or open the 4-channel oscilloscope dock.
          </p>
        </div>
        <div className="rounded-2xl border border-[#263044] bg-[#121723] p-5 space-y-2">
          <ShieldCheck className="w-5 h-5 text-emerald-400" />
          <h2 className="font-bold text-base text-white">Kid-Safe or Magic Smoke Mode</h2>
          <p className="text-sm text-slate-300">
            Switch effortlessly between beginner-friendly guided coaching and realistic thermal
            failure physics with blown fuses and glowing overload warnings.
          </p>
        </div>
        <div className="rounded-2xl border border-[#263044] bg-[#121723] p-5 space-y-2">
          <Cpu className="w-5 h-5 text-violet-400" />
          <h2 className="font-bold text-base text-white">Analog, Digital &amp; MCU Together</h2>
          <p className="text-sm text-slate-300">
            Mix 74HC digital logic gates, NE555 timers, op-amps, and microcontrollers (ESP32,
            Arduino, Pico) on the same live breadboard canvas.
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
          56+ Built-In Breadboard Components
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {COMPONENT_GROUPS.map((group) => (
            <div
              key={group.title}
              className="rounded-2xl border border-[#263044] bg-[#121723] p-5 space-y-2.5"
            >
              <h3 className="font-bold text-base text-cyan-300">{group.title}</h3>
              <ul className="space-y-1.5 text-sm text-slate-300 list-disc list-inside">
                {group.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </SeoPageShell>
  );
}
