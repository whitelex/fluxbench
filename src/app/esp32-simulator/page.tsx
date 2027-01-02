import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Code2, Cpu, Layers, Zap } from "lucide-react";
import { SeoPageShell, type FaqItem } from "@/components/seo/SeoPageShell";

export const metadata: Metadata = {
  title: "Free Online ESP32, Arduino Uno & Raspberry Pi Pico Simulator",
  description:
    "Simulate ESP32-S3, Arduino Uno, and Raspberry Pi Pico circuits online with live C++ and MicroPython code, I2C OLED, NeoPixel, sensors, MOSFETs, and SPICE physics.",
  keywords: [
    "esp32 simulator",
    "wokwi esp32",
    "esp32 simulator online",
    "arduino simulator online",
    "raspberry pi pico simulator",
    "micropython circuit simulator",
  ],
  alternates: {
    canonical: "/esp32-simulator",
  },
  openGraph: {
    title: "Online ESP32, Arduino & Raspberry Pi Pico Simulator — FluxBench",
    description:
      "Wire ESP32-S3, Arduino Uno, and RP2040 Pico boards with real analog/SPICE components, OLEDs, NeoPixels, sensors, and live C++/MicroPython code in your browser.",
    url: "https://www.fluxbench.org/esp32-simulator",
  },
};

const BOARDS = [
  {
    name: "ESP32-S3 MCU",
    voltage: "3.3V Logic • PWM / ADC / I2C",
    desc: "Build IoT controllers, PWM MOSFET dimmers, and I2C OLED dashboards with live MicroPython or Arduino C++ firmware plus oscilloscope waveform probing.",
    href: "/?view=breadboard&preset=esp32-pwm-workbench",
    cta: "Load ESP32-S3 PWM Workbench",
  },
  {
    name: "Arduino Uno (AVR 5V)",
    voltage: "5.0V Logic • A0 / D8 / PWM / I2C",
    desc: "Ideal for beginners and makers — includes guided Arduino coding labs for LED blink, button if/else logic, PWM breathing LEDs, traffic lights, and radar sensors.",
    href: "/?view=breadboard&preset=arduino-blink-led",
    cta: "Load Arduino Coding Lab #1",
  },
  {
    name: "Raspberry Pi Pico (RP2040)",
    voltage: "3.3V Logic • VBUS / GP0 / GP2 / ADC0",
    desc: "Prototype MicroPython sensor rigs, NeoPixel rings, servo arms, and OLED displays alongside real analog MOSFET, relay, and power-rail physics.",
    href: "/?view=breadboard&preset=smart-plant-mcp",
    cta: "Open Smart Sensor Rig",
  },
];

const FAQS: FaqItem[] = [
  {
    question: "How is FluxBench different from Wokwi for ESP32 and Arduino simulation?",
    answer:
      "While digital-only simulators focus primarily on logic pins, FluxBench pairs ESP32-S3, Arduino Uno, and Raspberry Pi Pico with a live Modified Nodal Analysis (MNA) analog physics solver, thermal heatmaps, 4-channel oscilloscope, AC Bode plots, 3D PCB preview, and a live MCP server for Claude and Cursor.",
  },
  {
    question: "Which programming languages are supported in FluxBench?",
    answer:
      "FluxBench includes both an Arduino C++ and a MicroPython firmware editor inside the Schematic & Code tab so you can test pin states, PWM duty cycles, sensor thresholds, and display output live.",
  },
  {
    question: "Can Claude or Cursor write both the ESP32 wiring and firmware?",
    answer:
      "Yes. Using FluxBench's MCP server (/mcp), your AI agent can generate the breadboard netlist, attach Arduino C++ or MicroPython firmware, run SPICE safety checks on the MOSFET/LED stages, and save the full project to your account.",
  },
];

export default function Esp32SimulatorPage() {
  return (
    <SeoPageShell
      currentPath="/esp32-simulator"
      breadcrumbLabel="ESP32 & Arduino Simulator"
      launchHref="/?view=breadboard&preset=esp32-pwm-workbench"
      launchLabel="Launch ESP32 Workbench"
      faqs={FAQS}
    >
      <section className="space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-sky-500/15 text-sky-200 border border-sky-400/35">
          <Cpu className="w-3.5 h-3.5" />
          <span>ESP32-S3 • Arduino Uno • Raspberry Pi Pico • C++ &amp; MicroPython</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white max-w-4xl leading-[1.08]">
          Online{" "}
          <span className="bg-gradient-to-r from-sky-400 via-cyan-300 to-emerald-400 bg-clip-text text-transparent">
            ESP32, Arduino &amp; Pi Pico
          </span>{" "}
          Simulator with Real Analog Physics
        </h1>

        <p className="text-base sm:text-lg text-slate-300 max-w-3xl leading-relaxed">
          Simulate embedded firmware alongside real analog power stages. Wire an{" "}
          <strong>ESP32-S3</strong>, <strong>Arduino Uno</strong>, or{" "}
          <strong>Raspberry Pi Pico</strong> to MOSFETs, RC filters, I2C OLED displays, NeoPixel
          rings, and sensors — with live C++/MicroPython execution and MNA/SPICE verification in
          your browser.
        </p>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/?view=breadboard&preset=esp32-pwm-workbench"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-sm sm:text-base shadow-lg shadow-sky-500/25 transition"
          >
            <Zap className="w-4 h-4" />
            <span>Open ESP32-S3 PWM &amp; OLED Demo</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/labs"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#161c2b] hover:bg-[#1e2639] border border-[#2c3650] text-slate-100 font-bold text-sm sm:text-base transition"
          >
            <Code2 className="w-4 h-4 text-cyan-300" />
            <span>Explore Arduino &amp; Sensor Labs</span>
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {BOARDS.map((board) => (
          <div
            key={board.name}
            className="rounded-2xl border border-[#263044] bg-[#121723] p-6 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              <div className="text-xs font-mono text-sky-300">{board.voltage}</div>
              <h2 className="text-xl font-extrabold text-white">{board.name}</h2>
              <p className="text-sm text-slate-300 leading-relaxed">{board.desc}</p>
            </div>
            <Link
              href={board.href}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-cyan-300 hover:text-cyan-200 transition"
            >
              <span>{board.cta}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-[#263044] bg-[#121723] p-6 sm:p-8 space-y-3">
        <div className="flex items-center gap-2 text-emerald-300 text-xs font-mono font-bold uppercase">
          <Layers className="w-4 h-4" />
          <span>Mixed-Signal Hardware + Code</span>
        </div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-white">
          Test PWM, Sensors &amp; Power Drivers Before Soldering
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed max-w-3xl">
          Connect Ultrasonic distance sensors, PIR motion detectors, LDR light sensors, soil
          moisture probes, 2-axis joysticks, 4×4 keypads, SG90 micro servos, 16×2 LCDs, and 0x3C
          OLED screens — and watch real voltage drops, MOSFET gate drive, and PWM waveforms on the
          built-in 4-channel oscilloscope.
        </p>
      </section>
    </SeoPageShell>
  );
}
