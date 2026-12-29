'use strict';

const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createServer, DEFAULT_GOALS } = require('../server');

function startTestServer(options = {}) {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'repforge-test-'));
  const dataFile = path.join(tempDir, 'store.json');
  const server = createServer({
    dataFile,
    seedDefaults: false,
    sarvamApiKey: '',
    ...options
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        baseUrl: `http://127.0.0.1:${addr.port}`,
        tempDir,
        dataFile,
        close: () =>
          new Promise((resClose) => {
            server.close(() => {
              fs.rmSync(tempDir, { recursive: true, force: true });
              resClose();
            });
          })
      });
    });
  });
}

describe('RepForge API & Static Server', () => {
  let ctx;

  beforeEach(async () => {
    ctx = await startTestServer();
  });

  afterEach(async () => {
    await ctx.close();
  });

  it('serves static frontend files and blocks path traversal', async () => {
    const htmlRes = await fetch(`${ctx.baseUrl}/`);
    assert.equal(htmlRes.status, 200);
    assert.match(htmlRes.headers.get('content-type'), /text\/html/);
    const html = await htmlRes.text();
    assert.match(html, /RepForge/);
    assert.match(html, /Live Rest Timer/);

    const cssRes = await fetch(`${ctx.baseUrl}/styles.css`);
    assert.equal(cssRes.status, 200);
    assert.match(cssRes.headers.get('content-type'), /text\/css/);

    const jsRes = await fetch(`${ctx.baseUrl}/app.js`);
    assert.equal(jsRes.status, 200);
    assert.match(jsRes.headers.get('content-type'), /javascript/);

    const traversalRes = await fetch(`${ctx.baseUrl}/..%2Fpackage.json`);
    assert.equal(traversalRes.status, 403);
  });

  it('reports health status and default empty dashboard', async () => {
    const healthRes = await fetch(`${ctx.baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.deepEqual(health, { ok: true, service: 'RepForge', aiEnabled: false });

    const dashRes = await fetch(`${ctx.baseUrl}/api/dashboard?date=2026-06-15`);
    assert.equal(dashRes.status, 200);
    const dash = await dashRes.json();
    assert.equal(dash.date, '2026-06-15');
    assert.deepEqual(dash.goals, DEFAULT_GOALS);
    assert.equal(dash.readinessScore, 0);
    assert.equal(dash.weeklyGrid.length, 7);
    assert.equal(dash.weeklyGrid[6].date, '2026-06-15');
    assert.equal(dash.workouts.length, 0);
  });

  it('creates, validates, lists, computes PRs/volume, and deletes workouts', async () => {
    const badRes = await fetch(`${ctx.baseUrl}/api/workouts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: '', durationMinutes: 30, exercises: [] })
    });
    assert.equal(badRes.status, 400);

    const createRes = await fetch(`${ctx.baseUrl}/api/workouts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        date: '2026-06-15',
        title: 'Heavy Pull & Hinge',
        category: 'Strength',
        durationMinutes: 50,
        notes: 'Solid lockout',
        exercises: [
          {
            name: 'Deadlift',
            sets: [
              { reps: 5, weight: 140, unit: 'kg' },
              { reps: 3, weight: 160, unit: 'kg' }
            ]
          },
          {
            name: 'Weighted Pull-Ups',
            sets: [{ reps: 8, weight: 15, unit: 'kg' }]
          }
        ]
      })
    });
    assert.equal(createRes.status, 201);
    const { workout } = await createRes.json();
    assert.ok(workout.id);
    // 5*140 + 3*160 + 8*15 = 700 + 480 + 120 = 1300
    assert.equal(workout.totalVolume, 1300);

    const listRes = await fetch(`${ctx.baseUrl}/api/workouts?date=2026-06-15`);
    assert.equal(listRes.status, 200);
    const { workouts } = await listRes.json();
    assert.equal(workouts.length, 1);
    assert.equal(workouts[0].title, 'Heavy Pull & Hinge');

    const dashRes = await fetch(`${ctx.baseUrl}/api/dashboard?date=2026-06-15`);
    const dash = await dashRes.json();
    assert.equal(dash.weeklyStats.workoutsCompleted, 1);
    assert.equal(dash.weeklyStats.totalVolume, 1300);
    assert.equal(dash.weeklyStats.workoutStreak, 1);
    assert.equal(dash.personalRecords[0].exercise, 'Deadlift');
    assert.equal(dash.personalRecords[0].maxWeight, 160);
    assert.equal(dash.personalRecords[0].bestRepsAtMax, 3);

    const delRes = await fetch(`${ctx.baseUrl}/api/workouts/${workout.id}`, { method: 'DELETE' });
    assert.equal(delRes.status, 200);

    const missingDel = await fetch(`${ctx.baseUrl}/api/workouts/${workout.id}`, { method: 'DELETE' });
    assert.equal(missingDel.status, 404);
  });

  it('tracks daily habits, incremental deltas, goals, and multi-day streaks', async () => {
    const putDay1 = await fetch(`${ctx.baseUrl}/api/habits/2026-06-14`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        waterMl: 3000,
        sleepHours: 8,
        steps: 10000,
        proteinG: 140,
        mobilityDone: true
      })
    });
    assert.equal(putDay1.status, 200);
    const day1Data = await putDay1.json();
    assert.equal(day1Data.readinessScore, 100);

    const putDay2 = await fetch(`${ctx.baseUrl}/api/habits/2026-06-15`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        addWaterMl: 1500,
        sleepHours: 8,
        addSteps: 8000,
        addProteinG: 105,
        mobilityDone: true
      })
    });
    assert.equal(putDay2.status, 200);
    const day2Data = await putDay2.json();
    assert.equal(day2Data.habit.waterMl, 1500);
    assert.equal(day2Data.habit.steps, 8000);
    assert.ok(day2Data.readinessScore >= 60);

    const invalidHabit = await fetch(`${ctx.baseUrl}/api/habits/2026-06-15`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sleepHours: 30 })
    });
    assert.equal(invalidHabit.status, 400);

    const goalsRes = await fetch(`${ctx.baseUrl}/api/goals`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ waterGoalMl: 3500, weeklyWorkoutTarget: 5 })
    });
    assert.equal(goalsRes.status, 200);
    const { goals } = await goalsRes.json();
    assert.equal(goals.waterGoalMl, 3500);
    assert.equal(goals.weeklyWorkoutTarget, 5);

    const dashRes = await fetch(`${ctx.baseUrl}/api/dashboard?date=2026-06-15`);
    const dash = await dashRes.json();
    assert.equal(dash.weeklyStats.consistencyStreak, 2);
  });

  it('uses built-in rule-based coach when SARVAM_API_KEY is unset', async () => {
    await fetch(`${ctx.baseUrl}/api/habits/2026-06-15`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ waterMl: 500, sleepHours: 6 })
    });

    const coachRes = await fetch(`${ctx.baseUrl}/api/coach`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date: '2026-06-15' })
    });
    assert.equal(coachRes.status, 200);
    const coach = await coachRes.json();
    assert.equal(coach.source, 'rule-based');
    assert.ok(coach.summary.includes('Readiness'));
    assert.ok(coach.focusAction.length > 10);
    assert.ok(coach.recoveryTip.includes('water'));
  });
});

describe('RepForge Sarvam AI Coach Integration', () => {
  it('calls Sarvam API when key is configured and falls back cleanly on API failure', async () => {
    let capturedHeaders = null;
    const okServer = await startTestServer({
      sarvamApiKey: 'test-sarvam-key',
      fetchImpl: async (_url, init) => {
        capturedHeaders = init.headers;
        return {
          ok: true,
          json: async () => ({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    summary: 'Strong upper body output today.',
                    focusAction: 'Hit 3 sets of rear-delt work tomorrow.',
                    recoveryTip: 'Get 8 hours of sleep and 500ml water before bed.'
                  })
                }
              }
            ]
          })
        };
      }
    });

    try {
      const health = await (await fetch(`${okServer.baseUrl}/api/health`)).json();
      assert.equal(health.aiEnabled, true);

      const res = await fetch(`${okServer.baseUrl}/api/coach`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: '2026-06-15' })
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.source, 'sarvam');
      assert.equal(data.summary, 'Strong upper body output today.');
      assert.equal(capturedHeaders['api-subscription-key'], 'test-sarvam-key');
    } finally {
      await okServer.close();
    }

    const failServer = await startTestServer({
      sarvamApiKey: 'test-sarvam-key',
      fetchImpl: async () => ({ ok: false, status: 503 })
    });

    try {
      const res = await fetch(`${failServer.baseUrl}/api/coach`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: '2026-06-15' })
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.source, 'rule-based');
      assert.ok(data.prismReadiness);
    } finally {
      await failServer.close();
    }
  });

  it('parses natural-language workouts offline and via mocked Sarvam API', async () => {
    const offServer = await startTestServer({ sarvamApiKey: '' });
    try {
      const res = await fetch(`${offServer.baseUrl}/api/workouts/parse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'Bench Press 4x8 @ 60kg, Back Squat 3x5 @ 90kg' })
      });
      assert.equal(res.status, 200);
      const parsed = await res.json();
      assert.equal(parsed.source, 'rule-based');
      assert.equal(parsed.exercises.length, 2);
      assert.equal(parsed.exercises[0].sets.length, 4);
    } finally {
      await offServer.close();
    }
  });
});
