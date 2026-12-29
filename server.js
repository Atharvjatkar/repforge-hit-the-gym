'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const sarvamSuite = require('./sarvam-suite');

const DEFAULT_PORT = 3002;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const DEFAULT_GOALS = {
  waterGoalMl: 3000,
  sleepGoalHours: 8,
  stepsGoal: 10000,
  proteinGoalG: 140,
  weeklyWorkoutTarget: 4
};

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shiftDateISO(dateStr, deltaDays) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

function buildSeedStore(referenceDate = todayISO()) {
  const dMinus1 = shiftDateISO(referenceDate, -1);
  const dMinus2 = shiftDateISO(referenceDate, -2);
  const dMinus4 = shiftDateISO(referenceDate, -4);
  const dMinus5 = shiftDateISO(referenceDate, -5);

  const workouts = [
    {
      id: crypto.randomUUID(),
      date: dMinus1,
      title: 'Upper Body Power',
      category: 'Strength',
      durationMinutes: 52,
      notes: 'Clean bar speed on top sets, paused last rep on bench.',
      exercises: [
        {
          id: crypto.randomUUID(),
          name: 'Barbell Bench Press',
          sets: [
            { reps: 5, weight: 80, unit: 'kg' },
            { reps: 5, weight: 85, unit: 'kg' },
            { reps: 4, weight: 87.5, unit: 'kg' }
          ]
        },
        {
          id: crypto.randomUUID(),
          name: 'Weighted Pull-Ups',
          sets: [
            { reps: 8, weight: 10, unit: 'kg' },
            { reps: 8, weight: 10, unit: 'kg' },
            { reps: 7, weight: 10, unit: 'kg' }
          ]
        }
      ],
      totalVolume: 1405,
      createdAt: `${dMinus1}T18:15:00.000Z`
    },
    {
      id: crypto.randomUUID(),
      date: dMinus2,
      title: 'Zone 2 Engine + Core',
      category: 'Conditioning',
      durationMinutes: 38,
      notes: 'Steady nasal-breathing pace on rower and sled pushes.',
      exercises: [
        {
          id: crypto.randomUUID(),
          name: 'Kettlebell Swing',
          sets: [
            { reps: 20, weight: 24, unit: 'kg' },
            { reps: 20, weight: 24, unit: 'kg' },
            { reps: 20, weight: 24, unit: 'kg' }
          ]
        }
      ],
      totalVolume: 1440,
      createdAt: `${dMinus2}T07:30:00.000Z`
    },
    {
      id: crypto.randomUUID(),
      date: dMinus4,
      title: 'Lower Body Squat Focus',
      category: 'Hypertrophy',
      durationMinutes: 58,
      notes: 'Deep eccentric tempo, strong bracing throughout.',
      exercises: [
        {
          id: crypto.randomUUID(),
          name: 'Back Squat',
          sets: [
            { reps: 6, weight: 100, unit: 'kg' },
            { reps: 6, weight: 105, unit: 'kg' },
            { reps: 6, weight: 105, unit: 'kg' }
          ]
        },
        {
          id: crypto.randomUUID(),
          name: 'Romanian Deadlift',
          sets: [
            { reps: 8, weight: 90, unit: 'kg' },
            { reps: 8, weight: 90, unit: 'kg' }
          ]
        }
      ],
      totalVolume: 3300,
      createdAt: `${dMinus4}T17:45:00.000Z`
    }
  ];

  const habits = {
    [referenceDate]: {
      date: referenceDate,
      waterMl: 1250,
      sleepHours: 7.5,
      steps: 4200,
      proteinG: 65,
      mobilityDone: false,
      updatedAt: new Date().toISOString()
    },
    [dMinus1]: {
      date: dMinus1,
      waterMl: 3000,
      sleepHours: 8,
      steps: 10850,
      proteinG: 148,
      mobilityDone: true,
      updatedAt: `${dMinus1}T21:00:00.000Z`
    },
    [dMinus2]: {
      date: dMinus2,
      waterMl: 2750,
      sleepHours: 7.5,
      steps: 11200,
      proteinG: 135,
      mobilityDone: true,
      updatedAt: `${dMinus2}T21:00:00.000Z`
    },
    [dMinus4]: {
      date: dMinus4,
      waterMl: 3100,
      sleepHours: 8.2,
      steps: 9600,
      proteinG: 142,
      mobilityDone: true,
      updatedAt: `${dMinus4}T21:00:00.000Z`
    },
    [dMinus5]: {
      date: dMinus5,
      waterMl: 2500,
      sleepHours: 7,
      steps: 8900,
      proteinG: 120,
      mobilityDone: false,
      updatedAt: `${dMinus5}T21:00:00.000Z`
    }
  };

  return {
    goals: { ...DEFAULT_GOALS },
    workouts,
    habits
  };
}

function createEmptyStore() {
  return {
    goals: { ...DEFAULT_GOALS },
    workouts: [],
    habits: {}
  };
}

function ensureStore(dataFile, seedDefaults) {
  const dir = path.dirname(dataFile);
  fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(dataFile)) {
    const initial = seedDefaults ? buildSeedStore() : createEmptyStore();
    fs.writeFileSync(dataFile, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(dataFile, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      goals: { ...DEFAULT_GOALS, ...(parsed.goals || {}) },
      workouts: Array.isArray(parsed.workouts) ? parsed.workouts : [],
      habits: parsed.habits && typeof parsed.habits === 'object' ? parsed.habits : {}
    };
  } catch {
    const fallback = seedDefaults ? buildSeedStore() : createEmptyStore();
    fs.writeFileSync(dataFile, JSON.stringify(fallback, null, 2), 'utf8');
    return fallback;
  }
}

function saveStore(dataFile, store) {
  const dir = path.dirname(dataFile);
  fs.mkdirSync(dir, { recursive: true });
  const tempFile = `${dataFile}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tempFile, dataFile);
}

function computeHabitScore(habit, goals) {
  const waterRatio = Math.min(1, (habit.waterMl || 0) / Math.max(1, goals.waterGoalMl));
  const sleepRatio = Math.min(1, (habit.sleepHours || 0) / Math.max(1, goals.sleepGoalHours));
  const stepsRatio = Math.min(1, (habit.steps || 0) / Math.max(1, goals.stepsGoal));
  const proteinRatio = Math.min(1, (habit.proteinG || 0) / Math.max(1, goals.proteinGoalG));
  const mobilityScore = habit.mobilityDone ? 1 : 0;
  return Math.round(((waterRatio + sleepRatio + stepsRatio + proteinRatio + mobilityScore) / 5) * 100);
}

function getNormalizedHabit(store, date) {
  const existing = store.habits[date] || {};
  return {
    date,
    waterMl: Number(existing.waterMl || 0),
    sleepHours: Number(existing.sleepHours || 0),
    steps: Number(existing.steps || 0),
    proteinG: Number(existing.proteinG || 0),
    mobilityDone: Boolean(existing.mobilityDone),
    updatedAt: existing.updatedAt || null
  };
}

function computePersonalRecords(workouts) {
  const byExercise = new Map();
  for (const workout of workouts) {
    for (const ex of workout.exercises || []) {
      const key = String(ex.name || '').trim();
      if (!key) continue;
      for (const s of ex.sets || []) {
        const weight = Number(s.weight) || 0;
        const reps = Number(s.reps) || 0;
        const setVolume = Math.round(weight * reps * 10) / 10;
        const prev = byExercise.get(key) || {
          exercise: key,
          maxWeight: 0,
          bestRepsAtMax: 0,
          bestSetVolume: 0,
          unit: s.unit || 'kg',
          date: workout.date
        };
        if (weight > prev.maxWeight || (weight === prev.maxWeight && reps > prev.bestRepsAtMax)) {
          prev.maxWeight = weight;
          prev.bestRepsAtMax = reps;
          prev.unit = s.unit || prev.unit;
          prev.date = workout.date;
        }
        if (setVolume > prev.bestSetVolume) {
          prev.bestSetVolume = setVolume;
        }
        byExercise.set(key, prev);
      }
    }
  }
  return Array.from(byExercise.values())
    .sort((a, b) => b.maxWeight - a.maxWeight || b.bestSetVolume - a.bestSetVolume)
    .slice(0, 8);
}

function computeStreak(datesSet, referenceDate) {
  let cursor = datesSet.has(referenceDate) ? referenceDate : shiftDateISO(referenceDate, -1);
  let streak = 0;
  while (datesSet.has(cursor)) {
    streak += 1;
    cursor = shiftDateISO(cursor, -1);
  }
  return streak;
}

function buildDashboard(store, referenceDate) {
  const goals = { ...DEFAULT_GOALS, ...store.goals };
  const todayHabit = getNormalizedHabit(store, referenceDate);
  const todayReadiness = computeHabitScore(todayHabit, goals);

  const workoutDates = new Set(store.workouts.map((w) => w.date));
  const activeHabitDates = new Set();

  const last7Days = [];
  let weeklyWorkouts = 0;
  let weeklyVolume = 0;

  for (let offset = -6; offset <= 0; offset += 1) {
    const d = shiftDateISO(referenceDate, offset);
    const dayWorkouts = store.workouts.filter((w) => w.date === d);
    const habit = getNormalizedHabit(store, d);
    const habitScore = computeHabitScore(habit, goals);
    const volume = dayWorkouts.reduce((sum, w) => sum + (Number(w.totalVolume) || 0), 0);
    weeklyWorkouts += dayWorkouts.length;
    weeklyVolume += volume;

    if (habitScore >= 60 || dayWorkouts.length > 0) {
      activeHabitDates.add(d);
    }

    last7Days.push({
      date: d,
      workoutCount: dayWorkouts.length,
      volume: Math.round(volume),
      habitScore,
      waterMl: habit.waterMl,
      sleepHours: habit.sleepHours,
      steps: habit.steps,
      proteinG: habit.proteinG,
      mobilityDone: habit.mobilityDone
    });
  }

  for (const [dateKey, entry] of Object.entries(store.habits)) {
    if (computeHabitScore(entry, goals) >= 60) {
      activeHabitDates.add(dateKey);
    }
  }
  for (const d of workoutDates) {
    activeHabitDates.add(d);
  }

  const workoutsSorted = [...store.workouts].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
  });

  return {
    date: referenceDate,
    goals,
    habit: todayHabit,
    readinessScore: todayReadiness,
    weeklyStats: {
      workoutsCompleted: weeklyWorkouts,
      weeklyWorkoutTarget: goals.weeklyWorkoutTarget,
      totalVolume: Math.round(weeklyVolume),
      consistencyStreak: computeStreak(activeHabitDates, referenceDate),
      workoutStreak: computeStreak(workoutDates, referenceDate)
    },
    weeklyGrid: last7Days,
    personalRecords: computePersonalRecords(store.workouts),
    workouts: workoutsSorted
  };
}

function buildRuleBasedCoach(dashboard) {
  const { habit, goals, readinessScore, weeklyStats, workouts } = dashboard;
  const latestWorkout = workouts[0];
  const gaps = [];

  if (habit.waterMl < goals.waterGoalMl * 0.7) {
    gaps.push(`Drink ${Math.max(250, Math.round(goals.waterGoalMl - habit.waterMl))} ml more water today`);
  }
  if (habit.sleepHours < goals.sleepGoalHours - 0.5) {
    gaps.push(`Aim for ${goals.sleepGoalHours}h sleep tonight (currently ${habit.sleepHours}h)`);
  }
  if (habit.proteinG < goals.proteinGoalG * 0.75) {
    gaps.push(`Add ~${Math.round(goals.proteinGoalG - habit.proteinG)}g protein to hit your ${goals.proteinGoalG}g target`);
  }
  if (habit.steps < goals.stepsGoal * 0.7) {
    gaps.push(`Get a 15-minute brisk walk to close your ${(goals.stepsGoal - habit.steps).toLocaleString('en-US')} step gap`);
  }
  if (!habit.mobilityDone) {
    gaps.push('Complete 8 minutes of hip & thoracic mobility work');
  }

  const remainingSessions = Math.max(0, goals.weeklyWorkoutTarget - weeklyStats.workoutsCompleted);
  const focusAction = remainingSessions > 0
    ? `${remainingSessions} session${remainingSessions === 1 ? '' : 's'} left to hit your ${goals.weeklyWorkoutTarget}-workout weekly goal. ${
        latestWorkout && latestWorkout.category === 'Strength'
          ? 'Schedule Conditioning or Hypertrophy next for balanced recovery.'
          : 'Prioritize compound Strength lifts next session.'
      }`
    : `Weekly target crushed (${weeklyStats.workoutsCompleted}/${goals.weeklyWorkoutTarget} sessions)! Focus on quality recovery or active mobility.`;

  const recoveryTip = gaps.length > 0 ? gaps[0] : 'All daily recovery markers are tracking green — keep your cadence steady.';

  const summary = `Readiness is ${readinessScore}% with a ${weeklyStats.consistencyStreak}-day consistency streak and ${weeklyStats.totalVolume.toLocaleString('en-US')} kg moved this week. ${
    latestWorkout
      ? `Last session was "${latestWorkout.title}" (${latestWorkout.category}, ${latestWorkout.durationMinutes} min).`
      : 'No workouts logged yet — log your first session to calibrate volume and PR tracking.'
  }`;

  const recommendation =
    readinessScore >= 80
      ? 'Push PR'
      : readinessScore >= 55
      ? 'Controlled Volume'
      : 'Active Recovery';
  const fatigueRisk = readinessScore >= 80 ? 2 : readinessScore >= 55 ? 3 : 4;

  return {
    source: 'rule-based',
    summary,
    focusAction,
    recoveryTip,
    prismReadiness: {
      provider: 'rule-based',
      recommendation,
      fatigueRisk,
      pushHeavyProbability: Number((readinessScore / 100).toFixed(2))
    },
    generatedAt: new Date().toISOString()
  };
}

function parseWorkoutDeterministic(text) {
  const raw = String(text || '').trim();
  const segments = raw
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const exercises = [];

  for (const seg of segments) {
    const match = seg.match(/^(.+?)\s+(\d+)\s*[x×]\s*(\d+)(?:\s*(?:@|at)?\s*(\d+(?:\.\d+)?)\s*(kg|lb)?)?/i);
    if (match) {
      const name = match[1].trim();
      const setCount = Math.min(10, Math.max(1, Number(match[2]) || 3));
      const reps = Math.min(200, Math.max(1, Number(match[3]) || 8));
      const weight = Number(match[4] || 20);
      const unit = (match[5] || 'kg').toLowerCase() === 'lb' ? 'lb' : 'kg';
      exercises.push({
        name,
        sets: Array.from({ length: setCount }, () => ({ reps, weight, unit }))
      });
    } else if (seg.length >= 2) {
      exercises.push({
        name: seg.slice(0, 60),
        sets: [{ reps: 10, weight: 20, unit: 'kg' }]
      });
    }
  }

  return {
    source: 'rule-based',
    title: exercises[0] ? `${exercises[0].name} Session` : 'Custom Training Session',
    category: /run|sprint|hiit|cardio|row|cycle/i.test(raw) ? 'Conditioning' : 'Strength',
    exercises: exercises.length > 0 ? exercises : [{ name: 'Barbell Squat', sets: [{ reps: 8, weight: 60, unit: 'kg' }] }]
  };
}

async function parseWorkoutWithAI(text, sarvamApiKey, fetchImpl) {
  const fallback = parseWorkoutDeterministic(text);
  if (!sarvamApiKey || typeof fetchImpl !== 'function') {
    return fallback;
  }
  try {
    const res = await fetchImpl('https://api.sarvam.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-subscription-key': sarvamApiKey,
        Authorization: `Bearer ${sarvamApiKey}`
      },
      body: JSON.stringify({
        model: 'sarvam-105b-conversations',
        temperature: 0.2,
        max_tokens: 450,
        messages: [
          {
            role: 'system',
            content:
              'Parse a workout description into strict JSON: {"title":"string","category":"Strength|Hypertrophy|Conditioning|Mobility","exercises":[{"name":"string","sets":[{"reps":8,"weight":60,"unit":"kg"}]}]}. Return JSON only.'
          },
          { role: 'user', content: String(text || '').slice(0, 600) }
        ]
      }),
      signal: AbortSignal.timeout(8000)
    });
    if (!res.ok) return fallback;
    const data = await res.json();
    const parsed = sarvamSuite.parseJsonFromLLM(data?.choices?.[0]?.message?.content || '');
    if (!parsed || !Array.isArray(parsed.exercises) || parsed.exercises.length === 0) {
      return fallback;
    }
    const cleanExercises = parsed.exercises
      .filter((ex) => ex && ex.name && Array.isArray(ex.sets) && ex.sets.length > 0)
      .slice(0, 8)
      .map((ex) => ({
        name: String(ex.name).trim(),
        sets: ex.sets.slice(0, 10).map((s) => ({
          reps: Math.max(1, Number(s.reps) || 8),
          weight: Math.max(0, Number(s.weight) || 0),
          unit: s.unit === 'lb' ? 'lb' : 'kg'
        }))
      }));
    if (cleanExercises.length === 0) return fallback;
    return {
      source: 'sarvam',
      title: String(parsed.title || fallback.title).trim(),
      category: ['Strength', 'Hypertrophy', 'Conditioning', 'Mobility'].includes(parsed.category)
        ? parsed.category
        : fallback.category,
      exercises: cleanExercises
    };
  } catch {
    return fallback;
  }
}

async function generateCoachInsight(dashboard, sarvamApiKey, fetchImpl) {
  const fallback = buildRuleBasedCoach(dashboard);
  if (!sarvamApiKey || typeof fetchImpl !== 'function') {
    return fallback;
  }

  const promptPayload = {
    date: dashboard.date,
    readinessScore: dashboard.readinessScore,
    weeklyStats: dashboard.weeklyStats,
    habit: dashboard.habit,
    goals: dashboard.goals,
    recentWorkouts: dashboard.workouts.slice(0, 3).map((w) => ({
      date: w.date,
      title: w.title,
      category: w.category,
      durationMinutes: w.durationMinutes,
      totalVolume: w.totalVolume
    }))
  };

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const chatPromise = fetchImpl('https://api.sarvam.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-subscription-key': sarvamApiKey,
        Authorization: `Bearer ${sarvamApiKey}`
      },
      body: JSON.stringify({
        model: 'sarvam-105b-conversations',
        temperature: 0.4,
        max_tokens: 320,
        messages: [
          {
            role: 'system',
            content:
              'You are RepForge Coach, a concise athletic performance & habit coach. Respond ONLY with valid JSON containing keys: summary, focusAction, recoveryTip (each 1-2 crisp sentences).'
          },
          {
            role: 'user',
            content: `Analyze this athlete telemetry and give today's coaching brief: ${JSON.stringify(promptPayload)}`
          }
        ]
      }),
      signal: controller.signal
    });

    const prismPromise = sarvamSuite
      .decide({
        apiKey: sarvamApiKey,
        fetchImpl,
        state: `Readiness ${dashboard.readinessScore}%, sleep ${dashboard.habit.sleepHours}h/${dashboard.goals.sleepGoalHours}h, water ${dashboard.habit.waterMl}ml, workouts this week ${dashboard.weeklyStats.workoutsCompleted}/${dashboard.goals.weeklyWorkoutTarget}, volume ${dashboard.weeklyStats.totalVolume}kg.`,
        questions: {
          push_heavy: { type: 'noul', instructions: 'Should the athlete push for a heavy PR today rather than moderating intensity?' },
          recommendation: {
            type: 'choice',
            instructions: 'Choose optimal training prescription',
            criteria: {
              'Push PR': 'High readiness, go heavy',
              'Controlled Volume': 'Stick to planned RIR 2-3',
              'Active Recovery': 'Mobility, zone 2, or deload'
            }
          },
          fatigue_risk: {
            type: 'score',
            instructions: 'Rate fatigue/injury risk from 1 (low) to 5 (high)',
            criteria: ['1 - Fresh', '2 - Mild', '3 - Moderate', '4 - Elevated', '5 - High risk']
          }
        },
        timeoutMs: 8000
      })
      .catch(() => null);

    const [res, prismResult] = await Promise.all([chatPromise, prismPromise]);
    clearTimeout(timer);

    if (!res.ok) {
      return fallback;
    }

    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content || typeof content !== 'string') {
      return fallback;
    }

    const parsed = sarvamSuite.parseJsonFromLLM(content);
    if (!parsed || !parsed.summary || !parsed.focusAction || !parsed.recoveryTip) {
      return fallback;
    }

    const prismAnswers = prismResult?.answers;
    const prismReadiness =
      prismAnswers && prismAnswers.recommendation
        ? {
            provider: 'sarvam-prism',
            recommendation: prismAnswers.recommendation?.choice || fallback.prismReadiness.recommendation,
            fatigueRisk: Number(prismAnswers.fatigue_risk?.score || fallback.prismReadiness.fatigueRisk),
            pushHeavyProbability: Number((prismAnswers.push_heavy?.noul ?? fallback.prismReadiness.pushHeavyProbability).toFixed(2))
          }
        : fallback.prismReadiness;

    return {
      source: 'sarvam',
      summary: String(parsed.summary),
      focusAction: String(parsed.focusAction),
      recoveryTip: String(parsed.recoveryTip),
      prismReadiness,
      generatedAt: new Date().toISOString()
    };
  } catch {
    return fallback;
  }
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(Object.assign(new Error('Request body too large'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(Object.assign(new Error('Invalid JSON payload'), { statusCode: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function validateWorkoutPayload(body) {
  if (!body || typeof body !== 'object') {
    return { error: 'Workout payload must be an object.' };
  }
  const title = String(body.title || '').trim();
  if (!title) {
    return { error: 'Workout title is required.' };
  }
  const date = body.date ? String(body.date).trim() : todayISO();
  if (!DATE_RE.test(date)) {
    return { error: 'Date must be in YYYY-MM-DD format.' };
  }

  const allowedCategories = ['Strength', 'Hypertrophy', 'Conditioning', 'Mobility'];
  const category = allowedCategories.includes(body.category) ? body.category : 'Strength';
  const durationMinutes = Number(body.durationMinutes);
  if (!Number.isFinite(durationMinutes) || durationMinutes < 1 || durationMinutes > 600) {
    return { error: 'durationMinutes must be a number between 1 and 600.' };
  }

  if (!Array.isArray(body.exercises) || body.exercises.length === 0) {
    return { error: 'At least one exercise with sets is required.' };
  }

  const normalizedExercises = [];
  let totalVolume = 0;

  for (const ex of body.exercises) {
    const name = String(ex?.name || '').trim();
    if (!name) {
      return { error: 'Each exercise must have a non-empty name.' };
    }
    if (!Array.isArray(ex.sets) || ex.sets.length === 0) {
      return { error: `Exercise "${name}" must include at least one set.` };
    }
    const normalizedSets = [];
    for (const s of ex.sets) {
      const reps = Number(s?.reps);
      const weight = Number(s?.weight ?? 0);
      if (!Number.isFinite(reps) || reps < 1 || reps > 1000) {
        return { error: `Invalid reps value in "${name}".` };
      }
      if (!Number.isFinite(weight) || weight < 0 || weight > 2000) {
        return { error: `Invalid weight value in "${name}".` };
      }
      const unit = s?.unit === 'lb' ? 'lb' : 'kg';
      totalVolume += reps * weight;
      normalizedSets.push({ reps, weight, unit });
    }
    normalizedExercises.push({
      id: crypto.randomUUID(),
      name,
      sets: normalizedSets
    });
  }

  return {
    workout: {
      id: crypto.randomUUID(),
      date,
      title,
      category,
      durationMinutes: Math.round(durationMinutes),
      notes: String(body.notes || '').trim().slice(0, 500),
      exercises: normalizedExercises,
      totalVolume: Math.round(totalVolume * 10) / 10,
      createdAt: new Date().toISOString()
    }
  };
}

function serveStaticFile(reqPath, publicDir, res) {
  const safePath = reqPath === '/' ? '/index.html' : reqPath;
  const resolvedPublic = path.resolve(publicDir);
  const candidate = path.resolve(path.join(resolvedPublic, safePath));

  if (candidate !== resolvedPublic && !candidate.startsWith(resolvedPublic + path.sep)) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }

  if (!fs.existsSync(candidate) || fs.statSync(candidate).isDirectory()) {
    sendJson(res, 404, { error: 'Not found' });
    return;
  }

  const ext = path.extname(candidate).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const data = fs.readFileSync(candidate);
  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': data.length
  });
  res.end(data);
}

function createServer(options = {}) {
  const dataFile = options.dataFile || path.join(__dirname, 'data', 'store.json');
  const publicDir = options.publicDir || path.join(__dirname, 'public');
  const seedDefaults = options.seedDefaults !== undefined ? Boolean(options.seedDefaults) : true;
  const sarvamApiKey = options.sarvamApiKey !== undefined ? options.sarvamApiKey : process.env.SARVAM_API_KEY || '';
  const fetchImpl = options.fetchImpl !== undefined ? options.fetchImpl : globalThis.fetch;

  ensureStore(dataFile, seedDefaults);

  return http.createServer(async (req, res) => {
    try {
      const parsedUrl = new URL(req.url || '/', 'http://localhost');
      const pathname = decodeURIComponent(parsedUrl.pathname);

      if (
        await sarvamSuite.handleSarvamRoutes(req, res, pathname, req.method, {
          apiKey: sarvamApiKey,
          fetchImpl,
          appName: 'RepForge',
          appRole: 'athletic strength, habit & recovery coach',
        })
      ) {
        return;
      }

      if (req.method === 'GET' && pathname === '/api/health') {
        sendJson(res, 200, {
          ok: true,
          service: 'RepForge',
          aiEnabled: Boolean(sarvamApiKey)
        });
        return;
      }

      if (req.method === 'GET' && pathname === '/api/dashboard') {
        const reqDate = parsedUrl.searchParams.get('date') || todayISO();
        if (!DATE_RE.test(reqDate)) {
          sendJson(res, 400, { error: 'date query parameter must be YYYY-MM-DD' });
          return;
        }
        const store = ensureStore(dataFile, seedDefaults);
        sendJson(res, 200, buildDashboard(store, reqDate));
        return;
      }

      if (req.method === 'GET' && pathname === '/api/workouts') {
        const store = ensureStore(dataFile, seedDefaults);
        const filterDate = parsedUrl.searchParams.get('date');
        let list = [...store.workouts];
        if (filterDate) {
          if (!DATE_RE.test(filterDate)) {
            sendJson(res, 400, { error: 'date query parameter must be YYYY-MM-DD' });
            return;
          }
          list = list.filter((w) => w.date === filterDate);
        }
        list.sort((a, b) => (a.date !== b.date ? b.date.localeCompare(a.date) : String(b.createdAt).localeCompare(String(a.createdAt))));
        sendJson(res, 200, { workouts: list });
        return;
      }

      if (req.method === 'POST' && pathname === '/api/workouts') {
        const body = await readJsonBody(req);
        const { error, workout } = validateWorkoutPayload(body);
        if (error) {
          sendJson(res, 400, { error });
          return;
        }
        const store = ensureStore(dataFile, seedDefaults);
        store.workouts.push(workout);
        saveStore(dataFile, store);
        sendJson(res, 201, { workout });
        return;
      }

      if (req.method === 'DELETE' && pathname.startsWith('/api/workouts/')) {
        const id = pathname.slice('/api/workouts/'.length).trim();
        if (!id) {
          sendJson(res, 400, { error: 'Workout ID is required.' });
          return;
        }
        const store = ensureStore(dataFile, seedDefaults);
        const index = store.workouts.findIndex((w) => w.id === id);
        if (index === -1) {
          sendJson(res, 404, { error: 'Workout not found.' });
          return;
        }
        const [removed] = store.workouts.splice(index, 1);
        saveStore(dataFile, store);
        sendJson(res, 200, { deleted: removed.id });
        return;
      }

      if (req.method === 'GET' && pathname === '/api/habits') {
        const reqDate = parsedUrl.searchParams.get('date') || todayISO();
        if (!DATE_RE.test(reqDate)) {
          sendJson(res, 400, { error: 'date query parameter must be YYYY-MM-DD' });
          return;
        }
        const store = ensureStore(dataFile, seedDefaults);
        const habit = getNormalizedHabit(store, reqDate);
        sendJson(res, 200, {
          habit,
          goals: store.goals,
          readinessScore: computeHabitScore(habit, store.goals)
        });
        return;
      }

      if (req.method === 'PUT' && pathname.startsWith('/api/habits/')) {
        const reqDate = pathname.slice('/api/habits/'.length).trim();
        if (!DATE_RE.test(reqDate)) {
          sendJson(res, 400, { error: 'Date must be in YYYY-MM-DD format.' });
          return;
        }
        const body = await readJsonBody(req);
        const store = ensureStore(dataFile, seedDefaults);
        const current = getNormalizedHabit(store, reqDate);

        const next = { ...current };
        if (body.waterMl !== undefined) next.waterMl = Number(body.waterMl);
        if (body.addWaterMl !== undefined) next.waterMl += Number(body.addWaterMl);
        if (body.sleepHours !== undefined) next.sleepHours = Number(body.sleepHours);
        if (body.steps !== undefined) next.steps = Number(body.steps);
        if (body.addSteps !== undefined) next.steps += Number(body.addSteps);
        if (body.proteinG !== undefined) next.proteinG = Number(body.proteinG);
        if (body.addProteinG !== undefined) next.proteinG += Number(body.addProteinG);
        if (body.mobilityDone !== undefined) next.mobilityDone = Boolean(body.mobilityDone);

        const numericChecks = [
          ['waterMl', next.waterMl, 0, 20000],
          ['sleepHours', next.sleepHours, 0, 24],
          ['steps', next.steps, 0, 200000],
          ['proteinG', next.proteinG, 0, 1000]
        ];
        for (const [field, val, min, max] of numericChecks) {
          if (!Number.isFinite(val) || val < min || val > max) {
            sendJson(res, 400, { error: `${field} must be between ${min} and ${max}.` });
            return;
          }
        }

        next.waterMl = Math.round(next.waterMl);
        next.sleepHours = Math.round(next.sleepHours * 10) / 10;
        next.steps = Math.round(next.steps);
        next.proteinG = Math.round(next.proteinG);
        next.updatedAt = new Date().toISOString();

        store.habits[reqDate] = next;
        saveStore(dataFile, store);

        sendJson(res, 200, {
          habit: next,
          goals: store.goals,
          readinessScore: computeHabitScore(next, store.goals)
        });
        return;
      }

      if (req.method === 'PUT' && pathname === '/api/goals') {
        const body = await readJsonBody(req);
        const store = ensureStore(dataFile, seedDefaults);
        const merged = {
          waterGoalMl: body.waterGoalMl !== undefined ? Number(body.waterGoalMl) : store.goals.waterGoalMl,
          sleepGoalHours: body.sleepGoalHours !== undefined ? Number(body.sleepGoalHours) : store.goals.sleepGoalHours,
          stepsGoal: body.stepsGoal !== undefined ? Number(body.stepsGoal) : store.goals.stepsGoal,
          proteinGoalG: body.proteinGoalG !== undefined ? Number(body.proteinGoalG) : store.goals.proteinGoalG,
          weeklyWorkoutTarget:
            body.weeklyWorkoutTarget !== undefined ? Number(body.weeklyWorkoutTarget) : store.goals.weeklyWorkoutTarget
        };

        if (
          !Number.isFinite(merged.waterGoalMl) || merged.waterGoalMl < 250 ||
          !Number.isFinite(merged.sleepGoalHours) || merged.sleepGoalHours < 1 || merged.sleepGoalHours > 24 ||
          !Number.isFinite(merged.stepsGoal) || merged.stepsGoal < 500 ||
          !Number.isFinite(merged.proteinGoalG) || merged.proteinGoalG < 10 ||
          !Number.isFinite(merged.weeklyWorkoutTarget) || merged.weeklyWorkoutTarget < 1 || merged.weeklyWorkoutTarget > 14
        ) {
          sendJson(res, 400, { error: 'Invalid goal values provided.' });
          return;
        }

        store.goals = {
          waterGoalMl: Math.round(merged.waterGoalMl),
          sleepGoalHours: Math.round(merged.sleepGoalHours * 10) / 10,
          stepsGoal: Math.round(merged.stepsGoal),
          proteinGoalG: Math.round(merged.proteinGoalG),
          weeklyWorkoutTarget: Math.round(merged.weeklyWorkoutTarget)
        };
        saveStore(dataFile, store);
        sendJson(res, 200, { goals: store.goals });
        return;
      }

      if (req.method === 'POST' && pathname === '/api/workouts/parse') {
        const body = await readJsonBody(req);
        const text = String(body.text || '').trim();
        if (!text) {
          sendJson(res, 400, { error: 'Workout text description is required.' });
          return;
        }
        const parsedWorkout = await parseWorkoutWithAI(text, sarvamApiKey, fetchImpl);
        sendJson(res, 200, parsedWorkout);
        return;
      }

      if (req.method === 'POST' && pathname === '/api/coach') {
        const body = await readJsonBody(req);
        const reqDate = body.date && DATE_RE.test(String(body.date)) ? String(body.date) : todayISO();
        const store = ensureStore(dataFile, seedDefaults);
        const dashboard = buildDashboard(store, reqDate);
        const insight = await generateCoachInsight(dashboard, sarvamApiKey, fetchImpl);
        sendJson(res, 200, insight);
        return;
      }

      if (pathname.startsWith('/api/')) {
        sendJson(res, 404, { error: 'API route not found' });
        return;
      }

      if (req.method !== 'GET' && req.method !== 'HEAD') {
        sendJson(res, 405, { error: 'Method not allowed' });
        return;
      }

      serveStaticFile(pathname, publicDir, res);
    } catch (err) {
      const status = err?.statusCode || 500;
      sendJson(res, status, { error: err?.message || 'Internal server error' });
    }
  });
}

if (require.main === module) {
  sarvamSuite.loadDotEnv(path.join(__dirname, '.env'));
  const port = Number(process.env.PORT) || DEFAULT_PORT;
  const server = createServer();
  server.listen(port, () => {
    console.log(`RepForge listening on http://localhost:${port}`);
  });
}

module.exports = {
  createServer,
  DEFAULT_GOALS,
  todayISO
};
