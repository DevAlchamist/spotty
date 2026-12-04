# spotty
### Premium Cinema Booking Intelligence, Interactive 3D Map & Live Seat Radar

> **Design Direction:** Cinematic Dark Editorial × Swiss Brutalism × Neo-Brutalist Details  
> **Core Purpose:** Real-time discovery, multi-platform availability monitoring, and optimal seat positioning radar.

---

## 1. Design System & Palette

- **Main Background:** `#101010`
- **Secondary Background:** `#161616`
- **Card Background:** `#1B1B1B` (Hover: `#222222`)
- **Primary Accent:** `#C6FF3D` (Acid Lime)
- **Secondary Accent:** `#9275FF` (Electric Violet)
- **Main Text:** `#F4F2EB` (Warm Ivory)
- **Secondary Text:** `#969696` (Muted Stone)
- **Border:** `#303030`
- **Success:** `#C6FF3D` | **Warning:** `#FFB547` | **Error:** `#FF5F5F`
- **Typography:** *Space Grotesk* for editorial headlines, *Inter* for interface clarity, *JetBrains Mono* for telemetry & technical radar readouts.

---

## 2. Platform Architecture & Modules

### A. Discover & Editorial Intelligence
- **Cinematic Large Poster Grid & Editorial Hero:** Features high-priority titles (e.g. *Dune: Part Three — Messiah*, *Oppenheimer 70mm Encore*, *Interstellar 10th Anniversary*).
- **Format Surveillance:** Real-time tracking of IMAX 70mm, Dual-Laser IMAX, Dolby Cinema, 4DX, RealD 3D.
- **Dynamic Status Classification:** `BOOKING OPEN`, `PRE-BOOKING`, `FEW SEATS`, `MONITORING RADAR`, `COMING SOON`, `SOLD OUT`.

### B. Surveillance Watchlist
- Tracked cinema releases with live timestamped status checks.
- Preferred cinema availability matrix showing exact showtime matches in user-prioritized venues.
- Filters: *All Tracked*, *Booking Open*, *Coming Soon*, *Sold Out*.

### C. Cinema Preferences & Prioritization
- Configure favorite auditoriums across chains: **PVR INOX**, **Cinépolis**, **District**, and **Independent 70mm Domes**.
- Distance radar (km away), supported formats, and priority tiers (`#1 Primary` down to `#5 Standby`).
- Custom cinema registration with instant latency ping evaluation.

### D. Proprietary Seat Intelligence Engine
- **Default Baseline:** Middle rows, Geometrical center, Lowest price under budget threshold.
- **Customizable Criteria:**
  - Elevation zones: `Back`, `Middle-Back`, `Middle`, `Front`.
  - Horizontal sightlines: `Center`, `Center-Aisle`, `Aisle`, `Wings`.
  - Budget ceiling: Interactive threshold slider (₹250 – ₹1,500).
  - Contiguous seat grouping: Automatically scores pairs (1, 2, 3, 4, 6 seats).
  - Mode weights: `Position First`, `Balanced`, `Price First`.
- **Interactive Auditorium Simulator:** Real-time 2D visual projection map with optical axis scoring, closest alternative recommendation fallback, and seat inspect tooltips.

### E. Live Alert Center & Scouting Feed
- Live activity feed showing instant discoveries:
  - Advance booking announcements
  - Preferred cinema openings
  - 95%+ optical match seat detections
  - Cancellation drops on sold-out screenings
- Interactive "Simulate Ticket Drop" trigger for presentation and demonstration.

### F. Official Platform Bridges (Transparent Integrations)
- **Modular Adapter Contracts:** `IBookingPlatformAdapter` implemented by:
  - `BookMyShowAdapter`
  - `PVRInoxAdapter`
  - `CinepolisAdapter`
  - `DistrictAdapter`
- **Deep-Link Protocol:** Deep-links directly to official booking pages with movie, venue, and showtime parameters pre-filled.
- **Zero-Fake Guarantee:** Transparent architectural boundaries — payment and actual seat locking occur strictly on official provider checkouts.

---

## 3. Running Locally

```bash
# 1. Install dependencies
npm install

# 2. Run development server
npm run dev

# 3. Production Build
npm run build
npm start
```

PWA Manifest enabled at `/manifest.json`.
