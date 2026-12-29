# FluxBench — Next-Gen Circuit Simulation Studio

**FluxBench** is a modern, browser-based electronics & circuit simulation studio built with Next.js 15, React 19, TypeScript, Tailwind CSS v4, and MongoDB. It combines a real **Modified Nodal Analysis (MNA)** physics engine, **56+ interactive electronic components**, an expandable breadboard with auto-plugging tie-points, live C++ / MicroPython execution, a Virtual Handheld Multimeter, Thermal & Bode Analysis, **21 hands-on Kids Academy courses**, and a full **Model Context Protocol (MCP) v2.0** server so AI agents can design, SPICE-verify, and save circuits directly into your cloud library.

> **Live Demo:** https://www.fluxbench.org

### Try the Public Demo Login (No Email Confirmation Required)

You can register your own account instantly (no email verification needed) or use the public demo account right away (click **"Use Demo Login"** inside the Sign In modal):

| Field | Value |
| :--- | :--- |
| **Email** | `demo@fluxbench.dev` |
| **Password** | `FluxDemo2026!` |

---

## Screenshots

### 1. Interactive Breadboard Studio (Dark Mode + Virtual Digital Multimeter + 56-Part Visual Tray)
![FluxBench Breadboard Studio Dark Mode](docs/screenshots/01-breadboard-dark.png)

### 2. Daylight Lab Mode (Light Theme + Live 4-Channel Oscilloscope & I2C Logic Analyzer)
![FluxBench Light Mode and Oscilloscope](docs/screenshots/02-breadboard-light-scope.png)

### 3. Thermal Heatmap, AC Bode Plot, Monte Carlo Sweep & Virtual Bench PSU
![FluxBench Thermal and Analysis Lab](docs/screenshots/03-thermal-analysis-lab.png)

### 4. Kids Academy — 21 Hands-On Build-From-Scratch Courses
![FluxBench Kids Academy 21 Courses Hub](docs/screenshots/04-kids-academy-hub.png)

### 5. Step-by-Step Guided Build Coach (Solar Panel Sunbeam Quest)
![FluxBench Solar Guided Course](docs/screenshots/05-solar-guided-course.png)

### 6. AI / MCP Studio (8-Tool HTTP MCP Server, SHA-256 API Keys & Copy-Paste Agent Setup Prompt)
![FluxBench AI MCP Studio](docs/screenshots/06-ai-mcp-studio.png)

---

## Key Features

### Real-Time Circuit Simulation & Workbench
- **Modified Nodal Analysis (MNA) Solver:** Real nonlinear DC operating point, diode/LED forward voltage clamping, Zener regulation, MOSFET/BJT switching, 7805/DC-DC Buck regulation, NE555 oscillation, CMOS Logic Gates, and thermal dissipation.
- **Expandable Breadboard (`12c – 44c` Columns) + Smooth Zoom/Pan:** Auto-plugging 5-hole vertical strips & power rails, `R` key 90° component rotation (including trench-bridging vertical parts), 90° orthogonal wires with custom bend waypoints, `45%–240%` zoom (`Ctrl + Scroll`), click-drag panning, and expandable canvas height.
- **56 Simulated Components:**
  - **Power & Protection:** AA, 4×AA Pack, CR2032 Coin, 3.7V LiPo, 9V Alkaline, **12V Car Battery (60Ah)**, **5V Solar Panel** (live Lux scaling), **DC-DC Buck Converter (12V → 5V)**, Adjustable Bench PSU, Glass Fuse (tripping & resettable), Ground.
  - **Passives & Controls:** Resistors (live color bands), Capacitors, **1F Supercapacitor** (live charge/discharge), Inductors, Potentiometers, Slide Switches, **4-Way DIP Switch**, Pushbuttons, **5V SPDT Relay** (audible click), **Timed Delay Relay** (`0.5–15s` Delay-ON / Delay-OFF / Flasher).
  - **ICs & Microcontrollers:** Diode 1N4148, Zener 5.1V, N-Ch MOSFET, NPN 2N2222, LM358 Op-Amp, **7805 5V Regulator**, **NE555 Timer**, **L293D H-Bridge**, **AND / OR / NOT / XOR Logic Gates**, **Raspberry Pi Pico**, **Arduino Uno**, **ESP32-S3**.
  - **Sensors & Inputs:** Light LDR (with animated Laser & Intruder Hand), TMP36 Temp, Ultrasonic Distance, Soil Moisture, PIR Motion Eye, Clap Sound Mic, 2-Axis Joystick, 4×4 Matrix Keypad.
  - **Outputs & Displays:** Colored LEDs, RGB LED, **NeoPixel Ring** (animated rainbow), **12V Headlight Bulb**, **12V Dual-Tone Car Horn** (real synthesized klaxon), Piezo Buzzer, DC Motor, Micro Servo SG90, OLED 0x3C, **16×2 LCD**, **8×8 LED Matrix**, 7-Segment Display.
- **Virtual Digital Multimeter (DMM):** Draggable Red (`+VΩ`) and Black (`−COM`) probe needles measuring live `V DC`, `mA`, `Ω`, and audible `🔊 Continuity` across pins and breadboard strips.
- **Magic Smoke & One-Click Auto-Fix:** Toggle between **Realistic Smoke** (visual smoke puffs on overdriven LEDs / >85 °C parts / blown fuses) and **Kid-Safe** mode, plus one-click **Explain & Auto-Fix** on physics alerts.
- **Live Firmware Interpreter:** Edit Arduino C++ or MicroPython in **Schematic & Code** (`analogWrite`, `delay`, `tone`, `digitalWrite`, sensor thresholds, `lcd.print`) and watch the simulated hardware respond immediately.
- **Dark Studio & Light Lab Modes:** Instant toolbar switch + first-sign-in default theme picker synced to MongoDB.

### FluxBench Kids Academy (21 Hands-On Courses)
Every course starts at **0%** on a clean breadboard with full interactive simulator powers (add, drag, rotate, wire, delete), plain-English **How & Why** step coaching, dashed placement hints, live auto-checking, and interactive playground controls:
- **Solar & Clean Energy:** Solar Sunbeam Garden Light, Solar Supercapacitor Power Bank
- **Automotive & Timing:** Car Headlight Timed Delay, 12V Race Car Horn & Fuse, 12V Car-to-5V USB Buck Charger
- **Sensors, Sound & Robotics:** Laser Tripwire Alarm, Musical Banana Piano, Clap-On Bedroom Lamp, PIR Motion Spy Detector, Joystick Robot Arm Servo, Ultrasonic Parking Radar, Smart Plant Buddy
- **Displays, Logic & Classic ICs:** DIY City Traffic Light, Pocket Coin-Cell Flashlight, NeoPixel Rainbow Party Ring, NE555 Strobe Beacon (No Code!), Two-Key Secret Vault (AND Gate), Electromagnetic Relay Doorbell, LED Matrix Emoji Billboard, Motor Heat Detective, ESP32 OLED Wave Lab

### AI / MCP v2.0 Connector (`/api/mcp`)
- Streamable HTTP JSON-RPC 2.0 MCP server exposing **8 real tools**: `list_components`, `list_templates`, `run_spice_check`, `read_oscilloscope`, `propose_prototype_patch`, `save_circuit`, `list_my_simulations`, and `get_simulation`.
- Create personal **SHA-256 hashed API keys** (`fbk_live_…`) inside the **AI / MCP** tab and copy the **One-Click Full Agent Setup Prompt** straight into Claude Desktop, Cursor, Antigravity, or Windsurf.

---

## Local Development & Self-Hosting

### 1. Clone, Install & Run Locally (Zero Signup, Zero Mailgun/MongoDB Required!)
The circuit simulator, **Simple / Pro** workspace toggle, **Learning Academy** (21 guided labs), grouped **Examples**, and local **File → Open / Save JSON** all work right out of the box with no database or email keys:

```bash
git clone https://github.com/whitelex/fluxbench.git
cd fluxbench
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 2. Optional: Cloud Saves, Accounts & Email Verification
To enable optional MongoDB cloud saves, user accounts, email confirmation, and password recovery, copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

```env
MONGODB_URI=mongodb://fluxbench_app:CHANGE_ME@localhost:27017/fluxbench?authSource=fluxbench
MONGODB_DB=fluxbench
AUTH_SECRET=CHANGE_ME_64_HEX_CHARS
# Optional: when omitted in local dev, confirmation/reset links print to your server terminal
MAILGUN_API_KEY=CHANGE_ME_MAILGUN_API_KEY
MAILGUN_DOMAIN=mg.yourdomain.com
MAILGUN_FROM=FluxBench Lab <hello@mg.yourdomain.com>
APP_URL=https://www.fluxbench.org
```

---

## Tech Stack
- **Framework:** Next.js 15 (App Router), React 19, TypeScript 5.8
- **Styling:** Tailwind CSS v4, Lucide Icons, Custom SVG Interactive Canvas & HTML5 Canvas Oscilloscope
- **Database & Auth:** MongoDB (`users`, `simulations`, `api_keys`), Node `crypto.scryptSync` + HMAC-SHA256 HttpOnly sessions, SHA-256 hashed MCP API keys
- **Audio & Narration:** Web Audio API synthesizer (tones, siren, relay click, continuity beep, dual-tone car horn) + ElevenLabs narrated beginner guide chapters
- **Deployment & Observability:** Vercel + `@vercel/functions` Custom Metrics
