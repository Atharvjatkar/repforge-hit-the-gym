# RepForge — Train. Recover. Repeat.

> **Track 2: Hit the Gym** — *Resolution 02: "Build a fitness or health habit app."*

RepForge is a zero-dependency fitness and daily health habit OS built on Node.js v22 and powered by **Sarvam AI**. Log strength sessions with per-set reps and weights (or parse natural-language workout logs with AI), track hydration, sleep, steps, protein, and mobility rings, run a Web Audio rest timer, and get calibrated training readiness coaching.

---

## Sarvam AI Deep Integration

| Sarvam Capability | Model / Endpoint | Role in RepForge |
| --- | --- | --- |
| **Daily Performance Coach** | `sarvam-105b-conversations` (`/v1/chat/completions`) | Analyzes readiness, sleep, hydration, and recent lifting volume to generate `summary`, `focusAction`, and `recoveryTip` (`POST /api/coach`). |
| **Training Readiness & Overload Risk** | `sarvam-prism` (`/v2/systemone`) | Calibrates `Push PR` vs. `Controlled Volume` vs. `Active Recovery` and scores fatigue risk (`1–5`). |
| **Natural-Language Workout Parser** | `sarvam-105b-conversations` (`/v1/chat/completions`) | Parses free-form descriptions like `"Bench Press 4x8 @ 60kg, RDL 3x10 @ 80kg"` into structured exercises and sets (`POST /api/workouts/parse`). |
| **Audio Coach Brief** | `bulbul:v4-flash` (`/text-to-speech`) | Speaks today's coaching brief aloud using energetic sports coach voice `ashwin_en_sports_energetic`. |
| **Voice & Copilot Drawer** | `saaras:v4`, `sarvam-translate:v1` | Embedded **Sarvam AI Studio** drawer (`public/sarvam-widget.js`) for voice logging, multilingual tips, and chat (`/api/sarvam/*`). |

When `SARVAM_API_KEY` is unset or offline, RepForge automatically falls back to its built-in rule-based telemetry and workout parser engines.

---

## Features

- **Natural-Language + Manual Workout Logger**: Use **AI Parse** for one-line workout entry or build sets manually with live tonnage calculation and Personal Record (PR) detection.
- **Interactive Rest Timer**: `45s / 60s / 90s / 120s / 180s` presets, `±15s` adjustments, progress ring, and Web Audio chime.
- **Daily Habit Rings & Check-ins**: Track water (ml), steps, sleep (hrs), protein (g), and mobility toggles with customizable daily & weekly targets.
- **7-Day Consistency Grid & Streaks**: Tracks active lift streaks, habit readiness, and weekly training volume.
- **Zero External Dependencies**: Pure Node.js v22 built-ins with local JSON persistence (`data/store.json`).

---

## Quick Start

```bash
npm start
```

Open **http://localhost:3002** in your browser.

### Environment Variables

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3002` | HTTP port |
| `SARVAM_API_KEY` | *(optional)* | Enables live Sarvam 105B, Prism, Bulbul v4, Saaras v4 & Translate (also auto-loaded from `.env`). |

---

## 2-Minute Demo Walkthrough

1. **Adjust Daily Habits**: Click `+500` on **Hydration** and toggle **Mobility** in **Daily Habit Rings** — watch **Today's Readiness** and the **7-Day Consistency Grid** update immediately.
2. **Get Calibrated AI Coaching**: In **RepForge Coach**, click **Analyze Today** to view the `sarvam-105b-conversations` brief and `sarvam-prism` readiness prescription (`Push PR` / `Controlled Volume` / `Active Recovery`), then click **Listen (Bulbul v4)** to hear it spoken aloud.
3. **AI-Parse & Log a Workout**: In **Workout Logger**, enter `Bench Press 4x8 @ 60kg, Romanian Deadlift 3x10 @ 80kg`, click **AI Parse**, verify the populated sets and tonnage, and click **Save Workout**.
4. **CLI Smoke Test**:
   ```bash
   curl -X POST http://localhost:3002/api/workouts/parse \
     -H "Content-Type: application/json" \
     -d '{"text":"Back Squat 3x5 @ 100kg, Pull-Ups 3x8 @ 15kg"}'
   ```

---

## Running Tests

```bash
npm test
# Optional live Sarvam SDK check:
python sarvam_test.py
```

---

## Project Structure

```text
02-hit-the-gym/
├── package.json
├── README.md
├── server.js                 # HTTP server, workout/habit/PR API, Sarvam AI + rule-based fallback
├── sarvam-suite.js           # Unified Sarvam AI client
├── sarvam_test.py            # Python SDK live sanity check
├── .env.example
├── data/store.json
├── public/
│   ├── index.html
│   ├── styles.css
│   ├── app.js
│   └── sarvam-widget.js
└── tests/app.test.js
```
