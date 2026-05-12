# NavAI — AI-Powered Indoor Campus Navigation

>  Built for Hackathon | Parul University

NavAI is a mobile-first indoor AR navigation system that guides users through campus buildings using real-time directional arrows overlaid on the phone camera. Simply select a destination, and follow the glowing chevron arrows on your screen to reach it.

---

##  Problem Statement

Navigating large campus buildings — universities, hospitals, malls — is confusing for new students, visitors, and patients. Existing solutions rely on static signage or complex map apps. There is no intuitive, real-time, visual indoor navigation system.

## Our Solution

NavAI uses the phone's camera and motion sensors to provide **step-by-step AR navigation** inside buildings. Glowing directional chevrons appear on-screen, guiding users through corridors and around turns to their destination.

### Key Features

- **AR Camera Overlay** — Live camera feed with directional arrows overlaid in real-time
- **Motion-Activated Navigation** — Arrows advance only when the user walks, using the device accelerometer
- **Preset Campus Routes** — Pre-measured routes for common campus destinations
- **Custom Path Builder** — Admin can configure any route using a simple segment-based builder
- **Futuristic HUD** — Real-time distance tracking, progress bar, compass, and step counter
- **Arrival Detection** — Vibration feedback and visual confirmation when the destination is reached

---

##  Screenshots & Flow

### Screen 1: Route Setup
- Select a **preset route** (e.g., Entrance → Library) or build a **custom path**
- Add segments: Straight, Left Turn, Right Turn — in any order, any count
- Live path preview updates as you configure

### Screen 2: AR Navigation
- Full-screen camera with glassmorphism HUD
- Dot-pattern chevron arrows pop one-by-one as you walk
- Direction badge shows current instruction (Go Straight / Turn Left / Turn Right)
- Progress bar and distance counter update in real-time
- Destination marker with arrival overlay on completion

---

## 🏗️ Architecture

```
ar-nav-demo/
├── index.html    ← App structure (2 screens + loading)
├── style.css     ← Glassmorphism UI, animations, HUD
└── app.js        ← Navigation logic, motion detection, path engine
```

### Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | HTML5, CSS3, JavaScript (ES6+) |
| Camera api | `navigator.mediaDevices.getUserMedia` |
| Motion Detection | `DeviceMotionEvent` API (Accelerometer) |
| Typography | Google Fonts (Inter) |
| Design System | Custom CSS with glassmorphism, neon accents |


---

## 🔧 How It Works


### Motion-Triggered Navigation
1. The app accesses the device accelerometer via `DeviceMotionEvent`
2. Walking motion is detected by measuring acceleration deviation from gravity (9.8 m/s²)
3. Motion energy accumulates — when a threshold is reached, the next chevron arrow pops
4. When the user stops walking, the app shows "Walk to continue..."
5. When all segments are completed, the arrival screen triggers with haptic feedback

### Preset Routes (Pre-Measured)
| Route | Path |
|-------|------|
| Entrance → Library | Straight 35 → Left 1 → Straight 8 → Right 1 |
| Entrance → Admission Office | Straight 3 → Left 1 → Straight 10 → Right 1 → Straight 30 → Left 1 |

Additional routes can be added via the Custom Path builder or by adding entries to the `PRESETS` object in `app.js`.

---

## 🚀 Setup & Run

```bash
# Clone or download the project
cd ar-nav-demo

# Serve locally (any static server works)
python3 -m http.server 8080

# Open on mobile (same WiFi network)
# Visit: http://<your-ip>:8080
```

> **Note:** Camera and motion features require HTTPS or localhost. For mobile testing over network, use a tool like `ngrok` or serve with HTTPS.

### Mobile Testing
1. Connect your phone to the same WiFi as your computer
2. Find your computer's IP address (`ifconfig` / `ipconfig`)
3. Open `http://<your-ip>:8080` on your phone browser
4. Grant camera and motion sensor permissions when prompted

---

## 🎨 Design Philosophy

- **Apple Vision Pro inspired** — Clean, minimal, premium feel
- **Dark futuristic theme** — Deep navy background with cyan neon accents
- **Glassmorphism** — Frosted glass cards with subtle borders and backdrop blur
- **Micro-animations** — Smooth transitions, staggered dot reveals, pulsing glow effects
- **Mobile-first** — Designed for phone screens, touch-optimized controls

---

## 🔮 Future Scope

- **BLE Beacon Integration** — Real indoor positioning using Bluetooth beacons
- **Floor Plan Mapping** — Import building floor plans for automatic pathfinding
- **Dijkstra's Algorithm** — Compute shortest paths between any two points dynamically
- **Multi-Floor Navigation** — Elevator/staircase detection and floor transitions
- **Crowd Analytics** — Heatmaps of popular routes and congestion detection
- **Voice Navigation** — Audio turn-by-turn instructions for accessibility
- **Admin Dashboard** — Web portal for managing routes and building data

---

## 👥 Team

Built with ❤️ by team Binary bits

---

## 📄 License

MIT License — Free to use, modify, and distribute.
