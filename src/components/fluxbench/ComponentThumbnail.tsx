"use client";

import React from "react";
import type { ComponentKind } from "@/lib/sim/types";

interface ComponentThumbnailProps {
  kind: ComponentKind;
  ledColor?: string;
  className?: string;
}

/**
 * Renders the EXACT same visual silhouette used on the FluxBench Breadboard canvas
 * so users recognize every component instantly in the bottom Component Tray and Guide!
 */
export function ComponentThumbnail({
  kind,
  ledColor = "emerald",
  className = "w-14 h-11",
}: ComponentThumbnailProps) {
  const ledHex =
    ledColor === "rose"
      ? "#f43f5e"
      : ledColor === "amber"
      ? "#f59e0b"
      : ledColor === "cyan"
      ? "#22d3ee"
      : ledColor === "violet"
      ? "#a855f7"
      : "#10b981";

  return (
    <svg viewBox="-52 -36 104 72" className={`${className} shrink-0`} aria-hidden="true">
      {kind === "battery_aa" && (
        <g>
          <line x1="-42" y1="0" x2="-30" y2="0" stroke="#3b82f6" strokeWidth="3.5" />
          <line x1="30" y1="0" x2="42" y2="0" stroke="#ef4444" strokeWidth="3.5" />
          <rect x="-32" y="-13" width="60" height="26" rx="5" fill="#18181b" stroke="#52525b" strokeWidth="1.5" />
          <rect x="8" y="-13" width="20" height="26" rx="4" fill="#d97706" />
          <rect x="28" y="-6" width="5" height="12" rx="1.5" fill="#cbd5e1" />
          <text x="-8" y="3.5" textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontWeight="700" fontFamily="monospace">AA</text>
          <text x="18" y="3.5" textAnchor="middle" fill="#0f172a" fontSize="10" fontWeight="900">+</text>
        </g>
      )}

      {kind === "battery_coin" && (
        <g>
          <line x1="-34" y1="0" x2="-20" y2="0" stroke="#3b82f6" strokeWidth="3" />
          <line x1="20" y1="0" x2="34" y2="0" stroke="#ef4444" strokeWidth="3" />
          <circle cx="0" cy="0" r="21" fill="#cbd5e1" stroke="#64748b" strokeWidth="2" />
          <circle cx="0" cy="0" r="15" fill="#e2e8f0" stroke="#94a3b8" />
          <text x="0" y="3" textAnchor="middle" fill="#0f172a" fontSize="8.5" fontWeight="800" fontFamily="monospace">3V+</text>
        </g>
      )}

      {kind === "battery_lipo" && (
        <g>
          <path d="M -9 -20 C -9 -28, -16 -26, -16 -32" fill="none" stroke="#ef4444" strokeWidth="3" />
          <path d="M 9 -20 C 9 -28, 16 -26, 16 -32" fill="none" stroke="#3b82f6" strokeWidth="3" />
          <rect x="-24" y="-20" width="48" height="44" rx="6" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.8" />
          <rect x="-24" y="-20" width="48" height="8" rx="2" fill="#eab308" />
          <text x="0" y="6" textAnchor="middle" fill="#0f172a" fontSize="9" fontWeight="800" fontFamily="monospace">3.7V</text>
        </g>
      )}

      {kind === "battery_9v" && (
        <g>
          <line x1="-11" y1="-22" x2="-15" y2="-32" stroke="#ef4444" strokeWidth="3" />
          <line x1="11" y1="-22" x2="15" y2="-32" stroke="#3b82f6" strokeWidth="3" />
          <rect x="-20" y="-22" width="40" height="48" rx="6" fill="#0f172a" stroke="#475569" strokeWidth="1.8" />
          <rect x="-20" y="-22" width="40" height="14" rx="4" fill="#ca8a04" />
          <text x="0" y="12" textAnchor="middle" fill="#fef08a" fontSize="13" fontWeight="800" fontFamily="monospace">9V</text>
        </g>
      )}

      {kind === "vsource" && (
        <g>
          <line x1="-44" y1="0" x2="-34" y2="0" stroke="#ef4444" strokeWidth="3.5" />
          <line x1="34" y1="0" x2="44" y2="0" stroke="#3b82f6" strokeWidth="3.5" />
          <rect x="-34" y="-22" width="68" height="44" rx="8" fill="#1e293b" stroke="#22d3ee" strokeWidth="2" />
          <text x="0" y="1" textAnchor="middle" fill="#22d3ee" fontSize="11" fontWeight="800" fontFamily="monospace">PSU</text>
          <text x="0" y="13" textAnchor="middle" fill="#94a3b8" fontSize="7.5" fontFamily="monospace">5-20V</text>
        </g>
      )}

      {kind === "relay_12v_spdt" && (
        <g>
          <rect x="-38" y="-22" width="76" height="44" rx="7" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
          <text x="0" y="-4" textAnchor="middle" fill="#38bdf8" fontSize="9.5" fontWeight="900" fontFamily="monospace">12V SPDT</text>
          <text x="0" y="9" textAnchor="middle" fill="#cbd5e1" fontSize="7.5" fontFamily="monospace">30·87a·87</text>
          <text x="0" y="18" textAnchor="middle" fill="#94a3b8" fontSize="6.5" fontFamily="monospace">86+ / 85−</text>
        </g>
      )}

      {kind === "oneshot_timer" && (
        <g>
          <rect x="-40" y="-22" width="80" height="44" rx="7" fill="#172554" stroke="#f59e0b" strokeWidth="2" />
          <text x="0" y="-4" textAnchor="middle" fill="#fcd34d" fontSize="9" fontWeight="900" fontFamily="monospace">1-SHOT T1</text>
          <text x="0" y="9" textAnchor="middle" fill="#e0f2fe" fontSize="7.5" fontFamily="monospace">60s LOCKOUT</text>
          <text x="0" y="18" textAnchor="middle" fill="#94a3b8" fontSize="6.5" fontFamily="monospace">V+·G·TR·C·NO</text>
        </g>
      )}

      {kind === "dual_door_sensor" && (
        <g>
          <rect x="-38" y="-18" width="46" height="36" rx="5" fill="#1e293b" stroke="#22d3ee" strokeWidth="1.8" />
          <rect x="18" y="-14" width="18" height="28" rx="4" fill="#334155" stroke="#f43f5e" strokeWidth="1.8" />
          <line x1="8" y1="0" x2="18" y2="0" stroke="#94a3b8" strokeDasharray="2 2" strokeWidth="1.5" />
          <text x="-15" y="-2" textAnchor="middle" fill="#67e8f9" fontSize="7.5" fontWeight="800" fontFamily="monospace">REED</text>
          <text x="-15" y="9" textAnchor="middle" fill="#cbd5e1" fontSize="6.5" fontFamily="monospace">A + B</text>
          <text x="27" y="3" textAnchor="middle" fill="#fda4af" fontSize="7" fontWeight="800">N/S</text>
        </g>
      )}

      {kind === "ignition_switch" && (
        <g>
          <circle cx="0" cy="0" r="22" fill="#1e293b" stroke="#f59e0b" strokeWidth="2.2" />
          <circle cx="0" cy="0" r="14" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />
          <line x1="0" y1="0" x2="10" y2="-10" stroke="#fcd34d" strokeWidth="3.5" strokeLinecap="round" />
          <text x="0" y="30" textAnchor="middle" fill="#fcd34d" fontSize="7" fontWeight="800" fontFamily="monospace">OFF·ACC·RUN·ST</text>
        </g>
      )}

      {kind === "led_12v" && (
        <g>
          <line x1="-38" y1="0" x2="-18" y2="0" stroke="#ef4444" strokeWidth="3" />
          <line x1="18" y1="0" x2="38" y2="0" stroke="#3b82f6" strokeWidth="3" />
          <circle cx="0" cy="0" r="17" fill="#450a0a" stroke="#f43f5e" strokeWidth="2.5" />
          <circle cx="0" cy="0" r="10" fill="#ef4444" />
          <text x="0" y="3" textAnchor="middle" fill="#fff" fontSize="7" fontWeight="900" fontFamily="monospace">12V</text>
        </g>
      )}

      {kind === "blade_fuse" && (
        <g>
          <line x1="-38" y1="0" x2="-22" y2="0" stroke="#94a3b8" strokeWidth="3.5" />
          <line x1="22" y1="0" x2="38" y2="0" stroke="#94a3b8" strokeWidth="3.5" />
          <rect x="-22" y="-14" width="44" height="28" rx="5" fill="#7c3aed" stroke="#c4b5fd" strokeWidth="2" />
          <text x="0" y="3.5" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="900" fontFamily="monospace">FUSE</text>
        </g>
      )}

      {kind === "fuse_box" && (
        <g>
          <rect x="-46" y="-22" width="92" height="44" rx="7" fill="#0f172a" stroke="#475569" strokeWidth="2" />
          <rect x="-36" y="-13" width="20" height="18" rx="3" fill="#475569" stroke="#cbd5e1" strokeWidth="1.2" />
          <text x="-26" y="-2" textAnchor="middle" fill="#ffffff" fontSize="6.5" fontWeight="900" fontFamily="monospace">F1</text>
          <rect x="-10" y="-13" width="20" height="18" rx="3" fill="#7c3aed" stroke="#c4b5fd" strokeWidth="1.2" />
          <text x="0" y="-2" textAnchor="middle" fill="#ffffff" fontSize="6.5" fontWeight="900" fontFamily="monospace">F2</text>
          <rect x="16" y="-13" width="20" height="18" rx="3" fill="#d97706" stroke="#fde68a" strokeWidth="1.2" />
          <text x="26" y="-2" textAnchor="middle" fill="#ffffff" fontSize="6.5" fontWeight="900" fontFamily="monospace">F3</text>
          <text x="0" y="16" textAnchor="middle" fill="#94a3b8" fontSize="6.2" fontWeight="800" fontFamily="monospace">B+ • IGN • F1-3 • GND</text>
        </g>
      )}

      {kind === "breadboard" && (
        <g>
          <rect x="-44" y="-22" width="88" height="44" rx="6" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
          <line x1="-38" y1="-15" x2="38" y2="-15" stroke="#ef4444" strokeWidth="2" />
          <line x1="-38" y1="-10" x2="38" y2="-10" stroke="#3b82f6" strokeWidth="2" />
          <line x1="-38" y1="10" x2="38" y2="10" stroke="#ef4444" strokeWidth="2" />
          <line x1="-38" y1="15" x2="38" y2="15" stroke="#3b82f6" strokeWidth="2" />
          <rect x="-38" y="-2.5" width="76" height="5" rx="2" fill="#cbd5e1" />
          {[-28, -14, 0, 14, 28].map((hx) => (
            <g key={hx}>
              <circle cx={hx} cy="-6" r="1.4" fill="#475569" />
              <circle cx={hx} cy="6" r="1.4" fill="#475569" />
            </g>
          ))}
        </g>
      )}

      {kind === "ground" && (
        <g>
          <line x1="0" y1="-20" x2="0" y2="0" stroke="#94a3b8" strokeWidth="3" />
          <line x1="-20" y1="0" x2="20" y2="0" stroke="#3b82f6" strokeWidth="3" />
          <line x1="-13" y1="8" x2="13" y2="8" stroke="#3b82f6" strokeWidth="3" />
          <line x1="-6" y1="16" x2="6" y2="16" stroke="#3b82f6" strokeWidth="3" />
        </g>
      )}

      {kind === "resistor" && (
        <g>
          <line x1="-40" y1="0" x2="40" y2="0" stroke="#94a3b8" strokeWidth="3.5" />
          <rect x="-24" y="-10" width="48" height="20" rx="7" fill="#e6cfa5" stroke="#92400e" strokeWidth="1.5" />
          <rect x="-14" y="-10" width="5" height="20" fill="#f97316" />
          <rect x="-4" y="-10" width="5" height="20" fill="#f97316" />
          <rect x="6" y="-10" width="5" height="20" fill="#78350f" />
          <rect x="16" y="-10" width="3" height="20" fill="#eab308" />
        </g>
      )}

      {kind === "capacitor" && (
        <g>
          <line x1="-34" y1="0" x2="34" y2="0" stroke="#94a3b8" strokeWidth="3" />
          <rect x="-15" y="-21" width="30" height="42" rx="8" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1.8" />
          <rect x="6" y="-21" width="6" height="42" fill="#dbeafe" opacity="0.65" />
          <text x="-3" y="4" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontFamily="monospace">10µ</text>
        </g>
      )}

      {kind === "inductor" && (
        <g>
          <line x1="-38" y1="0" x2="38" y2="0" stroke="#94a3b8" strokeWidth="3" />
          <circle cx="0" cy="0" r="22" fill="#334155" stroke="#b45309" strokeWidth="6" strokeDasharray="6 3" />
          <circle cx="0" cy="0" r="9" fill="#0f172a" />
        </g>
      )}

      {kind === "potentiometer" && (
        <g>
          <rect x="-22" y="-22" width="44" height="44" rx="9" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="1.8" />
          <circle cx="0" cy="0" r="15" fill="#cbd5e1" stroke="#475569" strokeWidth="2" />
          <line x1="0" y1="0" x2="9" y2="-9" stroke="#0f172a" strokeWidth="3.2" strokeLinecap="round" />
        </g>
      )}

      {kind === "switch" && (
        <g>
          <line x1="-40" y1="0" x2="40" y2="0" stroke="#94a3b8" strokeWidth="3" />
          <rect x="-26" y="-15" width="52" height="30" rx="8" fill="#1e293b" stroke="#10b981" strokeWidth="2" />
          <rect x="-17" y="-7" width="34" height="14" rx="6" fill="#0f172a" />
          <rect x="0" y="-8" width="16" height="16" rx="4" fill="#10b981" />
        </g>
      )}

      {kind === "button" && (
        <g>
          <line x1="-38" y1="0" x2="38" y2="0" stroke="#94a3b8" strokeWidth="3" />
          <rect x="-24" y="-20" width="48" height="40" rx="8" fill="#1e293b" stroke="#eab308" strokeWidth="2" />
          <circle cx="0" cy="0" r="12" fill="#f59e0b" stroke="#fef08a" strokeWidth="2" />
        </g>
      )}

      {kind === "diode" && (
        <g>
          <line x1="-40" y1="0" x2="40" y2="0" stroke="#94a3b8" strokeWidth="3" />
          <rect x="-20" y="-9" width="40" height="18" rx="4" fill="#18181b" stroke="#64748b" strokeWidth="1.5" />
          <rect x="8" y="-9" width="5" height="18" fill="#e2e8f0" />
        </g>
      )}

      {kind === "led" && (
        <g>
          <line x1="-36" y1="0" x2="36" y2="0" stroke="#94a3b8" strokeWidth="2.8" />
          <circle cx="0" cy="0" r="20" fill={ledHex} opacity="0.28" />
          <circle cx="0" cy="0" r="14" fill={ledHex} stroke="#ffffff" strokeOpacity="0.7" strokeWidth="1.8" />
          <circle cx="-5" cy="-5" r="3.5" fill="#ffffff" opacity="0.7" />
        </g>
      )}

      {kind === "rgb_led" && (
        <g>
          <circle cx="0" cy="0" r="19" fill="#a855f7" opacity="0.25" />
          <circle cx="0" cy="0" r="14" fill="#e2e8f0" stroke="#a855f7" strokeWidth="2" />
          <circle cx="-4" cy="-3" r="4" fill="#f43f5e" />
          <circle cx="4" cy="-3" r="4" fill="#10b981" />
          <circle cx="0" cy="4" r="4" fill="#38bdf8" />
        </g>
      )}

      {kind === "mosfet" && (
        <g>
          <rect x="-18" y="-28" width="36" height="14" rx="2" fill="#94a3b8" />
          <circle cx="0" cy="-21" r="4" fill="#1e293b" />
          <rect x="-18" y="-14" width="36" height="28" rx="3" fill="#1e293b" stroke="#475569" strokeWidth="1.8" />
          <text x="0" y="3" textAnchor="middle" fill="#cbd5e1" fontSize="9" fontFamily="monospace">MOS</text>
          <line x1="-12" y1="14" x2="-12" y2="28" stroke="#cbd5e1" strokeWidth="2.5" />
          <line x1="0" y1="14" x2="0" y2="28" stroke="#cbd5e1" strokeWidth="2.5" />
          <line x1="12" y1="14" x2="12" y2="28" stroke="#cbd5e1" strokeWidth="2.5" />
        </g>
      )}

      {kind === "bjt" && (
        <g>
          <path d="M -18 10 A 18 18 0 1 1 18 10 Z" fill="#18181b" stroke="#64748b" strokeWidth="2" />
          <text x="0" y="3" textAnchor="middle" fill="#cbd5e1" fontSize="8.5" fontFamily="monospace">NPN</text>
          <line x1="-12" y1="10" x2="-12" y2="26" stroke="#cbd5e1" strokeWidth="2.5" />
          <line x1="0" y1="10" x2="0" y2="26" stroke="#cbd5e1" strokeWidth="2.5" />
          <line x1="12" y1="10" x2="12" y2="26" stroke="#cbd5e1" strokeWidth="2.5" />
        </g>
      )}

      {kind === "opamp" && (
        <g>
          <rect x="-28" y="-18" width="56" height="36" rx="4" fill="#18181b" stroke="#475569" strokeWidth="2" />
          <text x="0" y="3" textAnchor="middle" fill="#e2e8f0" fontSize="9.5" fontFamily="monospace">LM358</text>
          {[-18, -6, 6, 18].map((lx) => (
            <g key={lx}>
              <rect x={lx - 2} y="-24" width="4" height="6" fill="#cbd5e1" />
              <rect x={lx - 2} y="18" width="4" height="6" fill="#cbd5e1" />
            </g>
          ))}
        </g>
      )}

      {(kind === "mcu" || kind === "rpi_pico" || kind === "arduino_uno") && (
        <g>
          <rect
            x="-36"
            y="-24"
            width="72"
            height="48"
            rx="8"
            fill={kind === "rpi_pico" ? "#065f46" : kind === "arduino_uno" ? "#0e7490" : "#181d27"}
            stroke={kind === "rpi_pico" ? "#10b981" : kind === "arduino_uno" ? "#22d3ee" : "#64748b"}
            strokeWidth="2"
          />
          <rect x="-18" y="-12" width="36" height="24" rx="4" fill={kind === "rpi_pico" ? "#0f172a" : "#cbd5e1"} />
          <text
            x="0"
            y="3"
            textAnchor="middle"
            fill={kind === "rpi_pico" ? "#34d399" : "#0f172a"}
            fontSize="8.5"
            fontWeight="800"
            fontFamily="monospace"
          >
            {kind === "rpi_pico" ? "PICO" : kind === "arduino_uno" ? "UNO" : "ESP32"}
          </text>
        </g>
      )}

      {kind === "ldr" && (
        <g>
          <line x1="-36" y1="0" x2="36" y2="0" stroke="#94a3b8" strokeWidth="2.8" />
          <circle cx="0" cy="0" r="18" fill="#fef3c7" stroke="#d97706" strokeWidth="2.5" />
          <path d="M -9 -4 Q 0 -10, 9 -4 Q 0 2, -9 6 Q 0 10, 9 6" fill="none" stroke="#b45309" strokeWidth="2.2" />
        </g>
      )}

      {kind === "temp_sensor" && (
        <g>
          <path d="M -18 10 A 18 18 0 1 1 18 10 Z" fill="#1e293b" stroke="#f59e0b" strokeWidth="2" />
          <text x="0" y="3" textAnchor="middle" fill="#fde047" fontSize="8" fontFamily="monospace">TMP36</text>
          <line x1="-12" y1="10" x2="-12" y2="26" stroke="#cbd5e1" strokeWidth="2.5" />
          <line x1="0" y1="10" x2="0" y2="26" stroke="#cbd5e1" strokeWidth="2.5" />
          <line x1="12" y1="10" x2="12" y2="26" stroke="#cbd5e1" strokeWidth="2.5" />
        </g>
      )}

      {kind === "ultrasonic" && (
        <g>
          <rect x="-36" y="-19" width="72" height="38" rx="6" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1.8" />
          <circle cx="-16" cy="0" r="12" fill="#cbd5e1" stroke="#475569" strokeWidth="2" />
          <circle cx="16" cy="0" r="12" fill="#cbd5e1" stroke="#475569" strokeWidth="2" />
          <circle cx="-16" cy="0" r="5" fill="#334155" />
          <circle cx="16" cy="0" r="5" fill="#334155" />
        </g>
      )}

      {kind === "moisture" && (
        <g>
          <rect x="-20" y="-26" width="40" height="20" rx="4" fill="#1e293b" stroke="#64748b" strokeWidth="1.6" />
          <rect x="-13" y="-6" width="9" height="32" rx="3" fill="#cbd5e1" />
          <rect x="4" y="-6" width="9" height="32" rx="3" fill="#cbd5e1" />
        </g>
      )}

      {kind === "buzzer" && (
        <g>
          <circle cx="0" cy="0" r="22" fill="#1e293b" stroke="#64748b" strokeWidth="2.2" />
          <circle cx="0" cy="0" r="7" fill="#475569" stroke="#cbd5e1" strokeWidth="1.8" />
        </g>
      )}

      {kind === "motor" && (
        <g>
          <circle cx="0" cy="0" r="23" fill="#64748b" stroke="#cbd5e1" strokeWidth="2.2" />
          <line x1="-13" y1="0" x2="13" y2="0" stroke="#22d3ee" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="0" y1="-13" x2="0" y2="13" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="0" cy="0" r="5" fill="#0f172a" />
        </g>
      )}

      {kind === "servo" && (
        <g>
          <rect x="-28" y="-17" width="56" height="34" rx="5" fill="#2563eb" stroke="#93c5fd" strokeWidth="1.8" />
          <rect x="6" y="-26" width="8" height="28" rx="4" fill="#f8fafc" stroke="#94a3b8" />
          <circle cx="10" cy="-2" r="5" fill="#cbd5e1" />
        </g>
      )}

      {kind === "oled" && (
        <g>
          <rect x="-36" y="-24" width="72" height="48" rx="7" fill="#1d4ed8" stroke="#3b82f6" strokeWidth="1.6" />
          <rect x="-29" y="-17" width="58" height="34" rx="3" fill="#020617" />
          <path d="M -22 5 Q -16 -9, -10 5 T 2 5 T 14 5 T 22 5" fill="none" stroke="#22d3ee" strokeWidth="2.2" />
        </g>
      )}

      {kind === "seven_seg" && (
        <g>
          <rect x="-22" y="-26" width="44" height="52" rx="6" fill="#0f172a" stroke="#475569" strokeWidth="2" />
          <text x="0" y="12" textAnchor="middle" fill="#f43f5e" fontSize="30" fontWeight="800" fontFamily="monospace">8</text>
        </g>
      )}

      {kind === "battery_4aa" && (
        <g>
          <line x1="-11" y1="-22" x2="-15" y2="-32" stroke="#ef4444" strokeWidth="3" />
          <line x1="11" y1="-22" x2="15" y2="-32" stroke="#3b82f6" strokeWidth="3" />
          <rect x="-28" y="-22" width="56" height="48" rx="6" fill="#18181b" stroke="#52525b" strokeWidth="1.8" />
          {[-18, -6, 6, 18].map((bx) => (
            <g key={bx}>
              <rect x={bx - 4.5} y="-16" width="9" height="36" rx="2" fill="#27272a" stroke="#71717a" strokeWidth="0.9" />
              <rect x={bx - 4.5} y="-16" width="9" height="10" rx="1.5" fill="#d97706" />
            </g>
          ))}
          <text x="0" y="12" textAnchor="middle" fill="#fef08a" fontSize="9.5" fontWeight="800" fontFamily="monospace">6V 4×AA</text>
        </g>
      )}

      {kind === "solar_panel" && (
        <g>
          <line x1="-42" y1="0" x2="-34" y2="0" stroke="#ef4444" strokeWidth="3" />
          <line x1="34" y1="0" x2="42" y2="0" stroke="#3b82f6" strokeWidth="3" />
          <rect x="-34" y="-22" width="68" height="44" rx="5" fill="#1e3a8a" stroke="#93c5fd" strokeWidth="2" />
          <line x1="-12" y1="-22" x2="-12" y2="22" stroke="#60a5fa" strokeWidth="1" opacity="0.7" />
          <line x1="12" y1="-22" x2="12" y2="22" stroke="#60a5fa" strokeWidth="1" opacity="0.7" />
          <line x1="-34" y1="-7" x2="34" y2="-7" stroke="#60a5fa" strokeWidth="1" opacity="0.7" />
          <line x1="-34" y1="7" x2="34" y2="7" stroke="#60a5fa" strokeWidth="1" opacity="0.7" />
          <text x="0" y="4" textAnchor="middle" fill="#fef08a" fontSize="9" fontWeight="800" fontFamily="monospace">SOLAR</text>
        </g>
      )}

      {kind === "fuse" && (
        <g>
          <line x1="-40" y1="0" x2="40" y2="0" stroke="#94a3b8" strokeWidth="3" />
          <rect x="-26" y="-10" width="52" height="20" rx="5" fill="#cbd5e1" fillOpacity="0.22" stroke="#94a3b8" strokeWidth="1.6" />
          <rect x="-26" y="-10" width="11" height="20" rx="2" fill="#cbd5e1" />
          <rect x="15" y="-10" width="11" height="20" rx="2" fill="#cbd5e1" />
          <path d="M -15 0 Q -7 -5, 0 0 Q 7 5, 15 0" fill="none" stroke="#f59e0b" strokeWidth="2.2" />
        </g>
      )}

      {kind === "zener" && (
        <g>
          <line x1="-40" y1="0" x2="40" y2="0" stroke="#94a3b8" strokeWidth="3" />
          <rect x="-20" y="-9" width="40" height="18" rx="4" fill="#ea580c" stroke="#fed7aa" strokeWidth="1.5" />
          <rect x="8" y="-9" width="5" height="18" fill="#0f172a" />
          <text x="-3" y="3" textAnchor="middle" fill="#fff7ed" fontSize="8" fontWeight="800" fontFamily="monospace">5.1V</text>
        </g>
      )}

      {kind === "ic_555" && (
        <g>
          <rect x="-28" y="-18" width="56" height="36" rx="4" fill="#18181b" stroke="#64748b" strokeWidth="2" />
          <text x="0" y="4" textAnchor="middle" fill="#38bdf8" fontSize="10" fontWeight="800" fontFamily="monospace">NE555</text>
          {[-18, -6, 6, 18].map((lx) => (
            <g key={lx}>
              <rect x={lx - 2} y="-24" width="4" height="6" fill="#cbd5e1" />
              <rect x={lx - 2} y="18" width="4" height="6" fill="#cbd5e1" />
            </g>
          ))}
        </g>
      )}

      {kind === "ic_l293d" && (
        <g>
          <rect x="-32" y="-18" width="64" height="36" rx="4" fill="#18181b" stroke="#8b5cf6" strokeWidth="2" />
          <text x="0" y="4" textAnchor="middle" fill="#c4b5fd" fontSize="9.5" fontWeight="800" fontFamily="monospace">L293D</text>
          {[-22, -11, 0, 11, 22].map((lx) => (
            <g key={lx}>
              <rect x={lx - 2} y="-24" width="4" height="6" fill="#cbd5e1" />
              <rect x={lx - 2} y="18" width="4" height="6" fill="#cbd5e1" />
            </g>
          ))}
        </g>
      )}

      {kind === "reg_7805" && (
        <g>
          <rect x="-18" y="-28" width="36" height="14" rx="2" fill="#94a3b8" />
          <circle cx="0" cy="-21" r="4" fill="#1e293b" />
          <rect x="-18" y="-14" width="36" height="28" rx="3" fill="#0f172a" stroke="#22d3ee" strokeWidth="1.8" />
          <text x="0" y="4" textAnchor="middle" fill="#67e8f9" fontSize="9" fontWeight="800" fontFamily="monospace">7805</text>
          <line x1="-12" y1="14" x2="-12" y2="28" stroke="#cbd5e1" strokeWidth="2.5" />
          <line x1="0" y1="14" x2="0" y2="28" stroke="#cbd5e1" strokeWidth="2.5" />
          <line x1="12" y1="14" x2="12" y2="28" stroke="#cbd5e1" strokeWidth="2.5" />
        </g>
      )}

      {(kind === "logic_and" || kind === "logic_or" || kind === "logic_not" || kind === "logic_xor") && (
        <g>
          <rect x="-28" y="-18" width="56" height="36" rx="6" fill="#0f172a" stroke="#10b981" strokeWidth="2" />
          <text x="0" y="4" textAnchor="middle" fill="#34d399" fontSize="10.5" fontWeight="800" fontFamily="monospace">
            {kind === "logic_and" ? "AND" : kind === "logic_or" ? "OR" : kind === "logic_not" ? "NOT" : "XOR"}
          </text>
          <line x1="-38" y1="-8" x2="-28" y2="-8" stroke="#cbd5e1" strokeWidth="2.5" />
          {kind !== "logic_not" && <line x1="-38" y1="8" x2="-28" y2="8" stroke="#cbd5e1" strokeWidth="2.5" />}
          <line x1="28" y1="0" x2="38" y2="0" stroke="#22d3ee" strokeWidth="2.5" />
        </g>
      )}

      {kind === "neopixel" && (
        <g>
          <circle cx="0" cy="0" r="22" fill="#0f172a" stroke="#64748b" strokeWidth="2" />
          <circle cx="0" cy="0" r="10" fill="#1e293b" />
          {["#f43f5e", "#f59e0b", "#eab308", "#10b981", "#22d3ee", "#3b82f6", "#8b5cf6", "#ec4899"].map((col, idx) => {
            const ang = (idx / 8) * Math.PI * 2;
            return <circle key={col} cx={Math.cos(ang) * 16} cy={Math.sin(ang) * 16} r="3.4" fill={col} />;
          })}
        </g>
      )}

      {kind === "lcd_16x2" && (
        <g>
          <rect x="-40" y="-22" width="80" height="44" rx="5" fill="#166534" stroke="#4ade80" strokeWidth="1.8" />
          <rect x="-34" y="-15" width="68" height="30" rx="3" fill="#84cc16" stroke="#14532d" strokeWidth="1.2" />
          <text x="0" y="-3" textAnchor="middle" fill="#14532d" fontSize="7.5" fontWeight="800" fontFamily="monospace">FLUXBENCH</text>
          <text x="0" y="9" textAnchor="middle" fill="#14532d" fontSize="7" fontWeight="700" fontFamily="monospace">16x2 LCD</text>
        </g>
      )}

      {kind === "led_matrix" && (
        <g>
          <rect x="-24" y="-24" width="48" height="48" rx="5" fill="#18181b" stroke="#64748b" strokeWidth="2" />
          {[-14, -5, 5, 14].map((mx) =>
            [-14, -5, 5, 14].map((my) => (
              <circle
                key={`${mx}-${my}`}
                cx={mx}
                cy={my}
                r="2.8"
                fill={(my === -5 && (mx === -5 || mx === 5)) || my === 14 ? "#f43f5e" : "#334155"}
              />
            ))
          )}
        </g>
      )}

      {kind === "relay" && (
        <g>
          <rect x="-28" y="-20" width="56" height="40" rx="5" fill="#0284c7" stroke="#7dd3fc" strokeWidth="1.8" />
          <text x="0" y="-4" textAnchor="middle" fill="#e0f2fe" fontSize="8.5" fontWeight="800" fontFamily="monospace">5V RELAY</text>
          <line x1="-14" y1="8" x2="14" y2="8" stroke="#fef08a" strokeWidth="2.5" />
          <circle cx="-14" cy="8" r="2.5" fill="#fef08a" />
          <circle cx="14" cy="8" r="2.5" fill="#fef08a" />
        </g>
      )}

      {kind === "pir_sensor" && (
        <g>
          <rect x="-24" y="-20" width="48" height="40" rx="6" fill="#0f766e" stroke="#2dd4bf" strokeWidth="1.6" />
          <circle cx="0" cy="0" r="15" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.8" />
          <circle cx="0" cy="0" r="8" fill="none" stroke="#cbd5e1" strokeWidth="1.4" strokeDasharray="3 2" />
        </g>
      )}

      {kind === "joystick" && (
        <g>
          <rect x="-24" y="-24" width="48" height="48" rx="6" fill="#1e293b" stroke="#64748b" strokeWidth="1.8" />
          <circle cx="0" cy="0" r="16" fill="#0f172a" stroke="#475569" strokeWidth="2" />
          <circle cx="4" cy="-3" r="9" fill="#334155" stroke="#94a3b8" strokeWidth="1.8" />
        </g>
      )}

      {kind === "sound_sensor" && (
        <g>
          <rect x="-28" y="-18" width="56" height="36" rx="6" fill="#b91c1c" stroke="#fca5a5" strokeWidth="1.6" />
          <circle cx="-10" cy="0" r="11" fill="#cbd5e1" stroke="#475569" strokeWidth="2" />
          <circle cx="-10" cy="0" r="6" fill="#1e293b" />
          <rect x="6" y="-8" width="14" height="16" rx="2" fill="#2563eb" />
        </g>
      )}

      {kind === "keypad" && (
        <g>
          <rect x="-24" y="-26" width="48" height="52" rx="5" fill="#1e293b" stroke="#64748b" strokeWidth="1.8" />
          {[-14, -5, 5, 14].map((kx, i) =>
            [-15, -5, 5, 15].map((ky, j) => (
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
        </g>
      )}

      {kind === "battery_car" && (
        <g>
          <rect x="-34" y="-20" width="68" height="44" rx="5" fill="#18181b" stroke="#52525b" strokeWidth="2" />
          <rect x="-34" y="-20" width="68" height="11" rx="3" fill="#dc2626" />
          <rect x="-25" y="-29" width="10" height="9" rx="2" fill="#ef4444" stroke="#fecaca" strokeWidth="1.2" />
          <rect x="15" y="-29" width="10" height="9" rx="2" fill="#3b82f6" stroke="#bfdbfe" strokeWidth="1.2" />
          <text x="0" y="7" textAnchor="middle" fill="#fef08a" fontSize="10.5" fontWeight="900" fontFamily="monospace">12V CAR</text>
          <text x="0" y="18" textAnchor="middle" fill="#94a3b8" fontSize="7" fontFamily="monospace">60Ah AGM</text>
        </g>
      )}

      {kind === "delay_timer" && (
        <g>
          <rect x="-34" y="-22" width="68" height="44" rx="6" fill="#0f172a" stroke="#f59e0b" strokeWidth="2" />
          <rect x="-26" y="-14" width="52" height="18" rx="3" fill="#020617" stroke="#334155" />
          <text x="0" y="-2" textAnchor="middle" fill="#fbbf24" fontSize="10" fontWeight="800" fontFamily="monospace">03.0s</text>
          <text x="0" y="15" textAnchor="middle" fill="#94a3b8" fontSize="7.5" fontWeight="700" fontFamily="monospace">DELAY RLY</text>
        </g>
      )}

      {kind === "buck_converter" && (
        <g>
          <rect x="-34" y="-20" width="68" height="40" rx="5" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="1.8" />
          <rect x="-26" y="-12" width="30" height="16" rx="2" fill="#020617" />
          <text x="-11" y="-1" textAnchor="middle" fill="#f43f5e" fontSize="8.5" fontWeight="800" fontFamily="monospace">5.0V</text>
          <circle cx="16" cy="-4" r="9" fill="#334155" stroke="#d97706" strokeWidth="3" />
          <text x="0" y="15" textAnchor="middle" fill="#bae6fd" fontSize="7" fontFamily="monospace">BUCK DC-DC</text>
        </g>
      )}

      {kind === "incandescent_lamp" && (
        <g>
          <line x1="-36" y1="0" x2="36" y2="0" stroke="#94a3b8" strokeWidth="2.8" />
          <circle cx="0" cy="-2" r="20" fill="#fde047" opacity="0.28" />
          <circle cx="0" cy="-2" r="15" fill="#fef9c3" fillOpacity="0.8" stroke="#eab308" strokeWidth="2" />
          <path d="M -6 6 L -4 -4 L 0 1 L 4 -4 L 6 6" fill="none" stroke="#d97706" strokeWidth="2.2" />
          <rect x="-8" y="12" width="16" height="8" rx="2" fill="#94a3b8" />
        </g>
      )}

      {kind === "car_horn" && (
        <g>
          <circle cx="0" cy="0" r="22" fill="#18181b" stroke="#dc2626" strokeWidth="3" />
          <circle cx="0" cy="0" r="14" fill="#27272a" stroke="#71717a" strokeWidth="1.6" />
          <circle cx="0" cy="0" r="5" fill="#dc2626" />
          <text x="0" y="29" textAnchor="middle" fill="#fca5a5" fontSize="7.5" fontWeight="800" fontFamily="monospace">HORN 12V</text>
        </g>
      )}

      {kind === "supercapacitor" && (
        <g>
          <line x1="-36" y1="0" x2="36" y2="0" stroke="#94a3b8" strokeWidth="3" />
          <rect x="-22" y="-20" width="44" height="40" rx="8" fill="#065f46" stroke="#34d399" strokeWidth="2" />
          <text x="0" y="-2" textAnchor="middle" fill="#6ee7b7" fontSize="10" fontWeight="800" fontFamily="monospace">1.0 F</text>
          <text x="0" y="10" textAnchor="middle" fill="#a7f3d0" fontSize="7" fontFamily="monospace">SUPERCAP</text>
        </g>
      )}

      {kind === "dip_switch" && (
        <g>
          <rect x="-32" y="-18" width="64" height="36" rx="5" fill="#dc2626" stroke="#fca5a5" strokeWidth="1.8" />
          {[-20, -7, 7, 20].map((sx, idx) => (
            <g key={sx}>
              <rect x={sx - 4} y="-10" width="8" height="20" rx="2" fill="#0f172a" />
              <rect x={sx - 3.2} y={idx % 2 === 0 ? "-8" : "1"} width="6.4" height="8" rx="1.2" fill="#f8fafc" />
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}
