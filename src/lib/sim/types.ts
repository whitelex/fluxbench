export type AppMode =
  | "breadboard"
  | "schematic"
  | "analysis"
  | "pcb3d"
  | "mcp"
  | "academy";

export type ComponentKind =
  | "vsource"
  | "battery_aa"
  | "battery_4aa"
  | "battery_coin"
  | "battery_lipo"
  | "battery_9v"
  | "battery_car"
  | "solar_panel"
  | "buck_converter"
  | "fuse"
  | "resistor"
  | "capacitor"
  | "supercapacitor"
  | "inductor"
  | "led"
  | "rgb_led"
  | "neopixel"
  | "diode"
  | "zener"
  | "mosfet"
  | "bjt"
  | "opamp"
  | "ic_555"
  | "ic_l293d"
  | "reg_7805"
  | "logic_and"
  | "logic_or"
  | "logic_not"
  | "logic_xor"
  | "potentiometer"
  | "switch"
  | "dip_switch"
  | "button"
  | "relay"
  | "delay_timer"
  | "mcu"
  | "rpi_pico"
  | "arduino_uno"
  | "ldr"
  | "temp_sensor"
  | "ultrasonic"
  | "pir_sensor"
  | "joystick"
  | "sound_sensor"
  | "keypad"
  | "buzzer"
  | "car_horn"
  | "incandescent_lamp"
  | "oled"
  | "lcd_16x2"
  | "led_matrix"
  | "seven_seg"
  | "motor"
  | "servo"
  | "moisture"
  | "relay_12v_spdt"
  | "oneshot_timer"
  | "dual_door_sensor"
  | "ignition_switch"
  | "led_12v"
  | "blade_fuse"
  | "fuse_box"
  | "breadboard"
  | "ground";

export interface CircuitComponent {
  id: string;
  kind: ComponentKind;
  label: string;
  x: number;
  y: number;
  schX: number;
  schY: number;
  rotation?: 0 | 90 | 180 | 270;
  value: number;
  unit: string;
  pins: string[];
  params?: {
    ledColor?: "emerald" | "amber" | "rose" | "cyan" | "violet";
    forwardV?: number;
    maxPowerW?: number;
    rThetaJa?: number;
    pwmDuty?: number;
    pwmFreqHz?: number;
    wiperPct?: number;
    rdsOn?: number;
    coilOhms?: number;
    currentLimitA?: number;
    internalEsr?: number;
    capacityMah?: number;
    noteHz?: number;
    pressed?: boolean;
    closed?: boolean;
    distanceCm?: number;
    motionDetected?: boolean;
    soundClap?: boolean;
    fuseBlown?: boolean;
    joystickX?: number; // -100..100
    joystickY?: number; // -100..100
    lastKey?: string;
    lcdText?: string;
    matrixPattern?: "smile" | "heart" | "wave";
    delaySec?: number;
    delayMode?: "on_delay" | "off_delay" | "cycle";
    triggerStartSec?: number | null;
    manualTrigger?: boolean;
    dipBits?: [boolean, boolean, boolean, boolean];
    chargePct?: number;
    // Automotive 12V Security & Bench-Test params
    doorOpen?: boolean;
    ignitionPos?: "OFF" | "ACC" | "RUN" | "START";
    standbyMa?: number;
    weldedContact?: boolean;
    coilSuppressed?: boolean;
    pulseActive?: boolean;
    pulseStartedAt?: number | null;
    heldLockout?: boolean;
  };
  highlightedByAi?: boolean;
  optionalDropZone?: boolean;
  placed?: boolean;
}

export interface CircuitWire {
  id: string;
  fromComp: string;
  fromPin: string;
  toComp: string;
  toPin: string;
  color: string;
  netName?: string;
  waypoints?: { x: number; y: number }[];
  highlightedByAi?: boolean;
}

export interface EnvironmentState {
  ambientTempC: number;
  lightLux: number;
  soilMoisturePct: number;
  tiltPitch: number;
  tiltRoll: number;
  batteryPct: number;
  beamBlocked: boolean;
  beamBlockPct: number;
  activePianoKey: number | null;
  trafficPhase: "GREEN" | "YELLOW" | "RED";
  reactionGo: boolean;
  soundEnabled: boolean;
  realisticFailures: boolean;
}

export interface LiveCodeOverrides {
  pwmDutyOverride?: number;
  toneHzOverride?: number;
  delayMsOverride?: number;
  d8Override?: boolean | null;
  lcdLineOverride?: string;
  parsedSummary: string;
  errors: string[];
}

export interface ComponentTelemetry {
  voltageDrop: number;
  nodeVPos: number;
  nodeVNeg: number;
  currentA: number;
  powerW: number;
  tempC: number;
  thermalRatio: number;
  soaWarning: boolean;
  smoking?: boolean;
  fuseTripped?: boolean;
  relayEnergized?: boolean;
  timerRemainingSec?: number;
  timerProgress?: number;
  hornActive?: boolean;
  litIntensity: number;
  stateLabel: string;
  servoAngleDeg?: number;
}

export interface DrcIssue {
  id: string;
  severity: "error" | "warning";
  message: string;
  componentId?: string;
}

export interface BodePoint {
  freqHz: number;
  gainDb: number;
  phaseDeg: number;
}

export interface SimTelemetry {
  nodeVoltages: Record<string, number>;
  stripVoltages: Record<string, number>;
  stripNetIds: Record<string, string>;
  componentStats: Record<string, ComponentTelemetry>;
  wireCurrents: Record<string, { currentA: number; direction: 1 | -1 }>;
  totalCurrentA: number;
  totalPowerW: number;
  supplyVoltageV: number;
  estBatteryHours: number;
  cutoffFreqHz: number;
  drcIssues: DrcIssue[];
  bodeData: BodePoint[];
  monteCarloCurves: number[][];
  waveforms: {
    timeMs: number[];
    ch1Pwm: number[];
    ch2Analog: number[];
    ch3Current: number[];
    ch4Logic: number[];
  };
  i2cDecoded: { addr: string; reg: string; data: string }[];
  mcuPins: { pin: string; mode: string; value: string; level: number }[];
  buzzerActiveHz: number;
}

export interface CanvasDrawing {
  id: string;
  points: { x: number; y: number }[];
  closed?: boolean;
  color?: string;
  width?: number;
  dashed?: boolean;
  fill?: string;
  fillOpacity?: number;
}

export interface CanvasLabel {
  id: string;
  x: number;
  y: number;
  text: string;
  color?: string;
  size?: number;
  bold?: boolean;
}

export interface CircuitProject {
  id: string;
  name: string;
  subtitle: string;
  category: "pro" | "kids" | "mcp";
  difficulty?: "Starter" | "Beginner" | "Intermediate" | "Pro";
  durationMin?: number;
  tags: string[];
  components: CircuitComponent[];
  wires: CircuitWire[];
  drawings?: CanvasDrawing[];
  labels?: CanvasLabel[];
  firmwareCpp: string;
  firmwarePython: string;
  blocks: {
    trigger: string;
    condition: string;
    thresholdValue?: number;
    actions: { color: string; icon: string; text: string }[];
  };
  questSteps?: {
    id: string;
    title: string;
    hint: string;
    checkType:
      | "placed"
      | "beamBlocked"
      | "simRunning"
      | "alwaysDone"
      | "pianoPlayed"
      | "soilWatered"
      | "coolMosfet";
    targetComponentId?: string;
  }[];
  kidExplainer?: string;
}
