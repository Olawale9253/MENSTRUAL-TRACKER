# Luna — Private Cycle & Wellness Tracker

A privacy-first, local-first menstrual cycle, symptom, and wellness tracker built with React, TypeScript, Tailwind CSS, and Vite.

## Key Features

- **100% Local & Private**: All logs, notes, and settings are stored locally in your browser (`localStorage`). Zero external tracking or cloud uploads.
- **Cycle Ring & Today Dashboard**: Visualizes current cycle day, active phase (Menstrual, Follicular, Ovulation, Luteal), days until next predicted period, and phase-specific wellness, movement, and nutrition guidance.
- **Interactive Calendar**: Color-coded monthly view for logged flow, predicted periods, optional fertile/ovulation windows, and symptom/note indicators. Click any day to log or edit.
- **Comprehensive Daily Check-In**: Track flow intensity, discomfort/pain (0–5), energy (1–5), physical symptoms, moods, sleep hours, basal body temperature (°C/°F), cervical mucus, intimacy, and notes.
- **Smart Prediction & Insights**: Weighted cycle-length and period-duration averages, cycle variation/regularity metrics, cycle length trend chart, symptom-by-phase breakdown, and full cycle history table.
- **Privacy Controls**: Optional 4-digit PIN lock (SHA-256 hashed locally), Discreet Mode, Light/Dark themes, JSON backup/restore, and CSV export.

## Getting Started

```bash
npm install
npm run dev
```

## Scripts

- `npm run dev` — Start the development server
- `npm run build` — Type-check and build for production
- `npm run preview` — Preview the production build locally
- `npm test` — Run unit tests for the cycle prediction engine
