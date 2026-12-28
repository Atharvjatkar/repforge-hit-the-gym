# RepForge

**Track 2: Hit the Gym** — *Resolution 02: "Build a fitness or health habit app."*

RepForge is a zero-dependency fitness and daily health habit companion built on Node.js v22 built-in modules. Log strength and conditioning sessions with per-set reps and weights, track hydration, sleep, steps, protein, and mobility with interactive habit rings, use the built-in Web Audio rest timer between sets, monitor your 7-day consistency streak, and get tailored coaching insights.

## Features

- **Workout Logger**: Multi-exercise builder with set-by-set reps and weight tracking, quick exercise presets, live volume calculation, and personal record (PR) detection.
- **Interactive Rest Timer**: Preset intervals (`45s`, `60s`, `90s`, `120s`, `180s`), `+15s / -15s` adjustments, circular progress ring, and synthesized Web Audio completion chime.
- **Daily Habit Rings & Check-ins**: Track water intake, sleep hours, daily steps, protein grams, and mobility check-ins with one-tap increments and customizable targets.
- **7-Day Consistency Grid & Streaks**: Visualizes daily readiness, workout days, active streaks, and weekly training volume.
- **AI Coach with Rule-Based Fallback**: Generates actionable training and recovery guidance using `SARVAM_API_KEY` when provided, or automatically falls back to a deterministic rule-based coaching engine.
- **Zero External Dependencies**: Pure Node.js v22 (`http`, `fs`, `path`, `crypto`, `node:test`, `node:assert`) and vanilla HTML/CSS/JS with local JSON persistence (`data/store.json`).

## Getting Started

```bash
npm start
```

By default, RepForge runs at `http://localhost:3002`.

### Environment Variables

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3002` | HTTP port for the server |
| `SARVAM_API_KEY` | *(optional)* | Enables live AI coach summaries via Sarvam Chat Completions API (`sarvam-m`) |

Example with custom port and Sarvam AI Coach enabled:

```powershell
$env:PORT = "3002"
$env:SARVAM_API_KEY = "your_api_key_here"
npm start
```

## Running Tests

```bash
npm test
```

Runs `tests/app.test.js` using Node's built-in `node:test` runner on an ephemeral port (`0`) with isolated temporary storage.

## API Overview

- `GET /api/health` — Server status and AI coach availability
- `GET /api/dashboard?date=YYYY-MM-DD` — Aggregated habits, goals, workouts, PRs, streaks, and 7-day grid
- `GET /api/workouts` — List all logged workouts (supports `?date=YYYY-MM-DD`)
- `POST /api/workouts` — Log a new workout with exercises and sets
- `DELETE /api/workouts/:id` — Remove a workout
- `GET /api/habits?date=YYYY-MM-DD` — Fetch daily habit metrics for a date
- `PUT /api/habits/:date` — Update or increment daily habit metrics
- `PUT /api/goals` — Update daily habit targets and weekly workout target
- `POST /api/coach` — Generate a personalized workout & recovery coaching brief
