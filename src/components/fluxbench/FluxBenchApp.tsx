"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  BookOpen,
  Bot,
  Box,
  ChevronDown,
  Cloud,
  Cpu,
  Download,
  Eraser,
  Flame,
  FolderOpen,
  Gauge,
  GraduationCap,
  HelpCircle,
  Home,
  LogIn,
  LogOut,
  Maximize2,
  Minimize2,
  Moon,
  Pause,
  Pencil,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Save,
  ShieldCheck,
  SkipForward,
  Sparkles,
  Sun,
  Trash2,
  Type,
  Undo2,
  User as UserIcon,
  Volume2,
  VolumeX,
  Waypoints,
  Wrench,
  Zap,
} from "lucide-react";
import { playCarHorn, playRelayClick, playSirenPulse } from "@/lib/sim/audio";
import { canAutoPlugIntoBreadboard, snapComponentToBreadboard } from "@/lib/sim/breadboard";
import { evaluateFirmwareCode } from "@/lib/sim/codeRunner";
import { COMPONENT_KNOWLEDGE, type GuideChapterId } from "@/lib/sim/knowledge";
import { CIRCUIT_PRESETS } from "@/lib/sim/presets";
import { isBatteryOrSource, runCircuitSimulation } from "@/lib/sim/solver";
import type {
  AppMode,
  CanvasDrawing,
  CanvasLabel,
  CircuitComponent,
  CircuitWire,
  ComponentKind,
  EnvironmentState,
} from "@/lib/sim/types";
import { AnalysisLabView } from "./AnalysisLabView";
import { AuthModal, type AuthUser } from "./AuthModal";
import { BreadboardCanvas } from "./BreadboardCanvas";
import { BuildAlongCoach } from "./BuildAlongCoach";
import { ComponentThumbnail } from "./ComponentThumbnail";
import { InteractiveGuideModal } from "./InteractiveGuideModal";
import { KidsAcademyView } from "./KidsAcademyView";
import { McpStudioView } from "./McpStudioView";
import { MultimeterPanel } from "./MultimeterPanel";
import { OscilloscopeDock } from "./OscilloscopeDock";
import { PcbSandboxView } from "./PcbSandboxView";
import {
  SavedSimulationsModal,
  type SavedSimulationItem,
} from "./SavedSimulationsModal";
import { SchematicCodeView } from "./SchematicCodeView";
import { ThemeOnboardingModal } from "./ThemeOnboardingModal";
import { WelcomeHomeView } from "./WelcomeHomeView";

type PaletteCategory = "All" | "Power" | "Passives" | "ICs" | "Sensors" | "Outputs";

interface PaletteItem {
  kind: ComponentKind;
  category: Exclude<PaletteCategory, "All">;
  label: string;
  defaultVal: number;
  unit: string;
  pins: string[];
  badge: string;
  params?: CircuitComponent["params"];
}

const PALETTE_ITEMS: PaletteItem[] = [
  // Power & Batteries
  { kind: "battery_aa", category: "Power", label: "AA Battery", defaultVal: 1.5, unit: "V", pins: ["+", "-"], badge: "1.5V", params: { capacityMah: 2400, internalEsr: 0.25 } },
  { kind: "battery_4aa", category: "Power", label: "4×AA Battery Pack", defaultVal: 6.0, unit: "V", pins: ["+", "-"], badge: "6.0V", params: { capacityMah: 2400, internalEsr: 0.8 } },
  { kind: "battery_coin", category: "Power", label: "CR2032 Coin", defaultVal: 3.0, unit: "V", pins: ["+", "-"], badge: "3.0V", params: { capacityMah: 225, internalEsr: 15 } },
  { kind: "battery_lipo", category: "Power", label: "LiPo Pack", defaultVal: 3.7, unit: "V", pins: ["+", "-"], badge: "3.7V", params: { capacityMah: 2000, internalEsr: 0.09 } },
  { kind: "battery_9v", category: "Power", label: "9V Battery", defaultVal: 9.0, unit: "V", pins: ["+", "-"], badge: "9.0V", params: { capacityMah: 550, internalEsr: 1.5 } },
  { kind: "battery_car", category: "Power", label: "12V Car Battery", defaultVal: 12.6, unit: "V", pins: ["+", "-"], badge: "12V 75Ah", params: { capacityMah: 75000, internalEsr: 0.015 } },
  { kind: "ignition_switch", category: "Power", label: "Ignition Switch", defaultVal: 12, unit: "V", pins: ["BAT", "ACC", "RUN", "START"], badge: "KEY SW", params: { ignitionPos: "OFF" } },
  { kind: "blade_fuse", category: "Power", label: "Blade Fuse (ATO)", defaultVal: 3, unit: "A", pins: ["IN", "OUT"], badge: "1–20A", params: { fuseBlown: false } },
  { kind: "fuse_box", category: "Power", label: "Automotive Fuse Box", defaultVal: 12, unit: "V", pins: ["BATT+", "IGN+", "F1", "F2", "F3", "GND"], badge: "F1–F3", params: { fuseBlown: false } },
  { kind: "relay_12v_spdt", category: "Passives", label: "12V SPDT Relay", defaultVal: 12, unit: "V", pins: ["86", "85", "30", "87a", "87"], badge: "30/87a", params: { weldedContact: false, coilSuppressed: true } },
  { kind: "oneshot_timer", category: "Passives", label: "One-Shot Timer T1", defaultVal: 60, unit: "s", pins: ["V+", "GND", "TRIG", "COM", "NO"], badge: "1-SHOT", params: { standbyMa: 5, delaySec: 60, pulseActive: false, heldLockout: false, manualTrigger: false } },
  { kind: "dual_door_sensor", category: "Sensors", label: "Dual Door Sensor", defaultVal: 0, unit: "Ω", pins: ["A1", "A2", "B1", "B2"], badge: "REED A+B", params: { doorOpen: false } },
  { kind: "led_12v", category: "Outputs", label: "12V Panel LED", defaultVal: 12, unit: "V", pins: ["+", "-"], badge: "12V LED", params: { ledColor: "rose" } },
  { kind: "solar_panel", category: "Power", label: "Solar Panel 5V", defaultVal: 5.5, unit: "V", pins: ["+", "-"], badge: "SOLAR", params: { internalEsr: 8 } },
  { kind: "buck_converter", category: "Power", label: "DC-DC Buck", defaultVal: 5.0, unit: "V", pins: ["IN+", "GND", "OUT+"], badge: "12→5V" },
  { kind: "vsource", category: "Power", label: "Bench PSU", defaultVal: 5.0, unit: "V", pins: ["+", "-"], badge: "5-20V", params: { currentLimitA: 2.0 } },
  { kind: "fuse", category: "Power", label: "Glass Fuse 500mA", defaultVal: 0.5, unit: "A", pins: ["A", "B"], badge: "500mA", params: { fuseBlown: false } },
  { kind: "ground", category: "Power", label: "Ground (GND)", defaultVal: 0, unit: "V", pins: ["GND"], badge: "0V" },

  // Passives & Controls
  { kind: "breadboard", category: "Passives", label: "Breadboard", defaultVal: 22, unit: "cols", pins: ["RAIL_TOP_POS@0"], badge: "BOARD" },
  { kind: "resistor", category: "Passives", label: "Resistor", defaultVal: 330, unit: "Ω", pins: ["A", "B"], badge: "330Ω" },
  { kind: "capacitor", category: "Passives", label: "Capacitor", defaultVal: 10, unit: "µF", pins: ["+", "-"], badge: "10µF" },
  { kind: "supercapacitor", category: "Passives", label: "1F Supercapacitor", defaultVal: 5.0, unit: "V", pins: ["+", "-"], badge: "1.0F", params: { chargePct: 0 } },
  { kind: "inductor", category: "Passives", label: "Inductor", defaultVal: 47, unit: "µH", pins: ["A", "B"], badge: "47µH" },
  { kind: "potentiometer", category: "Passives", label: "Potentiometer", defaultVal: 10000, unit: "Ω", pins: ["1", "W", "3"], badge: "10kΩ", params: { wiperPct: 50 } },
  { kind: "switch", category: "Passives", label: "Slide Switch", defaultVal: 0, unit: "Ω", pins: ["A", "B"], badge: "ON/OFF", params: { closed: true } },
  { kind: "dip_switch", category: "Passives", label: "4-Way DIP Switch", defaultVal: 5, unit: "V", pins: ["SW1", "SW2", "SW3", "SW4"], badge: "4-BIT", params: { dipBits: [true, false, true, false] } },
  { kind: "button", category: "Passives", label: "Pushbutton", defaultVal: 0, unit: "Ω", pins: ["A", "B"], badge: "TACT", params: { pressed: false } },
  { kind: "relay", category: "Passives", label: "5V SPDT Relay", defaultVal: 5.0, unit: "V", pins: ["COIL+", "COIL-", "COM", "NO"], badge: "RELAY" },
  { kind: "delay_timer", category: "Passives", label: "Timed Delay Relay", defaultVal: 3.0, unit: "s", pins: ["IN+", "GND", "COM", "NO"], badge: "TIMER", params: { delaySec: 3.0, delayMode: "on_delay", triggerStartSec: null, manualTrigger: false } },

  // Semiconductors & ICs
  { kind: "diode", category: "ICs", label: "Diode 1N4148", defaultVal: 0.7, unit: "V", pins: ["A", "K"], badge: "0.7V" },
  { kind: "zener", category: "ICs", label: "Zener 5.1V", defaultVal: 5.1, unit: "V", pins: ["A", "K"], badge: "5.1V" },
  { kind: "mosfet", category: "ICs", label: "MOSFET N-Ch", defaultVal: 40, unit: "V", pins: ["G", "D", "S"], badge: "POWER", params: { rdsOn: 0.45, maxPowerW: 1.8, rThetaJa: 36 } },
  { kind: "bjt", category: "ICs", label: "NPN 2N2222", defaultVal: 40, unit: "V", pins: ["B", "C", "E"], badge: "BJT" },
  { kind: "reg_7805", category: "ICs", label: "7805 5V Reg", defaultVal: 5.0, unit: "V", pins: ["IN", "GND", "OUT"], badge: "5V REG" },
  { kind: "opamp", category: "ICs", label: "Op-Amp LM358", defaultVal: 5, unit: "V", pins: ["IN+", "IN-", "OUT"], badge: "ANALOG" },
  { kind: "ic_555", category: "ICs", label: "NE555 Timer", defaultVal: 2, unit: "Hz", pins: ["VCC", "GND", "OUT"], badge: "555 IC" },
  { kind: "ic_l293d", category: "ICs", label: "L293D H-Bridge", defaultVal: 9, unit: "V", pins: ["IN1", "GND", "OUT1", "OUT2"], badge: "MOTOR IC" },
  { kind: "logic_and", category: "ICs", label: "AND Gate", defaultVal: 5, unit: "V", pins: ["A", "B", "Y"], badge: "74HC08" },
  { kind: "logic_or", category: "ICs", label: "OR Gate", defaultVal: 5, unit: "V", pins: ["A", "B", "Y"], badge: "74HC32" },
  { kind: "logic_not", category: "ICs", label: "NOT Inverter", defaultVal: 5, unit: "V", pins: ["A", "Y"], badge: "74HC04" },
  { kind: "logic_xor", category: "ICs", label: "XOR Gate", defaultVal: 5, unit: "V", pins: ["A", "B", "Y"], badge: "74HC86" },
  { kind: "rpi_pico", category: "ICs", label: "Raspberry Pi Pico", defaultVal: 3.3, unit: "V", pins: ["3V3", "VBUS", "GP0", "GP2", "ADC0", "GND", "PWM", "D8", "SDA", "SCL"], badge: "RP2040", params: { pwmDuty: 62, pwmFreqHz: 1000 } },
  { kind: "arduino_uno", category: "ICs", label: "Arduino Uno", defaultVal: 5.0, unit: "V", pins: ["5V", "3V3", "A0", "GND", "PWM", "D8", "SDA", "SCL"], badge: "AVR 5V", params: { pwmDuty: 50, pwmFreqHz: 980 } },
  { kind: "mcu", category: "ICs", label: "ESP32-S3 MCU", defaultVal: 3.3, unit: "V", pins: ["3V3", "5V", "ADC0", "GND", "PWM", "D8", "SDA", "SCL"], badge: "ESP32", params: { pwmDuty: 62, pwmFreqHz: 1000 } },

  // Sensors & Inputs
  { kind: "ldr", category: "Sensors", label: "Light LDR", defaultVal: 1000, unit: "Ω", pins: ["A", "B"], badge: "LUX" },
  { kind: "temp_sensor", category: "Sensors", label: "Temp TMP36", defaultVal: 25, unit: "°C", pins: ["VCC", "OUT", "GND"], badge: "TEMP" },
  { kind: "ultrasonic", category: "Sensors", label: "Ultrasonic", defaultVal: 42, unit: "cm", pins: ["VCC", "ECHO", "GND"], badge: "DIST", params: { distanceCm: 42 } },
  { kind: "moisture", category: "Sensors", label: "Soil Moisture", defaultVal: 32, unit: "%", pins: ["VCC", "SIG"], badge: "SOIL" },
  { kind: "pir_sensor", category: "Sensors", label: "PIR Motion", defaultVal: 5, unit: "V", pins: ["VCC", "OUT", "GND"], badge: "MOTION", params: { motionDetected: false } },
  { kind: "sound_sensor", category: "Sensors", label: "Sound Mic", defaultVal: 5, unit: "V", pins: ["VCC", "OUT", "GND"], badge: "AUDIO", params: { soundClap: false } },
  { kind: "joystick", category: "Sensors", label: "2-Axis Joystick", defaultVal: 5, unit: "V", pins: ["VCC", "VRX", "GND"], badge: "X/Y", params: { joystickX: 0, joystickY: 0 } },
  { kind: "keypad", category: "Sensors", label: "4×4 Keypad", defaultVal: 5, unit: "V", pins: ["R1", "R2", "C1", "C2"], badge: "KEYS", params: { lastKey: "" } },

  // Outputs & Displays
  { kind: "led", category: "Outputs", label: "Red LED", defaultVal: 2.0, unit: "V", pins: ["+", "-"], badge: "LED", params: { ledColor: "rose", forwardV: 2.0 } },
  { kind: "led", category: "Outputs", label: "Green LED", defaultVal: 2.0, unit: "V", pins: ["+", "-"], badge: "LED", params: { ledColor: "emerald", forwardV: 2.0 } },
  { kind: "rgb_led", category: "Outputs", label: "RGB LED", defaultVal: 2.2, unit: "V", pins: ["R", "G", "B", "GND"], badge: "RGB" },
  { kind: "neopixel", category: "Outputs", label: "NeoPixel Ring", defaultVal: 5, unit: "V", pins: ["VCC", "DIN", "GND"], badge: "WS2812" },
  { kind: "buzzer", category: "Outputs", label: "Piezo Buzzer", defaultVal: 5, unit: "V", pins: ["+", "-"], badge: "AUDIO" },
  { kind: "car_horn", category: "Outputs", label: "12V Car Horn", defaultVal: 12, unit: "V", pins: ["+", "-"], badge: "HONK!" },
  { kind: "incandescent_lamp", category: "Outputs", label: "12V Headlight Bulb", defaultVal: 12, unit: "V", pins: ["A", "B"], badge: "12V BULB" },
  { kind: "motor", category: "Outputs", label: "DC Motor", defaultVal: 12, unit: "V", pins: ["+", "-"], badge: "MECH" },
  { kind: "servo", category: "Outputs", label: "Micro Servo", defaultVal: 5, unit: "V", pins: ["VCC", "PWM", "GND"], badge: "SG90" },
  { kind: "oled", category: "Outputs", label: "OLED 0x3C", defaultVal: 3.3, unit: "V", pins: ["VCC", "GND", "SDA"], badge: "I2C" },
  { kind: "lcd_16x2", category: "Outputs", label: "16×2 LCD", defaultVal: 5, unit: "V", pins: ["VCC", "GND", "SDA"], badge: "LCD", params: { lcdText: "FLUXBENCH 16x2" } },
  { kind: "led_matrix", category: "Outputs", label: "8×8 LED Matrix", defaultVal: 5, unit: "V", pins: ["VCC", "DIN", "GND"], badge: "MATRIX", params: { matrixPattern: "smile" } },
  { kind: "seven_seg", category: "Outputs", label: "7-Segment", defaultVal: 5, unit: "V", pins: ["+", "-"], badge: "DISP" },
];

const WIRE_COLORS = [
  { name: "Cyan", hex: "#22d3ee" },
  { name: "Red (+V)", hex: "#ef4444" },
  { name: "Ground", hex: "#475569" },
  { name: "Amber", hex: "#f59e0b" },
  { name: "Emerald", hex: "#10b981" },
  { name: "Violet", hex: "#8b5cf6" },
];

interface HistorySnapshot {
  components: CircuitComponent[];
  wires: CircuitWire[];
}

export function FluxBenchApp() {
  const [showHome, setShowHome] = useState(true);
  const [mode, setMode] = useState<AppMode>("breadboard");
  const [uiMode, setUiMode] = useState<"simple" | "pro">("simple");
  const [fileMenuOpen, setFileMenuOpen] = useState(false);
  const [examplesMenuOpen, setExamplesMenuOpen] = useState(false);
  const [paletteExpanded, setPaletteExpanded] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [presetId, setPresetId] = useState<string>("coin-flashlight-quest");

  const activeProject = useMemo(
    () => CIRCUIT_PRESETS.find((p) => p.id === presetId) ?? CIRCUIT_PRESETS[0],
    [presetId]
  );

  const [components, setComponents] = useState<CircuitComponent[]>(activeProject.components);
  const [wires, setWires] = useState<CircuitWire[]>(activeProject.wires);
  const [drawings, setDrawings] = useState<CanvasDrawing[]>(activeProject.drawings ?? []);
  const [labels, setLabels] = useState<CanvasLabel[]>(activeProject.labels ?? []);
  const [drawMode, setDrawMode] = useState(false);
  const [labelMode, setLabelMode] = useState(false);
  const [firmwareCpp, setFirmwareCpp] = useState<string>(activeProject.firmwareCpp);
  const [firmwarePython, setFirmwarePython] = useState<string>(activeProject.firmwarePython);
  const [activeLang, setActiveLang] = useState<"cpp" | "python">("cpp");

  const [past, setPast] = useState<HistorySnapshot[]>([]);
  const [future, setFuture] = useState<HistorySnapshot[]>([]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);
  const [wireMode, setWireMode] = useState(false);
  const [orthogonalWires, setOrthogonalWires] = useState(false);
  const [breadboardCols, setBreadboardCols] = useState(22);
  const [activeWireColor, setActiveWireColor] = useState<string>("#22d3ee");
  const [paletteSearch, setPaletteSearch] = useState("");
  const [paletteCat, setPaletteCat] = useState<PaletteCategory>("All");
  const [bottomDockTab, setBottomDockTab] = useState<"components" | "scope">("components");
  const [toast, setToast] = useState<string | null>(null);

  // Virtual Handheld Digital Multimeter & Interactive Build-Along Coach
  const [showMultimeter, setShowMultimeter] = useState(false);
  const [probes, setProbes] = useState<{
    red: { x: number; y: number };
    black: { x: number; y: number };
  }>({ red: { x: 249, y: 80 }, black: { x: 249, y: 94 } });
  const [showBuildAlong, setShowBuildAlong] = useState(false);
  const prevRelayStateRef = useRef<Record<string, boolean>>({});

  // Dark / Light Theme State (synced to localStorage + MongoDB for signed-in users)
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [themeOnboardingOpen, setThemeOnboardingOpen] = useState(false);

  // Cloud Auth & MongoDB Saved Simulations
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<"login" | "register">("login");
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [savedModalOpen, setSavedModalOpen] = useState(false);
  const [activeSimId, setActiveSimId] = useState<string | null>(null);
  const [activeSimName, setActiveSimName] = useState<string>("");

  const applyTheme = useCallback((next: "dark" | "light") => {
    setTheme(next);
    if (typeof document !== "undefined") {
      document.documentElement.dataset.theme = next;
    }
    try {
      window.localStorage.setItem("fluxbench_theme", next);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const verified = params.get("verified");
      const urlResetToken = params.get("resetToken");
      if (urlResetToken) {
        setResetToken(urlResetToken);
        setAuthModalOpen(true);
        window.history.replaceState({}, "", window.location.pathname);
      } else if (verified === "1") {
        setToast("Email confirmed! Welcome to FluxBench — you're signed in!");
        window.setTimeout(() => setToast(null), 5000);
        window.history.replaceState({}, "", window.location.pathname);
      } else if (verified === "expired") {
        setToast("Confirmation link expired or invalid. Sign in to resend a fresh link.");
        window.setTimeout(() => setToast(null), 5500);
        window.history.replaceState({}, "", window.location.pathname);
      } else if (verified === "error") {
        setToast("Could not confirm email right now. Please try again.");
        window.setTimeout(() => setToast(null), 5000);
        window.history.replaceState({}, "", window.location.pathname);
      }
      const view = params.get("view");
      if (
        view === "breadboard" ||
        view === "schematic" ||
        view === "analysis" ||
        view === "pcb3d" ||
        view === "mcp" ||
        view === "academy"
      ) {
        setMode(view);
        setShowHome(false);
        if (view === "analysis" || view === "pcb3d") {
          setUiMode("pro");
        }
      } else if (view === "home") {
        setShowHome(true);
      }
      const stored = window.localStorage.getItem("fluxbench_theme");
      if (stored === "light" || stored === "dark") {
        applyTheme(stored);
      } else {
        document.documentElement.dataset.theme = "dark";
      }
      const storedUi = window.localStorage.getItem("fluxbench_ui_mode");
      if (storedUi === "pro" || storedUi === "simple") {
        setUiMode(storedUi);
      }
    } catch {
      document.documentElement.dataset.theme = "dark";
    }
  }, [applyTheme]);

  const handleToggleTheme = useCallback(async () => {
    const next: "dark" | "light" = theme === "dark" ? "light" : "dark";
    applyTheme(next);
    if (authUser) {
      setAuthUser((prev) => (prev ? { ...prev, themePreference: next } : prev));
      fetch("/api/auth/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ themePreference: next }),
      }).catch(() => {});
    }
  }, [theme, applyTheme, authUser]);

  const handleAuthSuccess = useCallback(
    (user: AuthUser) => {
      setAuthUser(user);
      if (user.themePreference === "dark" || user.themePreference === "light") {
        applyTheme(user.themePreference);
      } else {
        // First sign-in! Ask the user to pick their default theme
        setThemeOnboardingOpen(true);
      }
    },
    [applyTheme]
  );

  const handleSaveDefaultTheme = useCallback(
    async (chosen: "dark" | "light") => {
      applyTheme(chosen);
      try {
        const res = await fetch("/api/auth/preferences", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ themePreference: chosen }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.user) setAuthUser(data.user);
        } else {
          setAuthUser((prev) => (prev ? { ...prev, themePreference: chosen } : prev));
        }
      } catch {
        setAuthUser((prev) => (prev ? { ...prev, themePreference: chosen } : prev));
      } finally {
        setThemeOnboardingOpen(false);
      }
    },
    [applyTheme]
  );

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.user) {
          handleAuthSuccess(data.user);
        }
      })
      .catch(() => {});
  }, [handleAuthSuccess]);

  // Interactive Beginner Guide Modal (with ElevenLabs voiceover)
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideChapter, setGuideChapter] = useState<GuideChapterId>("breadboard");
  const [guideFocusKind, setGuideFocusKind] = useState<ComponentKind | null>(null);

  const openGuide = (chapter: GuideChapterId = "breadboard", focusKind: ComponentKind | null = null) => {
    setGuideChapter(chapter);
    setGuideFocusKind(focusKind);
    setGuideOpen(true);
  };

  const openComponentGuide = (kind: ComponentKind) => {
    const info = COMPONENT_KNOWLEDGE[kind];
    openGuide(info?.guideChapter ?? "breadboard", kind);
  };

  const [isSimulating, setIsSimulating] = useState(true);
  const [simSpeed, setSimSpeed] = useState(1.0);
  const [simClockSec, setSimClockSec] = useState(0);
  const [showCurrentFlow, setShowCurrentFlow] = useState(true);
  const [showThermal, setShowThermal] = useState(false);
  const [showVoltages, setShowVoltages] = useState(false);
  const [showProbes, setShowProbes] = useState(true);

  const [env, setEnv] = useState<EnvironmentState>({
    ambientTempC: 25.0,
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
  });

  const [aiSnapshot, setAiSnapshot] = useState<{
    components: CircuitComponent[];
    wires: CircuitWire[];
    firmwareCpp: string;
  } | null>(null);

  const flashToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2500);
  }, []);

  const pushHistory = useCallback(() => {
    setPast((prev) => [...prev.slice(-24), { components, wires }]);
    setFuture([]);
  }, [components, wires]);

  const handleUndo = useCallback(() => {
    setPast((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setFuture((f) => [{ components, wires }, ...f.slice(0, 24)]);
      setComponents(last.components);
      setWires(last.wires);
      flashToast("Undid last edit");
      return prev.slice(0, -1);
    });
  }, [components, wires, flashToast]);

  const handleRedo = useCallback(() => {
    setFuture((prev) => {
      if (prev.length === 0) return prev;
      const next = prev[0];
      setPast((p) => [...p.slice(-24), { components, wires }]);
      setComponents(next.components);
      setWires(next.wires);
      flashToast("Redid edit");
      return prev.slice(1);
    });
  }, [components, wires, flashToast]);

  const handleClearBoard = useCallback(() => {
    if (components.length === 0 && wires.length === 0) return;
    pushHistory();
    setComponents([]);
    setWires([]);
    setDrawings([]);
    setLabels([]);
    setSelectedId(null);
    setSelectedWireId(null);
    setAiSnapshot(null);
    flashToast("Board cleared — press Ctrl+Z anytime to undo");
  }, [components.length, wires.length, pushHistory, flashToast]);

  const startBlankQuest = useCallback((newId: string) => {
    const next = CIRCUIT_PRESETS.find((p) => p.id === newId);
    if (!next) return;
    setPresetId(newId);
    const usesBreadboard =
      newId === "breadboard-basics-quest" ||
      next.wires.some((w) => w.fromComp === "__breadboard__" || w.toComp === "__breadboard__");
    setComponents(
      usesBreadboard
        ? [
            {
              id: "breadboard_1",
              kind: "breadboard",
              label: "Breadboard",
              x: 340,
              y: 196,
              schX: 340,
              schY: 196,
              value: 22,
              unit: "cols",
              pins: ["RAIL_TOP_POS@0"],
            },
          ]
        : []
    );
    setWires([]);
    setDrawings(next.drawings ? next.drawings.map((d) => ({ ...d, points: d.points.map((p) => ({ ...p })) })) : []);
    setLabels(next.labels ? next.labels.map((l) => ({ ...l })) : []);
    setFirmwareCpp(next.firmwareCpp);
    setFirmwarePython(next.firmwarePython);
    setSelectedId(null);
    setSelectedWireId(null);
    setAiSnapshot(null);
    setActiveSimId(null);
    setActiveSimName("");
    setPast([]);
    setFuture([]);
    setIsSimulating(true);
    setEnv((e) => ({
      ...e,
      beamBlocked: false,
      beamBlockPct: 0,
      activePianoKey: null,
      trafficPhase: "GREEN",
      soilMoisturePct: 32,
      realisticFailures: false,
    }));
  }, []);

  const handleAddBlueprintComponent = useCallback(
    (bp: CircuitComponent) => {
      if (bp.kind === "breadboard") {
        const existingBb = components.find((c) => c.kind === "breadboard");
        if (existingBb) {
          setSelectedId(existingBb.id);
          setSelectedWireId(null);
          flashToast("Breadboard is already on the canvas — click its border to select or remove.");
          return;
        }
      }
      pushHistory();
      const exists = components.some((c) => c.id === bp.id);
      const id = exists ? `${bp.id}_${Date.now().toString().slice(-3)}` : bp.id;
      const offsetX = exists ? 30 : 0;
      const offsetY = exists ? 20 : 0;
      const draft: CircuitComponent = {
        ...bp,
        id,
        x: bp.x + offsetX,
        y: bp.y + offsetY,
        placed: true,
        optionalDropZone: false,
        params: bp.params ? { ...bp.params } : undefined,
      };
      const snapped = canAutoPlugIntoBreadboard(draft.kind)
        ? snapComponentToBreadboard(draft, draft.x, draft.y)
        : { x: draft.x, y: draft.y };
      const added: CircuitComponent = { ...draft, x: snapped.x, y: snapped.y };
      setComponents((prev) => [...prev, added]);
      setSelectedId(added.id);
      setSelectedWireId(null);
      flashToast(`Placed ${bp.label} — drag to move or click pins to wire!`);
    },
    [components, pushHistory, flashToast]
  );

  const handleApplyStepHelper = useCallback(
    (compsToAdd: CircuitComponent[], wiresToAdd: CircuitWire[]) => {
      pushHistory();
      if (compsToAdd.length > 0) {
        setComponents((prev) => [...prev, ...compsToAdd]);
      }
      if (wiresToAdd.length > 0) {
        setWires((prev) => [...prev, ...wiresToAdd]);
      }
      flashToast("Guided Coach placed & wired this step for you!");
    },
    [pushHistory, flashToast]
  );

  const selectPreset = useCallback((newId: string) => {
    const next = CIRCUIT_PRESETS.find((p) => p.id === newId);
    if (!next) return;
    setPresetId(newId);
    setComponents(
      next.components.map((c) => ({ ...c, params: c.params ? { ...c.params } : undefined }))
    );
    setWires(next.wires.map((w) => ({ ...w })));
    setDrawings(next.drawings ? next.drawings.map((d) => ({ ...d, points: d.points.map((p) => ({ ...p })) })) : []);
    setLabels(next.labels ? next.labels.map((l) => ({ ...l })) : []);
    setFirmwareCpp(next.firmwareCpp);
    setFirmwarePython(next.firmwarePython);
    setSelectedId(null);
    setSelectedWireId(null);
    setAiSnapshot(null);
    setActiveSimId(null);
    setActiveSimName("");
    setPast([]);
    setFuture([]);
    setEnv((e) => ({
      ...e,
      beamBlocked: false,
      beamBlockPct: 0,
      activePianoKey: null,
      trafficPhase: "GREEN",
    }));
  }, []);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlPreset = params.get("preset");
      if (urlPreset) {
        selectPreset(urlPreset);
      }
    } catch {
      // ignore URL parse errors
    }
  }, [selectPreset]);

  useEffect(() => {
    if (!isSimulating) return;
    const id = window.setInterval(() => {
      setSimClockSec((prev) => prev + 0.04 * simSpeed);
    }, 45);
    return () => window.clearInterval(id);
  }, [isSimulating, simSpeed]);

  const codeOverrides = useMemo(
    () =>
      evaluateFirmwareCode(
        activeLang === "cpp" ? firmwareCpp : firmwarePython,
        activeLang,
        env
      ),
    [activeLang, firmwareCpp, firmwarePython, env]
  );

  useEffect(() => {
    if (!isSimulating || presetId !== "traffic-light-quest") return;
    const phases: ("GREEN" | "YELLOW" | "RED")[] = ["GREEN", "YELLOW", "RED"];
    let idx = 0;
    const intervalMs = codeOverrides.delayMsOverride ?? 1800;
    const id = window.setInterval(() => {
      idx = (idx + 1) % phases.length;
      setEnv((e) => ({ ...e, trafficPhase: phases[idx] }));
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [isSimulating, presetId, codeOverrides.delayMsOverride]);

  const telemetry = useMemo(
    () => runCircuitSimulation(components, wires, env, simClockSec, codeOverrides, breadboardCols),
    [components, wires, env, simClockSec, codeOverrides, breadboardCols]
  );

  // Audible Mechanical Relay Click whenever a relay OR timed delay relay changes energized state!
  useEffect(() => {
    for (const c of components) {
      if (c.kind !== "relay" && c.kind !== "delay_timer") continue;
      const energized = Boolean(telemetry.componentStats[c.id]?.relayEnergized);
      const prev = prevRelayStateRef.current[c.id];
      if (prev !== undefined && prev !== energized && env.soundEnabled && isSimulating) {
        playRelayClick();
      }
      prevRelayStateRef.current[c.id] = energized;
    }
  }, [components, telemetry.componentStats, env.soundEnabled, isSimulating]);

  // Timed Delay Relay auto-start/reset tracking & Supercapacitor live charge/discharge
  useEffect(() => {
    if (!isSimulating) return;
    let needsUpdate = false;
    const updates = new Map<string, Partial<NonNullable<CircuitComponent["params"]>>>();

    for (const c of components) {
      const st = telemetry.componentStats[c.id];
      if (c.kind === "delay_timer" && st) {
        const inV = st.nodeVPos - st.nodeVNeg;
        const triggered = inV >= 2.4 || Boolean(c.params?.manualTrigger);
        const curStart = c.params?.triggerStartSec;
        if (triggered && (curStart === null || curStart === undefined)) {
          updates.set(c.id, { triggerStartSec: simClockSec });
          needsUpdate = true;
        } else if (!triggered && curStart !== null && curStart !== undefined) {
          updates.set(c.id, { triggerStartSec: null });
          needsUpdate = true;
        }
      } else if (c.kind === "supercapacitor" && st) {
        const curPct = c.params?.chargePct ?? 0;
        const targetV = Math.min(5.5, c.value || 5.0);
        const vAcross = st.voltageDrop;
        let nextPct = curPct;
        if (vAcross > 0.6 && vAcross > (curPct / 100) * targetV + 0.15) {
          nextPct = Math.min(100, curPct + 2.5);
        } else if (curPct > 0 && st.currentA > 0.002 && vAcross < (curPct / 100) * targetV) {
          nextPct = Math.max(0, curPct - 1.2);
        }
        if (Math.abs(nextPct - curPct) >= 0.5) {
          updates.set(c.id, { chargePct: Number(nextPct.toFixed(1)) });
          needsUpdate = true;
        }
      }
    }

    if (needsUpdate) {
      setComponents((prev) =>
        prev.map((c) => {
          const patch = updates.get(c.id);
          return patch ? { ...c, params: { ...c.params, ...patch } } : c;
        })
      );
    }
  }, [simClockSec, isSimulating, components, telemetry.componentStats]);

  // Audible 12V Dual-Tone Car Horn when energized
  const anyHornActive = useMemo(
    () => components.some((c) => c.kind === "car_horn" && telemetry.componentStats[c.id]?.hornActive),
    [components, telemetry.componentStats]
  );

  useEffect(() => {
    if (!env.soundEnabled || !isSimulating || !anyHornActive) return;
    playCarHorn(380);
    const id = window.setInterval(() => {
      playCarHorn(380);
    }, 750);
    return () => window.clearInterval(id);
  }, [env.soundEnabled, isSimulating, anyHornActive]);

  useEffect(() => {
    if (!env.soundEnabled || !isSimulating || telemetry.buzzerActiveHz <= 0) return;
    if (env.activePianoKey !== null) return;
    playSirenPulse();
    const id = window.setInterval(() => {
      playSirenPulse();
    }, 650);
    return () => window.clearInterval(id);
  }, [env.soundEnabled, isSimulating, telemetry.buzzerActiveHz, env.activePianoKey]);

  const handleRotateSelected = useCallback(() => {
    if (!selectedId) return;
    pushHistory();
    setComponents((prev) =>
      prev.map((c) => {
        if (c.id !== selectedId) return c;
        const nextRot = (((c.rotation ?? 0) + 90) % 360) as 0 | 90 | 180 | 270;
        const rotated: CircuitComponent = { ...c, rotation: nextRot };
        const snapped = canAutoPlugIntoBreadboard(rotated.kind)
          ? snapComponentToBreadboard(rotated, rotated.x, rotated.y, breadboardCols)
          : { x: rotated.x, y: rotated.y };
        return { ...rotated, x: snapped.x, y: snapped.y };
      })
    );
    flashToast("Rotated component 90°");
  }, [selectedId, pushHistory, flashToast]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT")) {
        return;
      }
      if (e.key === " ") {
        e.preventDefault();
        setIsSimulating((s) => !s);
      } else if (e.key.toLowerCase() === "r" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        handleRotateSelected();
      } else if (e.key.toLowerCase() === "w" && !e.ctrlKey && !e.metaKey) {
        setWireMode((w) => !w);
      } else if (e.key === "Escape") {
        setSelectedId(null);
        setSelectedWireId(null);
        setWireMode(false);
        setGuideOpen(false);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        handleRedo();
      } else if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedId) {
          pushHistory();
          setComponents((prev) => prev.filter((c) => c.id !== selectedId));
          setWires((prev) => prev.filter((w) => w.fromComp !== selectedId && w.toComp !== selectedId));
          setSelectedId(null);
        } else if (selectedWireId) {
          pushHistory();
          setWires((prev) => prev.filter((w) => w.id !== selectedWireId));
          setSelectedWireId(null);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedId, selectedWireId, handleUndo, handleRedo, handleRotateSelected, pushHistory]);

  const selectedComp = useMemo(
    () => components.find((c) => c.id === selectedId) ?? null,
    [components, selectedId]
  );

  const selectedWire = useMemo(
    () => wires.find((w) => w.id === selectedWireId) ?? null,
    [wires, selectedWireId]
  );

  const mcuComp = useMemo(
    () => components.find((c) => c.kind === "mcu" || c.kind === "rpi_pico" || c.kind === "arduino_uno"),
    [components]
  );
  const vsourceComp = useMemo(
    () => components.find((c) => isBatteryOrSource(c.kind)),
    [components]
  );

  const handleAddComponent = (item: PaletteItem) => {
    if (item.kind === "breadboard") {
      const existing = components.find((c) => c.kind === "breadboard");
      if (existing) {
        setSelectedId(existing.id);
        setSelectedWireId(null);
        flashToast("Breadboard is already on the canvas — click its border to select or delete.");
        return;
      }
      pushHistory();
      const bbComp: CircuitComponent = {
        id: "breadboard_1",
        kind: "breadboard",
        label: "Breadboard",
        x: 340,
        y: 196,
        schX: 340,
        schY: 196,
        value: breadboardCols,
        unit: "cols",
        pins: ["RAIL_TOP_POS@0"],
      };
      setComponents((prev) => [bbComp, ...prev]);
      setSelectedId(bbComp.id);
      setSelectedWireId(null);
      flashToast("Added Breadboard — click its border anytime to remove it.");
      return;
    }
    pushHistory();
    const id = `${item.kind}_${Date.now().toString().slice(-3)}`;
    const idx = components.length;
    const col = idx % 5;
    const row = Math.floor(idx / 5) % 3;
    const isExternalSource = isBatteryOrSource(item.kind) && item.kind !== "battery_coin";
    const isDevBoard =
      item.kind === "mcu" || item.kind === "rpi_pico" || item.kind === "arduino_uno";
    const rawX = isExternalSource ? 68 : isDevBoard ? 685 : 200 + col * 100;
    const rawY = isExternalSource ? 210 : isDevBoard ? 195 : 132 + row * 64;

    const draftComp: CircuitComponent = {
      id,
      kind: item.kind,
      label:
        item.kind === "ground"
          ? "GND"
          : item.unit && item.defaultVal > 0
          ? `${item.label} (${item.defaultVal}${item.unit})`
          : item.label,
      x: rawX,
      y: rawY,
      schX: 130 + col * 110,
      schY: 110 + row * 90,
      value: item.defaultVal,
      unit: item.unit,
      pins: item.pins,
      params: item.params ? { ...item.params } : undefined,
    };
    const snapped = canAutoPlugIntoBreadboard(draftComp.kind)
      ? snapComponentToBreadboard(draftComp, draftComp.x, draftComp.y)
      : { x: draftComp.x, y: draftComp.y };
    const newComp: CircuitComponent = { ...draftComp, x: snapped.x, y: snapped.y };

    setComponents((prev) => [...prev, newComp]);
    setSelectedId(id);
    setSelectedWireId(null);
    flashToast(`Added ${item.label}`);
  };

  const handleConnectPins = (
    from: { compId: string; pin: string },
    to: { compId: string; pin: string },
    waypoints?: { x: number; y: number }[]
  ) => {
    pushHistory();
    const newWire: CircuitWire = {
      id: `w_${Date.now().toString().slice(-4)}`,
      fromComp: from.compId,
      fromPin: from.pin,
      toComp: to.compId,
      toPin: to.pin,
      color: activeWireColor,
      waypoints,
    };
    setWires((prev) => [...prev, newWire]);
    flashToast(`Wired ${from.compId}:${from.pin} → ${to.compId}:${to.pin}`);
  };

  const handleMoveComponent = (id: string, x: number, y: number) => {
    setComponents((prev) => prev.map((c) => (c.id === id ? { ...c, x, y } : c)));
  };

  const handleToggleInteractive = (id: string) => {
    setComponents((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        if (c.kind === "switch") {
          const nextClosed = c.params?.closed === false;
          flashToast(`${c.label}: ${nextClosed ? "ON (Closed)" : "OFF (Open)"}`);
          return { ...c, params: { ...c.params, closed: nextClosed } };
        }
        if (c.kind === "button") {
          const nextPressed = !c.params?.pressed;
          return { ...c, params: { ...c.params, pressed: nextPressed } };
        }
        if (c.kind === "fuse" || c.kind === "blade_fuse" || c.kind === "fuse_box") {
          flashToast(`${c.label}: Fuse Replaced (Intact)`);
          return { ...c, params: { ...c.params, fuseBlown: false } };
        }
        if (c.kind === "dual_door_sensor") {
          const nextOpen = !c.params?.doorOpen;
          flashToast(`Cargo Door: ${nextOpen ? "OPEN (A+B CLOSED)" : "CLOSED"}`);
          return { ...c, params: { ...c.params, doorOpen: nextOpen } };
        }
        if (c.kind === "ignition_switch") {
          const order = ["OFF", "ACC", "RUN", "START"] as const;
          const curIdx = order.indexOf(c.params?.ignitionPos ?? "OFF");
          const nextPos = order[(curIdx + 1) % order.length];
          flashToast(`Ignition Key: ${nextPos}`);
          return { ...c, params: { ...c.params, ignitionPos: nextPos } };
        }
        if (c.kind === "relay_12v_spdt") {
          const nextWelded = !c.params?.weldedContact;
          flashToast(`${c.label}: ${nextWelded ? "FAULT — 30-87a WELDED" : "Normal SPDT operation"}`);
          return { ...c, params: { ...c.params, weldedContact: nextWelded } };
        }
        if (c.kind === "oneshot_timer") {
          const nextPulse = !c.params?.pulseActive;
          flashToast(`${c.label}: ${nextPulse ? "One-Shot 60s Pulse ACTIVE" : "Timer Reset / Ready"}`);
          return { ...c, params: { ...c.params, pulseActive: nextPulse, heldLockout: false } };
        }
        if (c.kind === "pir_sensor") {
          const next = !c.params?.motionDetected;
          flashToast(`PIR Motion: ${next ? "DETECTED!" : "Clear"}`);
          return { ...c, params: { ...c.params, motionDetected: next } };
        }
        if (c.kind === "sound_sensor") {
          const next = !c.params?.soundClap;
          flashToast(`Sound Mic: ${next ? "CLAP TRIGGERED!" : "Quiet"}`);
          return { ...c, params: { ...c.params, soundClap: next } };
        }
        if (c.kind === "delay_timer") {
          const nextTrig = !c.params?.manualTrigger;
          flashToast(
            nextTrig
              ? `Timed Delay: Triggered (${(c.params?.delaySec ?? 3).toFixed(1)}s countdown started!)`
              : "Timed Delay: Trigger Reset"
          );
          return {
            ...c,
            params: {
              ...c.params,
              manualTrigger: nextTrig,
              triggerStartSec: nextTrig ? simClockSec : null,
            },
          };
        }
        if (c.kind === "dip_switch") {
          const cur = c.params?.dipBits ?? [true, false, true, false];
          const val =
            ((cur[0] ? 8 : 0) + (cur[1] ? 4 : 0) + (cur[2] ? 2 : 0) + (cur[3] ? 1 : 0) + 1) % 16;
          const nextBits: [boolean, boolean, boolean, boolean] = [
            Boolean(val & 8),
            Boolean(val & 4),
            Boolean(val & 2),
            Boolean(val & 1),
          ];
          return { ...c, params: { ...c.params, dipBits: nextBits } };
        }
        return c;
      })
    );
  };

  const handleAutoFixFault = () => {
    const issue = telemetry.drcIssues[0];
    if (!issue) return;
    pushHistory();

    // 1. If a fuse tripped, replace fuse and raise series resistance or lower supply
    const blownFuse = components.find(
      (c) => c.kind === "fuse" && (c.params?.fuseBlown || telemetry.componentStats[c.id]?.fuseTripped)
    );
    if (blownFuse) {
      setComponents((prev) =>
        prev.map((c) => {
          if (c.id === blownFuse.id) return { ...c, params: { ...c.params, fuseBlown: false } };
          if (c.kind === "resistor" && c.value < 220) return { ...c, value: 330, label: "R (330Ω)" };
          if (isBatteryOrSource(c.kind) && c.value > 5) return { ...c, value: 5 };
          return c;
        })
      );
      flashToast("Auto-Fix: Replaced blown fuse & limited circuit current to safe levels!");
      return;
    }

    // 2. If any resistor is too small (< 330Ω) while an LED or part is smoking/warning, raise it
    const smallRes = components.find((c) => c.kind === "resistor" && c.value < 330);
    if (smallRes) {
      setComponents((prev) =>
        prev.map((c) =>
          c.id === smallRes.id ? { ...c, value: 330, label: "R (330Ω)" } : c
        )
      );
      flashToast(`Auto-Fix: Increased ${smallRes.label} to 330Ω to protect your LED!`);
      return;
    }

    // 3. If a power supply or battery is driving too much voltage/heat, safely reduce voltage
    const hotSource = components.find((c) => isBatteryOrSource(c.kind) && c.value > 5);
    if (hotSource) {
      setComponents((prev) =>
        prev.map((c) =>
          c.id === hotSource.id ? { ...c, value: Math.max(3.3, Number((c.value * 0.65).toFixed(1))) } : c
        )
      );
      flashToast(`Auto-Fix: Lowered ${hotSource.label} voltage to keep components within Thermal SOA!`);
      return;
    }

    // 4. Fallback: lower MOSFET PWM duty or raise ambient cooling
    if (mcuComp) {
      handleUpdateCompParam(mcuComp.id, { pwmDuty: 35 });
      flashToast("Auto-Fix: Reduced PWM duty cycle to 35% to cool down the power stage!");
      return;
    }

    setEnv((e) => ({ ...e, realisticFailures: false }));
    flashToast("Switched to Kid-Safe Mode to prevent overcurrent damage.");
  };

  const handleDeleteSelected = () => {
    if (selectedId) {
      const target = components.find((c) => c.id === selectedId);
      pushHistory();
      setComponents((prev) => prev.filter((c) => c.id !== selectedId));
      setWires((prev) =>
        prev.filter((w) => {
          if (w.fromComp === selectedId || w.toComp === selectedId) return false;
          if (target?.kind === "breadboard" && (w.fromComp === "__breadboard__" || w.toComp === "__breadboard__")) {
            return false;
          }
          return true;
        })
      );
      setSelectedId(null);
    } else if (selectedWireId) {
      pushHistory();
      setWires((prev) => prev.filter((w) => w.id !== selectedWireId));
      setSelectedWireId(null);
    }
  };

  const handleUpdateCompValue = (compId: string, value: number) => {
    setComponents((prev) =>
      prev.map((c) =>
        c.id === compId
          ? {
              ...c,
              value,
              label:
                c.kind === "resistor"
                  ? `R (${value}Ω)`
                  : c.kind === "capacitor"
                  ? `C (${value}µF)`
                  : c.label,
            }
          : c
      )
    );
  };

  const handleUpdateCompParam = (
    compId: string,
    patch: Partial<NonNullable<CircuitComponent["params"]>>
  ) => {
    setComponents((prev) =>
      prev.map((c) => (c.id === compId ? { ...c, params: { ...c.params, ...patch } } : c))
    );
  };

  const handleExportProjectJson = () => {
    const payload = {
      app: "FluxBench v2.0",
      name: activeSimName || activeProject.name,
      components,
      wires,
      drawings,
      labels,
      firmwareCpp,
      firmwarePython,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeProject.id}.fluxbench.json`;
    a.click();
    URL.revokeObjectURL(url);
    flashToast("Exported circuit JSON");
  };

  const handleImportProjectJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!Array.isArray(parsed?.components) || !Array.isArray(parsed?.wires)) {
        flashToast("Invalid FluxBench JSON file");
        return;
      }
      pushHistory();
      setComponents(parsed.components);
      setWires(parsed.wires);
      if (Array.isArray(parsed.drawings)) setDrawings(parsed.drawings);
      if (Array.isArray(parsed.labels)) setLabels(parsed.labels);
      if (typeof parsed.firmwareCpp === "string") setFirmwareCpp(parsed.firmwareCpp);
      if (typeof parsed.firmwarePython === "string") setFirmwarePython(parsed.firmwarePython);
      if (typeof parsed.name === "string" && parsed.name.trim()) setActiveSimName(parsed.name.trim());
      setShowHome(false);
      setMode("breadboard");
      setSelectedId(null);
      setSelectedWireId(null);
      flashToast(`Opened ${file.name}`);
    } catch {
      flashToast("Could not read JSON file");
    }
  };

  const toggleUiMode = (next: "simple" | "pro") => {
    setUiMode(next);
    try {
      window.localStorage.setItem("fluxbench_ui_mode", next);
    } catch {
      // ignore storage errors
    }
    if (next === "simple" && (mode === "analysis" || mode === "pcb3d")) {
      setMode("breadboard");
    }
    if (next === "simple" && bottomDockTab === "scope") {
      setBottomDockTab("components");
    }
  };

  const handlePlaceDropZone = (compId: string) => {
    pushHistory();
    setComponents((prev) => prev.map((c) => (c.id === compId ? { ...c, placed: true } : c)));
    setIsSimulating(true);
    flashToast("Component snapped into Row 14!");
  };

  const handleApplyAiPatch = (
    addedComponents: CircuitComponent[],
    addedWires: CircuitWire[],
    snippet: string
  ) => {
    if (!aiSnapshot) {
      setAiSnapshot({ components, wires, firmwareCpp });
    }
    setComponents((prev) => [...prev, ...addedComponents]);
    setWires((prev) => [...prev, ...addedWires]);
    if (snippet) setFirmwareCpp((prev) => prev + snippet);
  };

  const handleAcceptAiDiff = () => {
    setComponents((prev) => prev.map((c) => ({ ...c, highlightedByAi: false })));
    setWires((prev) => prev.map((w) => ({ ...w, highlightedByAi: false })));
    setAiSnapshot(null);
    flashToast("Accepted AI prototype");
  };

  const handleRevertAiDiff = () => {
    if (!aiSnapshot) return;
    setComponents(aiSnapshot.components);
    setWires(aiSnapshot.wires);
    setFirmwareCpp(aiSnapshot.firmwareCpp);
    setAiSnapshot(null);
    flashToast("Reverted AI prototype");
  };

  const handleSignOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    setAuthUser(null);
    setActiveSimId(null);
    setActiveSimName("");
    flashToast("Signed out");
  };

  const handleLoadSavedSimulation = (sim: SavedSimulationItem) => {
    pushHistory();
    if (sim.presetId && CIRCUIT_PRESETS.some((p) => p.id === sim.presetId)) {
      setPresetId(sim.presetId);
    }
    setComponents(sim.components ?? []);
    setWires(sim.wires ?? []);
    if (sim.firmwareCpp) setFirmwareCpp(sim.firmwareCpp);
    if (sim.firmwarePython) setFirmwarePython(sim.firmwarePython);
    if (sim.env) {
      setEnv((prev) => ({ ...prev, ...sim.env }));
    }
    if (sim.mode) setMode(sim.mode);
    setActiveSimId(sim.id);
    setActiveSimName(sim.name);
    setSelectedId(null);
    setSelectedWireId(null);
    setAiSnapshot(null);
    flashToast(`Loaded "${sim.name}" from MongoDB`);
  };

  const isKidsSurface = mode === "academy";
  const isLightMode = theme === "light";
  const isBrightHeader = isKidsSurface || isLightMode;
  const filteredPalette = PALETTE_ITEMS.filter((p) => {
    const catMatch = paletteCat === "All" || p.category === paletteCat;
    const textMatch =
      p.label.toLowerCase().includes(paletteSearch.toLowerCase()) ||
      p.badge.toLowerCase().includes(paletteSearch.toLowerCase());
    return catMatch && textMatch;
  });

  const selectedCompInfo = selectedComp ? COMPONENT_KNOWLEDGE[selectedComp.kind] : null;

  return (
    <div
      className={`min-h-screen transition-colors ${
        isKidsSurface ? "bg-slate-50 text-slate-900" : "bg-[#0f1117] text-slate-100"
      }`}
    >
      {/* Interactive Beginner Guide Modal (with ElevenLabs Voiceovers) */}
      <InteractiveGuideModal
        open={guideOpen}
        initialChapter={guideChapter}
        focusComponentKind={guideFocusKind}
        onClose={() => setGuideOpen(false)}
      />

      {/* User Authentication Modal (Sign In / Create Account) */}
      <AuthModal
        open={authModalOpen}
        initialTab={authModalTab}
        resetToken={resetToken}
        onClearResetToken={() => setResetToken(null)}
        onClose={() => {
          setAuthModalOpen(false);
          setResetToken(null);
        }}
        onAuthenticated={(user) => {
          handleAuthSuccess(user);
          flashToast(`Welcome, ${user.name}!`);
        }}
      />

      {/* First-Sign-In Default Theme Picker Modal */}
      <ThemeOnboardingModal
        open={themeOnboardingOpen && Boolean(authUser)}
        userName={authUser?.name ?? "Maker"}
        currentTheme={theme}
        onSelectTheme={async (chosen) => {
          await handleSaveDefaultTheme(chosen);
          flashToast(`Default theme saved: ${chosen === "dark" ? "Dark Studio" : "Light Lab"}`);
        }}
      />

      {/* MongoDB Cloud Simulations Library Modal */}
      <SavedSimulationsModal
        open={savedModalOpen}
        user={authUser}
        activeSimId={activeSimId}
        activeSimName={activeSimName || activeProject.name}
        currentMode={mode}
        currentPresetId={presetId}
        components={components}
        wires={wires}
        firmwareCpp={firmwareCpp}
        firmwarePython={firmwarePython}
        env={env}
        onClose={() => setSavedModalOpen(false)}
        onRequireAuth={() => {
          setSavedModalOpen(false);
          setAuthModalTab("login");
          setAuthModalOpen(true);
        }}
        onSaved={(id, name) => {
          setActiveSimId(id);
          setActiveSimName(name);
          flashToast(`Saved "${name}" to MongoDB`);
        }}
        onLoadSimulation={handleLoadSavedSimulation}
        onDeletedActive={() => {
          setActiveSimId(null);
          setActiveSimName("");
        }}
      />

      {/* Top Flagship Toolbar */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 ${
          isKidsSurface
            ? "bg-white/95 border-slate-200"
            : "bg-[#131720]/95 border-[#262c3a]"
        }`}
      >
        {/* Left: Brand & Grouped File / Examples Menus */}
        <div className="flex items-center gap-2.5 min-w-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportProjectJson}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => setShowHome(true)}
            title="Return to FluxBench Home"
            className="w-9 h-9 rounded-xl shrink-0 cursor-pointer transition hover:scale-105 overflow-hidden shadow-md ring-1 ring-cyan-400/25"
          >
            <img src="/logo.png" alt="FluxBench" className="w-full h-full object-cover" />
          </button>
          <div className="min-w-0 flex items-center gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold tracking-tight text-sm sm:text-base">FluxBench</span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                    isKidsSurface
                      ? "bg-teal-100 text-teal-800"
                      : "bg-cyan-500/15 text-cyan-300"
                  }`}
                >
                  v2.0
                </span>
              </div>
              <div className={`text-[11px] truncate max-w-[155px] ${isKidsSurface ? "text-slate-500" : "text-slate-400"}`}>
                {activeSimName || activeProject.name}
              </div>
            </div>

            {/* Arduino IDE-style File Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setFileMenuOpen((v) => !v);
                  setExamplesMenuOpen(false);
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                  isKidsSurface
                    ? "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
                    : "bg-[#171c28] border-[#262c3a] text-slate-200 hover:border-cyan-500/40"
                }`}
              >
                <FolderOpen className="w-3.5 h-3.5 text-cyan-400" />
                <span>File</span>
                <ChevronDown className="w-3 h-3 opacity-70" />
              </button>
              {fileMenuOpen && (
                <div
                  className="absolute left-0 top-full mt-1.5 w-52 rounded-xl bg-[#131823] border border-[#2a3346] shadow-2xl p-1.5 z-50 text-xs text-slate-200 space-y-0.5"
                  onMouseLeave={() => setFileMenuOpen(false)}
                >
                  <button
                    type="button"
                    onClick={() => {
                      handleClearBoard();
                      setShowHome(false);
                      setMode("breadboard");
                      setFileMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-emerald-400" /> New / Blank Board
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFileMenuOpen(false);
                      fileInputRef.current?.click();
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5 text-cyan-400" /> Open Local JSON…
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleExportProjectJson();
                      setFileMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-amber-400" /> Save / Export JSON
                  </button>
                  <div className="border-t border-[#262c3a] my-1" />
                  <button
                    type="button"
                    onClick={() => {
                      setSavedModalOpen(true);
                      setFileMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                  >
                    <Cloud className="w-3.5 h-3.5 text-violet-400" /> Cloud Saves (Optional)
                  </button>
                </div>
              )}
            </div>

            {/* Grouped Examples Menu */}
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => {
                  setExamplesMenuOpen((v) => !v);
                  setFileMenuOpen(false);
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                  isKidsSurface
                    ? "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
                    : "bg-[#171c28] border-[#262c3a] text-slate-200 hover:border-cyan-500/40"
                }`}
              >
                <Save className="w-3.5 h-3.5 text-teal-400 hidden" />
                <span>Examples</span>
                <ChevronDown className="w-3 h-3 opacity-70" />
              </button>
              {examplesMenuOpen && (
                <div
                  className="absolute left-0 top-full mt-1.5 w-72 max-h-[420px] overflow-y-auto rounded-xl bg-[#131823] border border-[#2a3346] shadow-2xl p-2 z-50 text-xs text-slate-200 space-y-2.5"
                  onMouseLeave={() => setExamplesMenuOpen(false)}
                >
                  {(
                    [
                      ["1. Starter Basics", CIRCUIT_PRESETS.filter((p) => p.difficulty === "Starter")],
                      ["2. Sensors & Interactive", CIRCUIT_PRESETS.filter((p) => p.difficulty === "Beginner")],
                      ["3. Intermediate & Pro", CIRCUIT_PRESETS.filter((p) => p.difficulty === "Intermediate" || p.difficulty === "Pro")],
                    ] as const
                  ).map(([groupTitle, list]) =>
                    list.length > 0 ? (
                      <div key={groupTitle} className="space-y-0.5">
                        <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                          {groupTitle} ({list.length})
                        </div>
                        {list.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              selectPreset(p.id);
                              setShowHome(false);
                              setMode("breadboard");
                              setExamplesMenuOpen(false);
                            }}
                            className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 cursor-pointer ${
                              p.id === presetId
                                ? "bg-cyan-500/20 text-cyan-200 font-semibold"
                                : "hover:bg-slate-800 text-slate-200"
                            }`}
                          >
                            <span className="truncate">{p.name}</span>
                            <span className="text-[10px] font-mono text-slate-400 shrink-0">
                              {p.components.length}p
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : null
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Center: Mode Switcher Tabs + Beginner Voice Guide */}
        <div className="flex flex-wrap items-center gap-2">
          <nav
            className={`flex items-center gap-1 overflow-x-auto whitespace-nowrap rounded-xl p-1 text-xs border ${
              isKidsSurface
                ? "bg-slate-100 border-slate-200"
                : "bg-[#0d1017] border-[#262c3a]"
            }`}
          >
            <button
              type="button"
              onClick={() => setShowHome(true)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium transition cursor-pointer ${
                showHome
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
                  : isKidsSurface
                  ? "text-slate-600 hover:text-slate-900"
                  : "text-slate-400 hover:text-slate-100"
              }`}
            >
              <Home className="w-3.5 h-3.5" />
              <span>Home</span>
            </button>
            {(
              [
                ["breadboard", "Breadboard", Cpu, false],
                ["schematic", "Schematic & Code", Activity, false],
                ["academy", "Learning Academy", GraduationCap, false],
                ["mcp", "AI / MCP", Bot, false],
                ["analysis", "Analysis Lab", Flame, true],
                ["pcb3d", "3D PCB", Box, true],
              ] as const
            )
              .filter(([, , , isProOnly]) => uiMode === "pro" || !isProOnly)
              .map(([id, label, Icon]) => {
              const active = !showHome && mode === id;
              return (
                <button
                  key={id}
                  onClick={() => {
                    setShowHome(false);
                    setMode(id);
                    if (id === "analysis" && presetId === "esp32-pwm-workbench") {
                      selectPreset("buck-thermal-lab");
                    } else if (id === "mcp" && presetId === "esp32-pwm-workbench") {
                      selectPreset("smart-plant-mcp");
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium transition cursor-pointer ${
                    active
                      ? id === "academy"
                        ? "bg-teal-600 text-white shadow-sm"
                        : id === "mcp"
                        ? "bg-violet-500 text-white shadow-sm"
                        : "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
                      : isKidsSurface
                      ? "text-slate-600 hover:text-slate-900"
                      : "text-slate-400 hover:text-slate-100"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Simple / Pro Workspace Toggle */}
          <div
            className={`inline-flex rounded-xl p-0.5 text-[11px] font-semibold border ${
              isKidsSurface
                ? "bg-slate-100 border-slate-200"
                : "bg-[#0d1017] border-[#262c3a]"
            }`}
            title="Switch between calm Simple mode and full Pro Lab tools"
          >
            <button
              type="button"
              onClick={() => toggleUiMode("simple")}
              className={`px-2 py-1 rounded-lg transition cursor-pointer ${
                uiMode === "simple"
                  ? "bg-emerald-500 text-slate-950 font-bold"
                  : isKidsSurface
                  ? "text-slate-600"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Simple
            </button>
            <button
              type="button"
              onClick={() => toggleUiMode("pro")}
              className={`px-2 py-1 rounded-lg transition cursor-pointer ${
                uiMode === "pro"
                  ? "bg-amber-500 text-slate-950 font-bold"
                  : isKidsSurface
                  ? "text-slate-600"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Pro
            </button>
          </div>

          {uiMode === "pro" && (
            <button
              onClick={() => openGuide("breadboard", null)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                isKidsSurface
                  ? "bg-violet-100 hover:bg-violet-200 border-violet-300 text-violet-800"
                  : "bg-violet-500/20 hover:bg-violet-500/30 border-violet-400/50 text-violet-200"
              }`}
              title="Launch Animated Interactive Guide with ElevenLabs Voiceover"
            >
              <BookOpen className={`w-3.5 h-3.5 ${isKidsSurface ? "text-violet-700" : "text-violet-300"}`} />
              <span>Guide</span>
            </button>
          )}
        </div>

        {/* Right: Simulation Transport + Audio + Clear/Undo/Export */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            onClick={() => setIsSimulating((s) => !s)}
            title="Play/Pause (Space)"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold transition cursor-pointer ${
              isSimulating
                ? "bg-emerald-500 hover:bg-emerald-400 text-slate-950"
                : "bg-amber-500 hover:bg-amber-400 text-slate-950"
            }`}
          >
            {isSimulating ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isSimulating ? "Simulating" : "Simulate"}</span>
          </button>

          <button
            onClick={() => setSimClockSec((t) => t + 0.025)}
            title="Single Step Simulation"
            className={`p-1.5 rounded-xl border cursor-pointer ${
              isKidsSurface
                ? "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
                : "bg-[#171c28] border-[#262c3a] text-slate-300 hover:text-white"
            }`}
          >
            <SkipForward className="w-4 h-4" />
          </button>

          <button
            onClick={() => setEnv((e) => ({ ...e, soundEnabled: !e.soundEnabled }))}
            title="Toggle Buzzer Audio"
            className={`p-1.5 rounded-xl border cursor-pointer ${
              env.soundEnabled
                ? "bg-cyan-500/20 border-cyan-500/40 text-cyan-400"
                : isKidsSurface
                ? "bg-white border-slate-200 text-slate-500"
                : "bg-[#171c28] border-[#262c3a] text-slate-400"
            }`}
          >
            {env.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            onClick={handleUndo}
            disabled={past.length === 0}
            title="Undo (Ctrl+Z)"
            className={`p-1.5 rounded-xl border disabled:opacity-35 cursor-pointer ${
              isKidsSurface
                ? "bg-white border-slate-200 text-slate-700"
                : "bg-[#171c28] border-[#262c3a] text-slate-300"
            }`}
          >
            <Undo2 className="w-4 h-4" />
          </button>

          <button
            onClick={handleRedo}
            disabled={future.length === 0}
            title="Redo (Ctrl+Y)"
            className={`p-1.5 rounded-xl border disabled:opacity-35 cursor-pointer ${
              isKidsSurface
                ? "bg-white border-slate-200 text-slate-700"
                : "bg-[#171c28] border-[#262c3a] text-slate-300"
            }`}
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <button
            onClick={handleClearBoard}
            disabled={components.length === 0}
            title="Clear Entire Board (Undoable)"
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border font-medium disabled:opacity-35 transition cursor-pointer ${
              isKidsSurface
                ? "bg-rose-50 hover:bg-rose-100 border-rose-200 text-rose-700"
                : "bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/35 text-rose-300"
            }`}
          >
            <Eraser className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>

          <button
            onClick={handleExportProjectJson}
            title="Export Circuit JSON"
            className={`p-1.5 rounded-xl border cursor-pointer ${
              isKidsSurface
                ? "bg-white border-slate-200 text-slate-700"
                : "bg-[#171c28] border-[#262c3a] text-slate-300"
            }`}
          >
            <Download className="w-4 h-4" />
          </button>

          <button
            onClick={() => {
              selectPreset(presetId);
              flashToast("Circuit restored to preset");
            }}
            title="Reset Preset"
            className={`p-1.5 rounded-xl border cursor-pointer ${
              isKidsSurface
                ? "bg-white border-slate-200 text-slate-700"
                : "bg-[#171c28] border-[#262c3a] text-slate-300"
            }`}
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            onClick={handleToggleTheme}
            title={isLightMode ? "Switch to Dark Mode" : "Switch to Light Mode"}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border font-semibold transition cursor-pointer ${
              isBrightHeader
                ? "bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-800"
                : "bg-[#171c28] hover:bg-[#222a3c] border-[#262c3a] text-amber-300"
            }`}
          >
            {isLightMode ? <Moon className="w-3.5 h-3.5 text-slate-700" /> : <Sun className="w-3.5 h-3.5 text-amber-300" />}
            <span>{isLightMode ? "Dark" : "Light"}</span>
          </button>

          <button
            onClick={() => setSavedModalOpen(true)}
            title="Save or Load Simulations in MongoDB"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border font-semibold transition cursor-pointer ${
              isKidsSurface
                ? "bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-emerald-800"
                : "bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-400/40 text-emerald-300"
            }`}
          >
            <Cloud className="w-3.5 h-3.5" />
            <span>{activeSimName ? "Cloud Saved" : "Save / Cloud"}</span>
          </button>

          {authUser ? (
            <div
              className={`inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-xl border text-xs ${
                isKidsSurface
                  ? "bg-white border-slate-200 text-slate-800"
                  : "bg-[#171c28] border-[#262c3a] text-slate-200"
              }`}
            >
              <UserIcon className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="font-semibold max-w-[90px] truncate">{authUser.name}</span>
              <button
                onClick={handleSignOut}
                title="Sign Out"
                className="p-1 rounded-lg hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                setAuthModalTab("login");
                setAuthModalOpen(true);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border font-semibold transition cursor-pointer ${
                isKidsSurface
                  ? "bg-slate-900 hover:bg-slate-800 border-slate-900 text-white"
                  : "bg-cyan-500/15 hover:bg-cyan-500/25 border-cyan-400/40 text-cyan-200"
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          )}

          <select
            value={simSpeed}
            onChange={(e) => setSimSpeed(Number(e.target.value))}
            className={`rounded-xl border px-2 py-1.5 font-mono text-[11px] cursor-pointer ${
              isKidsSurface
                ? "bg-white border-slate-200 text-slate-700"
                : "bg-[#171c28] border-[#262c3a] text-cyan-300"
            }`}
          >
            <option value={0.1}>0.1x Slow-Mo</option>
            <option value={0.5}>0.5x Half</option>
            <option value={1.0}>1.0x Realtime</option>
            <option value={2.0}>2.0x Fast</option>
          </select>
        </div>
      </header>

      {toast && (
        <div className="keep-dark fixed bottom-4 right-4 z-50 px-4 py-2 rounded-xl bg-slate-900/95 border border-cyan-500/40 text-cyan-200 text-xs font-mono shadow-xl backdrop-blur">
          ✓ {toast}
        </div>
      )}

      {/* Main Content Area */}
      <main className="max-w-[1480px] mx-auto p-3 sm:p-5 space-y-4">
        {showHome && (
          <WelcomeHomeView
            theme={theme}
            onOpenStudio={() => {
              setShowHome(false);
              setMode("breadboard");
            }}
            onOpenAcademy={() => {
              setShowHome(false);
              setMode("academy");
            }}
            onOpenAcademyCourse={(targetPresetId) => {
              selectPreset(targetPresetId);
              setShowHome(false);
              setMode("academy");
            }}
            onOpenMcp={() => {
              setShowHome(false);
              setMode("mcp");
            }}
            onOpenAnalysis={() => {
              if (presetId === "esp32-pwm-workbench") {
                selectPreset("buck-thermal-lab");
              }
              setShowHome(false);
              setMode("analysis");
            }}
          />
        )}
        {!showHome && mode === "breadboard" && (
          <>
            {/* Overlay Controls, Wire Color Picker & Live Status Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => setShowCurrentFlow((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border cursor-pointer ${
                    showCurrentFlow
                      ? "bg-cyan-500/20 border-cyan-400/50 text-cyan-300"
                      : "bg-[#141821] border-[#262c3a] text-slate-400"
                  }`}
                >
                  <Zap className="w-3 h-3" /> Current Flow
                </button>
                {uiMode === "pro" && (
                  <button
                    onClick={() => setShowThermal((v) => !v)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border cursor-pointer ${
                      showThermal
                        ? "bg-amber-500/20 border-amber-400/50 text-amber-300"
                        : "bg-[#141821] border-[#262c3a] text-slate-400"
                    }`}
                  >
                    <Flame className="w-3 h-3" /> Thermal
                  </button>
                )}
                <button
                  onClick={() => setShowVoltages((v) => !v)}
                  className={`px-2.5 py-1 rounded-full border cursor-pointer ${
                    showVoltages
                      ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-300"
                      : "bg-[#141821] border-[#262c3a] text-slate-400"
                  }`}
                >
                  Voltages
                </button>
                {uiMode === "pro" && (
                  <button
                    onClick={() => setShowProbes((v) => !v)}
                    className={`px-2.5 py-1 rounded-full border cursor-pointer ${
                      showProbes
                        ? "bg-sky-500/20 border-sky-400/50 text-sky-300"
                        : "bg-[#141821] border-[#262c3a] text-slate-400"
                    }`}
                  >
                    Probes
                  </button>
                )}
                <button
                  onClick={() => {
                    setDrawMode((v) => !v);
                    setLabelMode(false);
                    setWireMode(false);
                  }}
                  title="Dot-to-Dot Straight-Line Drawing Tool (click grid points, double-click or click start dot to finish)"
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border cursor-pointer ${
                    drawMode
                      ? "bg-sky-500 text-slate-950 border-sky-400 font-semibold"
                      : "bg-[#141821] border-[#262c3a] text-slate-300"
                  }`}
                >
                  <Pencil className="w-3 h-3" />
                  {drawMode ? "Drawing..." : "Draw"}
                </button>
                <button
                  onClick={() => {
                    setLabelMode((v) => !v);
                    setDrawMode(false);
                    setWireMode(false);
                  }}
                  title="Add Text Annotation Label (e.g. CABIN, CARGO BOX, FUSE PANEL)"
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border cursor-pointer ${
                    labelMode
                      ? "bg-violet-500 text-white border-violet-400 font-semibold"
                      : "bg-[#141821] border-[#262c3a] text-slate-300"
                  }`}
                >
                  <Type className="w-3 h-3" />
                  Note
                </button>
                <button
                  onClick={() => setWireMode((w) => !w)}
                  title="Wire Tool (W)"
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border cursor-pointer ${
                    wireMode
                      ? "bg-amber-500 text-slate-950 border-amber-400 font-semibold"
                      : "bg-[#141821] border-[#262c3a] text-slate-300"
                  }`}
                >
                  <Waypoints className="w-3 h-3" />
                  {wireMode ? "Wiring Active (W)" : "Wire Tool (W)"}
                </button>
                {uiMode === "pro" && (
                  <>
                    <button
                      onClick={() => setOrthogonalWires((o) => !o)}
                      title="Toggle 90° Orthogonal Wire Routing"
                      className={`px-2.5 py-1 rounded-full border cursor-pointer ${
                        orthogonalWires
                          ? "bg-cyan-500/20 border-cyan-400/50 text-cyan-300 font-semibold"
                          : "bg-[#141821] border-[#262c3a] text-slate-400"
                      }`}
                    >
                      90° Wires
                    </button>
                    <button
                      onClick={() => setShowMultimeter((m) => !m)}
                      title="Toggle Virtual Handheld Digital Multimeter (V / mA / Ω / Continuity)"
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border cursor-pointer ${
                        showMultimeter
                          ? "bg-amber-500 text-slate-950 border-amber-400 font-semibold"
                          : "bg-[#141821] border-[#262c3a] text-slate-300 hover:border-amber-500/40"
                      }`}
                    >
                      <Gauge className="w-3 h-3" />
                      Multimeter
                    </button>
                    <button
                      onClick={() => setShowBuildAlong((b) => !b)}
                      title="Interactive Narrated Build-Along Coach"
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border cursor-pointer ${
                        showBuildAlong
                          ? "bg-violet-500 text-white border-violet-400 font-semibold"
                          : "bg-[#141821] border-[#262c3a] text-violet-300 hover:border-violet-400/50"
                      }`}
                    >
                      <Sparkles className="w-3 h-3" />
                      Build-Along
                    </button>
                    <button
                      onClick={() =>
                        setEnv((e) => ({ ...e, realisticFailures: !e.realisticFailures }))
                      }
                      title="Toggle Realistic Magic Smoke / Blown Fuses vs Kid-Safe Mode"
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border cursor-pointer ${
                        env.realisticFailures
                          ? "bg-rose-500/15 border-rose-500/40 text-rose-300"
                          : "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                      }`}
                    >
                      <ShieldCheck className="w-3 h-3" />
                      {env.realisticFailures ? "Realistic Smoke" : "Kid-Safe"}
                    </button>
                  </>
                )}

                {/* Wire Color Swatches */}
                <div className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#141821] border border-[#262c3a]">
                  {WIRE_COLORS.map((wc) => (
                    <button
                      key={wc.hex}
                      title={`Wire Color: ${wc.name}`}
                      onClick={() => {
                        setActiveWireColor(wc.hex);
                        if (selectedWireId) {
                          setWires((prev) =>
                            prev.map((w) => (w.id === selectedWireId ? { ...w, color: wc.hex } : w))
                          );
                        }
                      }}
                      className={`w-3.5 h-3.5 rounded-full transition cursor-pointer ${
                        activeWireColor === wc.hex ? "ring-2 ring-white scale-110" : "opacity-75 hover:opacity-100"
                      }`}
                      style={{ backgroundColor: wc.hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-slate-400">
                <span>
                  Supply: <strong className="text-cyan-300">{telemetry.supplyVoltageV.toFixed(2)}V</strong>
                </span>
                <span>
                  Draw:{" "}
                  <strong className="text-emerald-300">
                    {(telemetry.totalCurrentA * 1000).toFixed(1)} mA
                  </strong>
                </span>
                <span>
                  Power: <strong className="text-amber-300">{telemetry.totalPowerW.toFixed(2)} W</strong>
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full ${
                    telemetry.drcIssues.length === 0
                      ? "bg-emerald-500/15 text-emerald-400"
                      : "bg-amber-500/20 text-amber-300"
                  }`}
                >
                  DRC: {telemetry.drcIssues.length === 0 ? "PASS" : `${telemetry.drcIssues.length} WARN`}
                </span>
              </div>
            </div>

            {/* Optional Interactive Narrated Build-Along Coach */}
            {showBuildAlong && (
              <BuildAlongCoach
                components={components}
                wires={wires}
                telemetry={telemetry}
                soundEnabled={env.soundEnabled}
                onClearBoard={handleClearBoard}
                onQuickAdd={(kind) => {
                  const item = PALETTE_ITEMS.find((p) => p.kind === kind);
                  if (item) handleAddComponent(item);
                }}
                onOpenGuide={(chapter) => openGuide(chapter, null)}
                onClose={() => setShowBuildAlong(false)}
              />
            )}

            {/* TOP STAGE: Wide Primary Breadboard + Right Live Inspector & Multimeter / Knowledge Card */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-9">
                <BreadboardCanvas
                  components={components}
                  wires={wires}
                  telemetry={telemetry}
                  env={env}
                  selectedId={selectedId}
                  selectedWireId={selectedWireId}
                  onSelectComponent={setSelectedId}
                  onSelectWire={setSelectedWireId}
                  onMoveComponent={handleMoveComponent}
                  onPlaceDropZone={handlePlaceDropZone}
                  onConnectPins={handleConnectPins}
                  onToggleInteractive={handleToggleInteractive}
                  isSimulating={isSimulating}
                  showCurrentFlow={showCurrentFlow}
                  showThermal={showThermal}
                  showVoltages={showVoltages}
                  showProbes={showProbes}
                  kidsTheme={isLightMode}
                  wireMode={wireMode}
                  orthogonalWires={orthogonalWires}
                  activeWireColor={activeWireColor}
                  lcdTextOverride={codeOverrides.lcdLineOverride}
                  probes={showMultimeter ? probes : null}
                  onMoveProbe={(which, x, y) =>
                    setProbes((prev) => ({ ...prev, [which]: { x, y } }))
                  }
                  breadboardCols={breadboardCols}
                  onChangeBreadboardCols={setBreadboardCols}
                  drawings={drawings}
                  labels={labels}
                  drawMode={drawMode}
                  labelMode={labelMode}
                  onAddDrawing={(d) => {
                    setDrawings((prev) => [...prev, d]);
                    flashToast("Outline added! Click Draw again or pick another tool.");
                  }}
                  onAddLabel={(l) => {
                    setLabels((prev) => [...prev, l]);
                    setLabelMode(false);
                    flashToast(`Added label "${l.text}"`);
                  }}
                />
              </div>

              {/* Right Sidebar: Virtual Multimeter (if active) + Live Property Inspector & Knowledge Card */}
              <aside className="lg:col-span-3 rounded-2xl bg-[#141821] border border-[#262c3a] p-3.5 flex flex-col justify-between gap-3">
                {showMultimeter && (
                  <MultimeterPanel
                    components={components}
                    telemetry={telemetry}
                    probes={probes}
                    soundEnabled={env.soundEnabled}
                    onResetProbes={() =>
                      setProbes({ red: { x: 249, y: 80 }, black: { x: 249, y: 94 } })
                    }
                    onClose={() => setShowMultimeter(false)}
                  />
                )}
                {selectedComp ? (
                  <div className="space-y-3 text-xs">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#232938]">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-11 h-9 rounded-lg bg-[#0a0d13] border border-[#232938] flex items-center justify-center shrink-0">
                          <ComponentThumbnail
                            kind={selectedComp.kind}
                            ledColor={selectedComp.params?.ledColor}
                            className="w-9 h-7"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-cyan-300 truncate">{selectedComp.label}</div>
                          <div className="text-[10px] font-mono text-slate-400">
                            {selectedCompInfo?.typicalSpec ?? selectedComp.kind}
                            {selectedComp.rotation ? ` • ${selectedComp.rotation}°` : ""}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={handleRotateSelected}
                          className="text-cyan-300 hover:text-cyan-200 p-1.5 rounded-lg bg-cyan-500/10 cursor-pointer"
                          title="Rotate 90° (Press R)"
                        >
                          <RotateCw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={handleDeleteSelected}
                          className="text-rose-400 hover:text-rose-300 p-1.5 rounded-lg bg-rose-500/10 cursor-pointer"
                          title="Remove component (Delete)"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Interactive Parameter Controls */}
                    {selectedComp.kind === "switch" && (
                      <button
                        onClick={() => handleToggleInteractive(selectedComp.id)}
                        className={`w-full py-1.5 rounded-lg font-semibold cursor-pointer ${
                          selectedComp.params?.closed !== false
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-slate-700 text-slate-200"
                        }`}
                      >
                        Switch: {selectedComp.params?.closed !== false ? "ON (Closed)" : "OFF (Open)"}
                      </button>
                    )}

                    {selectedComp.kind === "button" && (
                      <button
                        onClick={() => handleToggleInteractive(selectedComp.id)}
                        className={`w-full py-1.5 rounded-lg font-semibold cursor-pointer ${
                          selectedComp.params?.pressed
                            ? "bg-cyan-400 text-slate-950"
                            : "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                        }`}
                      >
                        {selectedComp.params?.pressed ? "● Button PRESSED" : "○ Press Button"}
                      </button>
                    )}

                    {selectedComp.kind === "led" && (
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-slate-400 font-mono">LED Color:</span>
                        <div className="flex gap-1.5">
                          {(
                            [
                              ["emerald", "#10b981"],
                              ["amber", "#f59e0b"],
                              ["rose", "#f43f5e"],
                              ["cyan", "#22d3ee"],
                              ["violet", "#a855f7"],
                            ] as const
                          ).map(([name, hex]) => (
                            <button
                              key={name}
                              onClick={() => handleUpdateCompParam(selectedComp.id, { ledColor: name })}
                              className={`w-4 h-4 rounded-full cursor-pointer ${
                                selectedComp.params?.ledColor === name ? "ring-2 ring-white" : "opacity-75"
                              }`}
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    {selectedComp.kind === "resistor" && (
                      <label className="block space-y-1 font-mono">
                        <div className="flex justify-between text-slate-400">
                          <span>Resistance</span>
                          <span className="text-slate-100">{selectedComp.value} Ω</span>
                        </div>
                        <input
                          type="range"
                          min="10"
                          max="10000"
                          step="10"
                          value={selectedComp.value}
                          onChange={(e) => handleUpdateCompValue(selectedComp.id, Number(e.target.value))}
                          className="w-full accent-cyan-400 cursor-pointer"
                        />
                      </label>
                    )}

                    {selectedComp.kind === "capacitor" && (
                      <label className="block space-y-1 font-mono">
                        <div className="flex justify-between text-slate-400">
                          <span>Capacitance</span>
                          <span className="text-slate-100">{selectedComp.value} µF</span>
                        </div>
                        <input
                          type="range"
                          min="1"
                          max="470"
                          step="1"
                          value={selectedComp.value}
                          onChange={(e) => handleUpdateCompValue(selectedComp.id, Number(e.target.value))}
                          className="w-full accent-cyan-400 cursor-pointer"
                        />
                      </label>
                    )}

                    {selectedComp.kind === "ultrasonic" && (
                      <label className="block space-y-1 font-mono">
                        <div className="flex justify-between text-slate-400">
                          <span>Object Distance</span>
                          <span className="text-cyan-300">{selectedComp.params?.distanceCm ?? 42} cm</span>
                        </div>
                        <input
                          type="range"
                          min="2"
                          max="200"
                          value={selectedComp.params?.distanceCm ?? 42}
                          onChange={(e) =>
                            handleUpdateCompParam(selectedComp.id, { distanceCm: Number(e.target.value) })
                          }
                          className="w-full accent-cyan-400 cursor-pointer"
                        />
                      </label>
                    )}

                    {selectedComp.kind === "potentiometer" && (
                      <label className="block space-y-1 font-mono">
                        <div className="flex justify-between text-slate-400">
                          <span>Knob Position</span>
                          <span className="text-amber-300">{selectedComp.params?.wiperPct ?? 50}%</span>
                        </div>
                        <input
                          type="range"
                          min="5"
                          max="95"
                          value={selectedComp.params?.wiperPct ?? 50}
                          onChange={(e) => {
                            const pct = Number(e.target.value);
                            handleUpdateCompParam(selectedComp.id, { wiperPct: pct });
                            if (mcuComp) handleUpdateCompParam(mcuComp.id, { pwmDuty: pct });
                          }}
                          className="w-full accent-amber-400 cursor-pointer"
                        />
                      </label>
                    )}

                    {(selectedComp.kind === "mcu" ||
                      selectedComp.kind === "rpi_pico" ||
                      selectedComp.kind === "arduino_uno") && (
                      <label className="block space-y-1 font-mono">
                        <div className="flex justify-between text-slate-400">
                          <span>PWM Duty Cycle</span>
                          <span className="text-cyan-300">{selectedComp.params?.pwmDuty ?? 62}%</span>
                        </div>
                        <input
                          type="range"
                          min="5"
                          max="95"
                          value={selectedComp.params?.pwmDuty ?? 62}
                          onChange={(e) =>
                            handleUpdateCompParam(selectedComp.id, { pwmDuty: Number(e.target.value) })
                          }
                          className="w-full accent-cyan-400 cursor-pointer"
                        />
                      </label>
                    )}

                    {isBatteryOrSource(selectedComp.kind) && (
                      <label className="block space-y-1 font-mono">
                        <div className="flex justify-between text-slate-400">
                          <span>Voltage</span>
                          <span className="text-cyan-300">{selectedComp.value.toFixed(1)} V</span>
                        </div>
                        <input
                          type="range"
                          min="1.0"
                          max="24.0"
                          step="0.5"
                          value={selectedComp.value}
                          onChange={(e) => handleUpdateCompValue(selectedComp.id, Number(e.target.value))}
                          className="w-full accent-cyan-400 cursor-pointer"
                        />
                      </label>
                    )}

                    {selectedComp.kind === "solar_panel" && (
                      <label className="block space-y-1 font-mono">
                        <div className="flex justify-between text-slate-400">
                          <span>Sunlight (Lux)</span>
                          <span className="text-amber-300">{Math.round(env.lightLux)} lx</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="1000"
                          step="10"
                          value={env.lightLux}
                          onChange={(e) =>
                            setEnv((prev) => ({ ...prev, lightLux: Number(e.target.value) }))
                          }
                          className="w-full accent-amber-400 cursor-pointer"
                        />
                      </label>
                    )}

                    {selectedComp.kind === "fuse" && (
                      <button
                        onClick={() => handleToggleInteractive(selectedComp.id)}
                        className="w-full py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 font-semibold cursor-pointer"
                      >
                        Replace / Reset Fuse ({selectedComp.value}A)
                      </button>
                    )}

                    {selectedComp.kind === "pir_sensor" && (
                      <button
                        onClick={() => handleToggleInteractive(selectedComp.id)}
                        className={`w-full py-1.5 rounded-lg font-semibold cursor-pointer ${
                          selectedComp.params?.motionDetected
                            ? "bg-rose-500 text-white"
                            : "bg-teal-500/20 text-teal-200 border border-teal-400/40"
                        }`}
                      >
                        {selectedComp.params?.motionDetected
                          ? "🚨 Motion DETECTED (Click to Clear)"
                          : "👋 Trigger Motion Wave"}
                      </button>
                    )}

                    {selectedComp.kind === "sound_sensor" && (
                      <button
                        onClick={() => handleToggleInteractive(selectedComp.id)}
                        className={`w-full py-1.5 rounded-lg font-semibold cursor-pointer ${
                          selectedComp.params?.soundClap
                            ? "bg-amber-400 text-slate-950"
                            : "bg-rose-500/20 text-rose-200 border border-rose-400/40"
                        }`}
                      >
                        {selectedComp.params?.soundClap ? "👏 CLAP ACTIVE!" : "👏 Clap / Sound Burst"}
                      </button>
                    )}

                    {selectedComp.kind === "joystick" && (
                      <div className="space-y-2 font-mono">
                        <label className="block space-y-1">
                          <div className="flex justify-between text-slate-400">
                            <span>Joystick X</span>
                            <span className="text-cyan-300">{selectedComp.params?.joystickX ?? 0}%</span>
                          </div>
                          <input
                            type="range"
                            min="-100"
                            max="100"
                            value={selectedComp.params?.joystickX ?? 0}
                            onChange={(e) =>
                              handleUpdateCompParam(selectedComp.id, { joystickX: Number(e.target.value) })
                            }
                            className="w-full accent-cyan-400 cursor-pointer"
                          />
                        </label>
                        <label className="block space-y-1">
                          <div className="flex justify-between text-slate-400">
                            <span>Joystick Y</span>
                            <span className="text-amber-300">{selectedComp.params?.joystickY ?? 0}%</span>
                          </div>
                          <input
                            type="range"
                            min="-100"
                            max="100"
                            value={selectedComp.params?.joystickY ?? 0}
                            onChange={(e) =>
                              handleUpdateCompParam(selectedComp.id, { joystickY: Number(e.target.value) })
                            }
                            className="w-full accent-amber-400 cursor-pointer"
                          />
                        </label>
                      </div>
                    )}

                    {selectedComp.kind === "keypad" && (
                      <div className="space-y-1.5">
                        <div className="text-[10px] font-mono text-slate-400">
                          Press Keypad Button (Last: {selectedComp.params?.lastKey || "None"})
                        </div>
                        <div className="grid grid-cols-4 gap-1 font-mono text-[11px]">
                          {["1", "2", "3", "A", "4", "5", "6", "B", "7", "8", "9", "C", "*", "0", "#", "D"].map(
                            (k) => (
                              <button
                                key={k}
                                onClick={() => {
                                  handleUpdateCompParam(selectedComp.id, { lastKey: k });
                                  flashToast(`Keypad pressed: ${k}`);
                                }}
                                className={`py-1 rounded border cursor-pointer ${
                                  selectedComp.params?.lastKey === k
                                    ? "bg-cyan-500 text-slate-950 border-cyan-400 font-bold"
                                    : "bg-[#0d1017] text-slate-200 border-[#262c3a] hover:border-cyan-400/50"
                                }`}
                              >
                                {k}
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    )}

                    {selectedComp.kind === "lcd_16x2" && (
                      <label className="block space-y-1 font-mono">
                        <span className="text-slate-400">LCD Message (Line 1)</span>
                        <input
                          type="text"
                          maxLength={16}
                          value={selectedComp.params?.lcdText ?? "FLUXBENCH 16x2"}
                          onChange={(e) =>
                            handleUpdateCompParam(selectedComp.id, { lcdText: e.target.value })
                          }
                          className="w-full rounded-lg bg-[#0d1017] border border-[#262c3a] px-2 py-1 text-xs text-lime-300 focus:outline-none focus:border-lime-400"
                        />
                      </label>
                    )}

                    {selectedComp.kind === "led_matrix" && (
                      <div className="flex items-center justify-between gap-1 font-mono">
                        <span className="text-slate-400">Pattern:</span>
                        <div className="flex gap-1">
                          {(["smile", "heart", "wave"] as const).map((pat) => (
                            <button
                              key={pat}
                              onClick={() => handleUpdateCompParam(selectedComp.id, { matrixPattern: pat })}
                              className={`px-2 py-1 rounded-md border capitalize cursor-pointer ${
                                (selectedComp.params?.matrixPattern ?? "smile") === pat
                                  ? "bg-rose-500 text-white border-rose-400 font-bold"
                                  : "bg-[#0d1017] text-slate-300 border-[#262c3a]"
                              }`}
                            >
                              {pat}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {selectedComp.kind === "delay_timer" && (
                      <div className="space-y-2 font-mono">
                        <label className="block space-y-1">
                          <div className="flex justify-between text-slate-400">
                            <span>Delay Time</span>
                            <span className="text-amber-300">
                              {(selectedComp.params?.delaySec ?? 3.0).toFixed(1)} s
                            </span>
                          </div>
                          <input
                            type="range"
                            min="0.5"
                            max="15"
                            step="0.5"
                            value={selectedComp.params?.delaySec ?? 3.0}
                            onChange={(e) =>
                              handleUpdateCompParam(selectedComp.id, {
                                delaySec: Number(e.target.value),
                              })
                            }
                            className="w-full accent-amber-400 cursor-pointer"
                          />
                        </label>
                        <div className="grid grid-cols-3 gap-1 text-[10px]">
                          {(
                            [
                              ["on_delay", "Delay-ON"],
                              ["off_delay", "Delay-OFF"],
                              ["cycle", "Flasher"],
                            ] as const
                          ).map(([mId, mLabel]) => (
                            <button
                              key={mId}
                              onClick={() =>
                                handleUpdateCompParam(selectedComp.id, {
                                  delayMode: mId,
                                  triggerStartSec: simClockSec,
                                })
                              }
                              className={`py-1 rounded-md border font-semibold cursor-pointer ${
                                (selectedComp.params?.delayMode ?? "on_delay") === mId
                                  ? "bg-amber-500 text-slate-950 border-amber-400"
                                  : "bg-[#0d1017] text-slate-300 border-[#262c3a]"
                              }`}
                            >
                              {mLabel}
                            </button>
                          ))}
                        </div>
                        <button
                          onClick={() =>
                            handleUpdateCompParam(selectedComp.id, {
                              manualTrigger: true,
                              triggerStartSec: simClockSec,
                            })
                          }
                          className="w-full py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 font-semibold cursor-pointer"
                        >
                          ⏱ Trigger / Restart Countdown
                        </button>
                      </div>
                    )}

                    {selectedComp.kind === "buck_converter" && (
                      <label className="block space-y-1 font-mono">
                        <div className="flex justify-between text-slate-400">
                          <span>Target Output</span>
                          <span className="text-cyan-300">{selectedComp.value.toFixed(1)} V</span>
                        </div>
                        <input
                          type="range"
                          min="1.5"
                          max="12.0"
                          step="0.5"
                          value={selectedComp.value}
                          onChange={(e) =>
                            handleUpdateCompValue(selectedComp.id, Number(e.target.value))
                          }
                          className="w-full accent-cyan-400 cursor-pointer"
                        />
                      </label>
                    )}

                    {selectedComp.kind === "dip_switch" && (
                      <div className="space-y-1.5 font-mono">
                        <div className="text-[10px] text-slate-400">Toggle 4-Bit DIP Switches</div>
                        <div className="grid grid-cols-4 gap-1">
                          {(selectedComp.params?.dipBits ?? [true, false, true, false]).map(
                            (bit, idx) => (
                              <button
                                key={idx}
                                onClick={() => {
                                  const next = [
                                    ...(selectedComp.params?.dipBits ?? [true, false, true, false]),
                                  ] as [boolean, boolean, boolean, boolean];
                                  next[idx] = !next[idx];
                                  handleUpdateCompParam(selectedComp.id, { dipBits: next });
                                }}
                                className={`py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                                  bit
                                    ? "bg-emerald-500 text-slate-950 border-emerald-400"
                                    : "bg-[#0d1017] text-slate-400 border-[#262c3a]"
                                }`}
                              >
                                S{idx + 1}:{bit ? "1" : "0"}
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    )}

                    {selectedComp.kind === "supercapacitor" && (
                      <div className="space-y-1.5 font-mono">
                        <div className="flex justify-between text-[11px] text-slate-400">
                          <span>Stored Charge</span>
                          <span className="text-emerald-300">
                            {Math.round(selectedComp.params?.chargePct ?? 0)}%
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            onClick={() => handleUpdateCompParam(selectedComp.id, { chargePct: 100 })}
                            className="py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[11px] font-semibold cursor-pointer"
                          >
                            Charge 100%
                          </button>
                          <button
                            onClick={() => handleUpdateCompParam(selectedComp.id, { chargePct: 0 })}
                            className="py-1 rounded-lg bg-slate-800 border border-slate-600 text-slate-300 text-[11px] font-semibold cursor-pointer"
                          >
                            Discharge 0%
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Live Electrical Telemetry */}
                    {telemetry.componentStats[selectedComp.id] && (
                      <div className="grid grid-cols-3 gap-1.5 font-mono text-[11px]">
                        <div className="rounded-lg bg-[#0d1017] border border-[#232938] p-1.5 text-center">
                          <div className="text-[9px] text-slate-500">VOLT</div>
                          <div className="text-cyan-300 font-bold">
                            {telemetry.componentStats[selectedComp.id].nodeVPos.toFixed(2)}V
                          </div>
                        </div>
                        <div className="rounded-lg bg-[#0d1017] border border-[#232938] p-1.5 text-center">
                          <div className="text-[9px] text-slate-500">CURR</div>
                          <div className="text-emerald-300 font-bold">
                            {(telemetry.componentStats[selectedComp.id].currentA * 1000).toFixed(1)}mA
                          </div>
                        </div>
                        <div className="rounded-lg bg-[#0d1017] border border-[#232938] p-1.5 text-center">
                          <div className="text-[9px] text-slate-500">TEMP</div>
                          <div className="text-amber-300 font-bold">
                            {telemetry.componentStats[selectedComp.id].tempC.toFixed(0)}°C
                          </div>
                        </div>
                      </div>
                    )}

                    {/* WAY 2: Inline Component Knowledge Card + Link to Voiceover Animation */}
                    {selectedCompInfo && (
                      <div className="rounded-xl bg-[#0d111a] border border-violet-500/35 p-3 space-y-2">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-violet-300">
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>What does this do?</span>
                        </div>
                        <p className="text-[11px] text-slate-300 leading-relaxed">
                          {selectedCompInfo.summary}
                        </p>
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          <strong className="text-amber-300">Tip:</strong> {selectedCompInfo.howToUse}
                        </p>
                        <button
                          onClick={() => openComponentGuide(selectedComp.kind)}
                          className="w-full py-1.5 px-2.5 rounded-lg bg-violet-500/20 hover:bg-violet-500/30 border border-violet-400/50 text-violet-200 font-semibold text-[11px] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Watch Animated Guide &amp; Voiceover →</span>
                        </button>
                      </div>
                    )}
                  </div>
                ) : selectedWire ? (
                  <div className="space-y-3 text-xs font-mono">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-cyan-300">
                        Wire {selectedWire.netName ?? selectedWire.id}
                      </span>
                      <button
                        onClick={handleDeleteSelected}
                        className="text-rose-400 hover:text-rose-300 p-1 cursor-pointer"
                        title="Delete Wire (Delete)"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-slate-400">
                      {selectedWire.fromComp}:{selectedWire.fromPin} → {selectedWire.toComp}:
                      {selectedWire.toPin}
                    </div>
                    <div className="text-emerald-300">
                      Est. Current:{" "}
                      {((telemetry.wireCurrents[selectedWire.id]?.currentA ?? 0) * 1000).toFixed(1)} mA
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 text-xs">
                    <div className="rounded-xl bg-gradient-to-br from-violet-500/15 to-cyan-500/10 border border-violet-500/35 p-3.5 space-y-2">
                      <div className="flex items-center gap-2 font-semibold text-violet-200">
                        <BookOpen className="w-4 h-4 text-violet-400" />
                        <span>New to Breadboards?</span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        Take our 6-chapter <strong>Animated Interactive Guide</strong> narrated with
                        ElevenLabs studio voiceover—or click any component on the board or in the
                        bottom tray to learn what it does!
                      </p>
                      <button
                        onClick={() => openGuide("breadboard", null)}
                        className="w-full py-2 rounded-xl bg-violet-500 hover:bg-violet-400 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Start Interactive Voice Guide</span>
                      </button>
                    </div>

                    <div className="rounded-xl bg-[#0d1017] border border-[#232938] p-3 space-y-1.5 text-[11px] text-slate-400">
                      <div className="font-semibold text-slate-200">Quick Shortcuts</div>
                      <div>• Drag parts onto holes to auto-plug</div>
                      <div>• Click any pin or rail socket to wire</div>
                      <div>• Double-click switches to flip ON/OFF</div>
                      <div>• Press <kbd className="px-1 rounded bg-slate-800 text-cyan-300">R</kbd> to rotate 90°, <kbd className="px-1 rounded bg-slate-800 text-cyan-300">Space</kbd> to sim, <kbd className="px-1 rounded bg-slate-800 text-cyan-300">Ctrl+Z</kbd> undo</div>
                    </div>
                  </div>
                )}
              </aside>
            </div>

            {/* SPACIOUS BOTTOM DOCK: Full-Width Visual Component Library OR Live Oscilloscope */}
            <section className="rounded-2xl bg-[#141821] border border-[#262c3a] p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                {/* Dock Mode Switcher */}
                <div className="inline-flex rounded-xl bg-[#0d1017] border border-[#262c3a] p-1 text-xs">
                  <button
                    onClick={() => setBottomDockTab("components")}
                    className={`px-3 py-1 rounded-lg font-semibold transition cursor-pointer ${
                      bottomDockTab === "components"
                        ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    Component Library ({PALETTE_ITEMS.length})
                  </button>
                  {uiMode === "pro" && (
                    <button
                      onClick={() => setBottomDockTab("scope")}
                      className={`px-3 py-1 rounded-lg font-semibold transition cursor-pointer ${
                        bottomDockTab === "scope"
                          ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
                          : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      Oscilloscope &amp; Logic Analyzer
                    </button>
                  )}
                </div>

                {bottomDockTab === "components" && (
                  <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
                    <div className="flex flex-wrap gap-1 text-xs">
                      {(["All", "Power", "Passives", "ICs", "Sensors", "Outputs"] as PaletteCategory[]).map(
                        (cat) => (
                          <button
                            key={cat}
                            onClick={() => setPaletteCat(cat)}
                            className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                              paletteCat === cat
                                ? "bg-cyan-500 text-slate-950 font-bold"
                                : "bg-[#0d1017] text-slate-300 border border-[#232938] hover:border-slate-500"
                            }`}
                          >
                            {cat}
                          </button>
                        )
                      )}
                    </div>
                    <input
                      type="text"
                      value={paletteSearch}
                      onChange={(e) => setPaletteSearch(e.target.value)}
                      placeholder={`Search ${PALETTE_ITEMS.length} parts (555, relay, lcd, solar, pico...)`}
                      className="w-full sm:w-56 rounded-xl bg-[#0d1017] border border-[#262c3a] px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                    />
                    <button
                      type="button"
                      onClick={() => setPaletteExpanded((v) => !v)}
                      title={paletteExpanded ? "Compact Component Library" : "Expand Component Library Height"}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#0d1017] border border-[#262c3a] hover:border-cyan-500/40 text-xs text-slate-300 cursor-pointer"
                    >
                      {paletteExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                      <span>{paletteExpanded ? "Compact" : "Expand"}</span>
                    </button>
                  </div>
                )}
              </div>

              {bottomDockTab === "components" ? (
                <div
                  className={`grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2.5 overflow-y-auto pr-1 transition-all ${
                    paletteExpanded ? "max-h-[600px]" : "max-h-[360px]"
                  }`}
                >
                  {filteredPalette.map((item) => (
                    <div
                      key={`${item.kind}-${item.label}`}
                      onClick={() => handleAddComponent(item)}
                      className="group relative rounded-xl bg-[#0d111a] hover:bg-[#171f30] border border-[#232a3b] hover:border-cyan-400/55 p-2.5 flex flex-col items-center justify-between gap-1.5 transition cursor-pointer"
                    >
                      {/* Top-right "?" What does this do? button */}
                      <button
                        type="button"
                        title={`Learn what ${item.label} does`}
                        onClick={(e) => {
                          e.stopPropagation();
                          openComponentGuide(item.kind);
                        }}
                        className="absolute top-1.5 right-1.5 p-1 rounded-md text-slate-500 hover:text-violet-300 hover:bg-violet-500/15 transition cursor-pointer"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                      </button>

                      {/* Exact Simulator SVG Visual Preview */}
                      <div className="h-12 flex items-center justify-center group-hover:scale-105 transition-transform">
                        <ComponentThumbnail
                          kind={item.kind}
                          ledColor={item.params?.ledColor}
                          className="w-16 h-11"
                        />
                      </div>

                      <div className="w-full text-center space-y-0.5">
                        <div className="text-[11px] font-semibold text-slate-100 truncate">
                          {item.label}
                        </div>
                        <div className="flex items-center justify-center gap-1">
                          <span
                            className={`text-[9px] font-mono px-1.5 py-0.2 rounded border ${
                              item.category === "Power"
                                ? "bg-amber-500/10 text-amber-300 border-amber-500/25"
                                : item.category === "Outputs"
                                ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/25"
                                : "bg-cyan-500/10 text-cyan-300 border-cyan-500/20"
                            }`}
                          >
                            {item.badge}
                          </span>
                          <span className="text-[9px] text-cyan-400 opacity-0 group-hover:opacity-100 transition inline-flex items-center">
                            <Plus className="w-2.5 h-2.5" /> Add
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <OscilloscopeDock
                  telemetry={telemetry}
                  isSimulating={isSimulating}
                  pwmDuty={mcuComp?.params?.pwmDuty ?? 62}
                  pwmFreqHz={mcuComp?.params?.pwmFreqHz ?? 1000}
                />
              )}
            </section>
          </>
        )}

        {!showHome && mode === "schematic" && (
          <SchematicCodeView
            components={components}
            wires={wires}
            telemetry={telemetry}
            env={env}
            firmwareCpp={firmwareCpp}
            firmwarePython={firmwarePython}
            activeLang={activeLang}
            onChangeLang={setActiveLang}
            codeOverrides={codeOverrides}
            onChangeCpp={setFirmwareCpp}
            onChangePython={setFirmwarePython}
            isSimulating={isSimulating}
            onToggleSim={() => setIsSimulating((s) => !s)}
            onStepSim={() => setSimClockSec((t) => t + 0.02)}
            simClockSec={simClockSec}
          />
        )}

        {!showHome && mode === "analysis" && (
          <AnalysisLabView
            components={components}
            wires={wires}
            telemetry={telemetry}
            env={env}
            selectedId={selectedId}
            onSelectComponent={setSelectedId}
            isSimulating={isSimulating}
            psuVoltage={vsourceComp?.value ?? telemetry.supplyVoltageV}
            psuCurrentLimit={vsourceComp?.params?.currentLimitA ?? 2.0}
            onChangePsuVoltage={(v) => {
              if (vsourceComp) {
                handleUpdateCompValue(vsourceComp.id, v);
              } else if (mcuComp) {
                handleUpdateCompValue(mcuComp.id, v);
              }
            }}
            onChangePsuCurrentLimit={(a) => {
              if (vsourceComp) handleUpdateCompParam(vsourceComp.id, { currentLimitA: a });
            }}
          />
        )}

        {!showHome && mode === "pcb3d" && (
          <PcbSandboxView
            components={components}
            telemetry={telemetry}
            env={env}
            onChangeEnv={(patch) => setEnv((e) => ({ ...e, ...patch }))}
            projectName={activeProject.name}
          />
        )}

        {!showHome && mode === "mcp" && (
          <McpStudioView
            presetId={presetId}
            components={components}
            wires={wires}
            telemetry={telemetry}
            env={env}
            isSimulating={isSimulating}
            authUser={authUser}
            onRequireAuth={() => {
              setAuthModalTab("login");
              setAuthModalOpen(true);
            }}
            onOpenCloudLibrary={() => setSavedModalOpen(true)}
            onApplyAiPatch={handleApplyAiPatch}
            onAcceptAiDiff={handleAcceptAiDiff}
            onRevertAiDiff={handleRevertAiDiff}
            hasPendingAiDiff={aiSnapshot !== null}
          />
        )}

        {!showHome && mode === "academy" && (
          <KidsAcademyView
            activeProject={activeProject}
            components={components}
            wires={wires}
            telemetry={telemetry}
            env={env}
            isSimulating={isSimulating}
            selectedId={selectedId}
            selectedWireId={selectedWireId}
            wireMode={wireMode}
            orthogonalWires={orthogonalWires}
            activeWireColor={activeWireColor}
            allPaletteOptions={PALETTE_ITEMS.map((p) => ({
              kind: p.kind,
              label: p.label,
              badge: p.badge,
              ledColor: p.params?.ledColor,
            }))}
            onSelectComponent={setSelectedId}
            onSelectWire={setSelectedWireId}
            onToggleWireMode={() => setWireMode((w) => !w)}
            onToggleOrthogonalWires={() => setOrthogonalWires((o) => !o)}
            onChangeWireColor={(hex) => {
              setActiveWireColor(hex);
              if (selectedWireId) {
                setWires((prev) =>
                  prev.map((w) => (w.id === selectedWireId ? { ...w, color: hex } : w))
                );
              }
            }}
            onStartBlankQuest={startBlankQuest}
            onLoadFinishedPreset={selectPreset}
            onAddBlueprintComponent={handleAddBlueprintComponent}
            onAddGenericKind={(kind) => {
              const item = PALETTE_ITEMS.find((p) => p.kind === kind);
              if (item) handleAddComponent(item);
            }}
            onApplyStepHelper={handleApplyStepHelper}
            onMoveComponent={handleMoveComponent}
            onConnectPins={handleConnectPins}
            onToggleInteractive={handleToggleInteractive}
            onRotateSelected={handleRotateSelected}
            onDeleteSelected={handleDeleteSelected}
            onUpdateCompValue={handleUpdateCompValue}
            onUpdateCompParam={handleUpdateCompParam}
            onChangeEnv={(patch) => setEnv((e) => ({ ...e, ...patch }))}
            onChangePsuVoltage={(v) => {
              if (vsourceComp) handleUpdateCompValue(vsourceComp.id, v);
            }}
            onToggleSim={() => setIsSimulating((s) => !s)}
            onLaunchMcp={() => {
              selectPreset("smart-plant-mcp");
              setMode("mcp");
            }}
            breadboardCols={breadboardCols}
            onChangeBreadboardCols={setBreadboardCols}
            drawings={drawings}
            labels={labels}
            onAddDrawing={(d) => setDrawings((prev) => [...prev, d])}
            onAddLabel={(l) => setLabels((prev) => [...prev, l])}
          />
        )}

        {!showHome && telemetry.drcIssues.length > 0 && mode !== "academy" && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/35 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                <strong>Live Physics Alert:</strong> {telemetry.drcIssues[0].message}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleAutoFixFault}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>Explain &amp; Auto-Fix</span>
              </button>
              <button
                onClick={() => setMode("analysis")}
                className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-semibold cursor-pointer"
              >
                Thermal Lab →
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
