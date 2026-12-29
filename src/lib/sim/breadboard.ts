import type { CircuitComponent } from "./types";

export const BB_ORIGIN_X = 115;
export const BB_ORIGIN_Y = 58;
export const BB_COL_START = 34; // world x = 149
export const BB_COL_STEP = 20;
export const BB_COLS = 22;
export const BB_MIN_COLS = 12;
export const BB_MAX_COLS = 44;

export function getBreadboardWidth(cols = BB_COLS): number {
  return 60 + cols * BB_COL_STEP;
}

export const BB_TOP_ROWS = [58, 74, 90, 106, 122]; // world y = 116..180
export const BB_BOT_ROWS = [158, 174, 190, 206, 222]; // world y = 216..280

export const BB_RAIL_YS = {
  RAIL_TOP_POS: 22, // world y = 80
  RAIL_TOP_NEG: 36, // world y = 94
  RAIL_BOT_POS: 240, // world y = 298
  RAIL_BOT_NEG: 254, // world y = 312
} as const;

export function getBreadboardHoleCoords(pinId: string): { x: number; y: number } {
  const [strip, slotStr] = pinId.split("@");
  const slot = Number(slotStr ?? 0);

  if (strip === "RAIL_TOP_POS")
    return { x: BB_ORIGIN_X + BB_COL_START + slot * BB_COL_STEP, y: BB_ORIGIN_Y + BB_RAIL_YS.RAIL_TOP_POS };
  if (strip === "RAIL_TOP_NEG")
    return { x: BB_ORIGIN_X + BB_COL_START + slot * BB_COL_STEP, y: BB_ORIGIN_Y + BB_RAIL_YS.RAIL_TOP_NEG };
  if (strip === "RAIL_BOT_POS")
    return { x: BB_ORIGIN_X + BB_COL_START + slot * BB_COL_STEP, y: BB_ORIGIN_Y + BB_RAIL_YS.RAIL_BOT_POS };
  if (strip === "RAIL_BOT_NEG")
    return { x: BB_ORIGIN_X + BB_COL_START + slot * BB_COL_STEP, y: BB_ORIGIN_Y + BB_RAIL_YS.RAIL_BOT_NEG };

  const match = strip.match(/^COL_(\d+)_(TOP|BOT)$/);
  if (match) {
    const col = Number(match[1]);
    const half = match[2];
    const ys = half === "TOP" ? BB_TOP_ROWS : BB_BOT_ROWS;
    const rowY = ys[Math.max(0, Math.min(ys.length - 1, slot))];
    return { x: BB_ORIGIN_X + BB_COL_START + col * BB_COL_STEP, y: BB_ORIGIN_Y + rowY };
  }
  return { x: BB_ORIGIN_X + BB_COL_START, y: BB_ORIGIN_Y + BB_RAIL_YS.RAIL_TOP_POS };
}

function getBasePinOffset(comp: CircuitComponent, pin: string): { dx: number; dy: number } {
  const idx = Math.max(0, comp.pins.indexOf(pin));
  switch (comp.kind) {
    case "mcu":
    case "rpi_pico":
    case "arduino_uno": {
      const half = Math.ceil(comp.pins.length / 2);
      if (comp.pins.length <= 4) {
        return { dx: -48, dy: -36 + idx * 24 };
      }
      const isLeft = idx < half;
      const row = isLeft ? idx : idx - half;
      const step = 100 / Math.max(1, half - 1);
      return { dx: isLeft ? -48 : 48, dy: -46 + row * step };
    }
    case "vsource":
    case "solar_panel":
      return { dx: idx === 0 ? -44 : 44, dy: 0 };
    case "battery_aa":
      return { dx: idx === 0 ? 44 : -44, dy: 0 };
    case "battery_4aa":
      return { dx: idx === 0 ? -18 : 18, dy: -42 };
    case "battery_coin":
      return { dx: idx === 0 ? 32 : -32, dy: 0 };
    case "battery_lipo":
      return { dx: idx === 0 ? -18 : 18, dy: -38 };
    case "battery_9v":
      return { dx: idx === 0 ? -18 : 18, dy: -42 };
    case "battery_car":
      return { dx: idx === 0 ? -24 : 24, dy: -38 };
    case "mosfet":
    case "bjt":
    case "reg_7805":
    case "buck_converter":
    case "temp_sensor":
    case "potentiometer":
    case "oled":
    case "ultrasonic":
    case "servo":
    case "pir_sensor":
    case "sound_sensor":
    case "joystick":
    case "neopixel":
      return { dx: -20 + idx * 20, dy: 32 };
    case "rgb_led":
    case "keypad":
      return { dx: -30 + idx * 20, dy: 28 };
    case "lcd_16x2":
      return { dx: -20 + idx * 20, dy: 30 };
    case "led_matrix":
      return { dx: -20 + idx * 20, dy: 32 };
    case "opamp":
    case "ic_555":
    case "logic_and":
    case "logic_or":
    case "logic_xor":
      return { dx: -20 + idx * 20, dy: 24 };
    case "logic_not":
      return { dx: idx === 0 ? -20 : 20, dy: 24 };
    case "ic_l293d":
    case "relay":
    case "delay_timer":
    case "dip_switch":
      return { dx: -30 + idx * 20, dy: 24 };
    case "relay_12v_spdt":
    case "oneshot_timer":
      return { dx: -40 + idx * 20, dy: 28 };
    case "dual_door_sensor":
    case "ignition_switch":
      return { dx: -30 + idx * 20, dy: 26 };
    case "fuse_box":
      return { dx: -50 + idx * 20, dy: 30 };
    case "led_12v":
    case "blade_fuse":
      return { dx: idx === 0 ? -30 : 30, dy: 0 };
    case "motor":
    case "switch":
    case "button":
    case "seven_seg":
    case "buzzer":
    case "car_horn":
    case "incandescent_lamp":
    case "resistor":
    case "capacitor":
    case "supercapacitor":
    case "inductor":
    case "led":
    case "diode":
    case "zener":
    case "fuse":
    case "ldr":
      return { dx: idx === 0 ? -30 : 30, dy: 0 };
    case "moisture":
      return { dx: idx === 0 ? -10 : 10, dy: -34 };
    case "ground":
      return { dx: 0, dy: -16 };
    default:
      return { dx: idx === 0 ? -30 : 30, dy: 0 };
  }
}

/**
 * Exact pin offset relative to component center (c.x, c.y), accounting for 90° rotation!
 * Vertical 2-pin parts (90°/270°) use ±32px so they span 4 rows OR bridge cleanly across the center trench!
 */
export function getPinOffset(comp: CircuitComponent, pin: string): { dx: number; dy: number } {
  const base = getBasePinOffset(comp, pin);
  const rot = ((comp.rotation ?? 0) % 360 + 360) % 360;
  if (rot === 0) return base;

  const isAxialTwoPin = comp.pins.length === 2 && base.dy === 0 && Math.abs(base.dx) === 30;
  if (rot === 90) {
    return isAxialTwoPin ? { dx: 0, dy: base.dx > 0 ? 32 : -32 } : { dx: -base.dy, dy: base.dx };
  }
  if (rot === 180) {
    return { dx: -base.dx, dy: -base.dy };
  }
  if (rot === 270) {
    return isAxialTwoPin ? { dx: 0, dy: base.dx > 0 ? -32 : 32 } : { dx: base.dy, dy: -base.dx };
  }
  return base;
}

export interface PluggedHoleMatch {
  strip: string;
  pinId: string;
  holeX: number;
  holeY: number;
}

export function findPluggedBreadboardHole(
  px: number,
  py: number,
  tolX = 8.5,
  tolY = 7.5,
  cols = BB_MAX_COLS
): PluggedHoleMatch | null {
  const relX = px - BB_ORIGIN_X;
  const relY = py - BB_ORIGIN_Y;

  const colFloat = (relX - BB_COL_START) / BB_COL_STEP;
  const col = Math.round(colFloat);
  if (col < 0 || col >= cols) return null;

  const holeRelX = BB_COL_START + col * BB_COL_STEP;
  if (Math.abs(relX - holeRelX) > tolX) return null;
  const holeX = BB_ORIGIN_X + holeRelX;

  for (const [strip, ry] of Object.entries(BB_RAIL_YS)) {
    if (Math.abs(relY - ry) <= tolY) {
      return { strip, pinId: `${strip}@${col}`, holeX, holeY: BB_ORIGIN_Y + ry };
    }
  }

  for (let r = 0; r < BB_TOP_ROWS.length; r++) {
    const ry = BB_TOP_ROWS[r];
    if (Math.abs(relY - ry) <= tolY) {
      const strip = `COL_${col}_TOP`;
      return { strip, pinId: `${strip}@${r}`, holeX, holeY: BB_ORIGIN_Y + ry };
    }
  }

  for (let r = 0; r < BB_BOT_ROWS.length; r++) {
    const ry = BB_BOT_ROWS[r];
    if (Math.abs(relY - ry) <= tolY) {
      const strip = `COL_${col}_BOT`;
      return { strip, pinId: `${strip}@${r}`, holeX, holeY: BB_ORIGIN_Y + ry };
    }
  }

  return null;
}

export function canAutoPlugIntoBreadboard(kind: CircuitComponent["kind"]): boolean {
  return ![
    "vsource",
    "battery_aa",
    "battery_4aa",
    "battery_lipo",
    "battery_9v",
    "battery_car",
    "solar_panel",
    "car_horn",
    "mcu",
    "rpi_pico",
    "arduino_uno",
    "ground",
    "motor",
    "moisture",
    "lcd_16x2",
    "keypad",
  ].includes(kind);
}

export function snapComponentToBreadboard(
  comp: CircuitComponent,
  cx: number,
  cy: number,
  cols = BB_COLS
): { x: number; y: number } {
  const bbWidth = getBreadboardWidth(cols);
  const maxWorldX = Math.max(762, BB_ORIGIN_X + bbWidth + 180);

  if (!canAutoPlugIntoBreadboard(comp.kind) || comp.pins.length === 0) {
    return {
      x: Math.max(58, Math.min(maxWorldX, Math.round(cx / 10) * 10)),
      y: Math.max(56, Math.min(355, Math.round(cy / 10) * 10)),
    };
  }

  const p0 = getPinOffset(comp, comp.pins[0]);
  const pinX = cx + p0.dx;
  const pinY = cy + p0.dy;

  const relX = pinX - BB_ORIGIN_X;
  const relY = pinY - BB_ORIGIN_Y;

  if (relX >= 18 && relX <= bbWidth - 18 && relY >= 12 && relY <= 264) {
    const col = Math.max(0, Math.min(cols - 1, Math.round((relX - BB_COL_START) / BB_COL_STEP)));
    const targetPinX = BB_ORIGIN_X + BB_COL_START + col * BB_COL_STEP;

    const allRowYs = [
      BB_RAIL_YS.RAIL_TOP_POS,
      BB_RAIL_YS.RAIL_TOP_NEG,
      ...BB_TOP_ROWS,
      ...BB_BOT_ROWS,
      BB_RAIL_YS.RAIL_BOT_POS,
      BB_RAIL_YS.RAIL_BOT_NEG,
    ];
    let bestRowY = allRowYs[0];
    let bestDist = Infinity;
    for (const ry of allRowYs) {
      const d = Math.abs(relY - ry);
      if (d < bestDist) {
        bestDist = d;
        bestRowY = ry;
      }
    }
    const targetPinY = BB_ORIGIN_Y + bestRowY;
    return {
      x: targetPinX - p0.dx,
      y: targetPinY - p0.dy,
    };
  }

  return {
    x: Math.max(58, Math.min(maxWorldX, Math.round(cx / 10) * 10)),
    y: Math.max(56, Math.min(355, Math.round(cy / 10) * 10)),
  };
}
