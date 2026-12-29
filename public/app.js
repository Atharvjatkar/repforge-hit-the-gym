(() => {
  'use strict';

  const RING_CIRCUMFERENCE = 2 * Math.PI * 40; // 251.327
  const TIMER_CIRCUMFERENCE = 2 * Math.PI * 52; // 326.726

  function localTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  const state = {
    activeDate: localTodayISO(),
    dashboard: null,
    exercises: [
      {
        name: 'Barbell Bench Press',
        sets: [
          { reps: 8, weight: 70, unit: 'kg' },
          { reps: 8, weight: 75, unit: 'kg' }
        ]
      }
    ],
    timer: {
      presetSeconds: 90,
      remainingSeconds: 90,
      running: false,
      intervalId: null
    }
  };

  const els = {
    activeDateInput: document.getElementById('activeDateInput'),
    streakBadgeText: document.getElementById('streakBadgeText'),
    metricSessions: document.getElementById('metricSessions'),
    metricSessionsBar: document.getElementById('metricSessionsBar'),
    metricReadiness: document.getElementById('metricReadiness'),
    metricReadinessSub: document.getElementById('metricReadinessSub'),
    metricVolume: document.getElementById('metricVolume'),
    metricWorkoutStreak: document.getElementById('metricWorkoutStreak'),
    metricConsistency: document.getElementById('metricConsistency'),
    habitsDateLabel: document.getElementById('habitsDateLabel'),
    mobilityToggleBtn: document.getElementById('mobilityToggleBtn'),
    waterRing: document.getElementById('waterRing'),
    waterVal: document.getElementById('waterVal'),
    waterGoalLabel: document.getElementById('waterGoalLabel'),
    stepsRing: document.getElementById('stepsRing'),
    stepsVal: document.getElementById('stepsVal'),
    stepsGoalLabel: document.getElementById('stepsGoalLabel'),
    sleepRing: document.getElementById('sleepRing'),
    sleepVal: document.getElementById('sleepVal'),
    sleepGoalLabel: document.getElementById('sleepGoalLabel'),
    proteinRing: document.getElementById('proteinRing'),
    proteinVal: document.getElementById('proteinVal'),
    proteinGoalLabel: document.getElementById('proteinGoalLabel'),
    weeklyGrid: document.getElementById('weeklyGrid'),
    prList: document.getElementById('prList'),
    workoutHistoryList: document.getElementById('workoutHistoryList'),
    workoutCountLabel: document.getElementById('workoutCountLabel'),
    workoutForm: document.getElementById('workoutForm'),
    workoutTitleInput: document.getElementById('workoutTitleInput'),
    workoutCategoryInput: document.getElementById('workoutCategoryInput'),
    workoutDurationInput: document.getElementById('workoutDurationInput'),
    workoutNotesInput: document.getElementById('workoutNotesInput'),
    exerciseBuilderList: document.getElementById('exerciseBuilderList'),
    liveVolumeDisplay: document.getElementById('liveVolumeDisplay'),
    workoutFormFeedback: document.getElementById('workoutFormFeedback'),
    addExerciseBtn: document.getElementById('addExerciseBtn'),
    timerClock: document.getElementById('timerClock'),
    timerPresetLabel: document.getElementById('timerPresetLabel'),
    timerProgressCircle: document.getElementById('timerProgressCircle'),
    timerStatusBadge: document.getElementById('timerStatusBadge'),
    timerToggleBtn: document.getElementById('timerToggleBtn'),
    timerMinusBtn: document.getElementById('timerMinusBtn'),
    timerPlusBtn: document.getElementById('timerPlusBtn'),
    timerResetBtn: document.getElementById('timerResetBtn'),
    coachSourceLabel: document.getElementById('coachSourceLabel'),
    coachSummary: document.getElementById('coachSummary'),
    coachFocus: document.getElementById('coachFocus'),
    coachRecovery: document.getElementById('coachRecovery'),
    coachPrismRec: document.getElementById('coachPrismRec'),
    coachPrismRisk: document.getElementById('coachPrismRisk'),
    speakCoachBtn: document.getElementById('speakCoachBtn'),
    refreshCoachBtn: document.getElementById('refreshCoachBtn'),
    quickParseInput: document.getElementById('quickParseInput'),
    quickParseBtn: document.getElementById('quickParseBtn'),
    goalsDialog: document.getElementById('goalsDialog'),
    openGoalsBtn: document.getElementById('openGoalsBtn'),
    closeGoalsBtn: document.getElementById('closeGoalsBtn'),
    goalsForm: document.getElementById('goalsForm'),
    goalWaterInput: document.getElementById('goalWaterInput'),
    goalSleepInput: document.getElementById('goalSleepInput'),
    goalStepsInput: document.getElementById('goalStepsInput'),
    goalProteinInput: document.getElementById('goalProteinInput'),
    goalWeeklyWorkoutsInput: document.getElementById('goalWeeklyWorkoutsInput'),
    goalsFeedback: document.getElementById('goalsFeedback')
  };

  async function api(url, options = {}) {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  function setRingProgress(circleEl, value, goal) {
    const ratio = Math.max(0, Math.min(1, value / Math.max(1, goal)));
    circleEl.style.strokeDasharray = String(RING_CIRCUMFERENCE);
    circleEl.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - ratio));
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatWeekday(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
  }

  function renderDashboard() {
    const dash = state.dashboard;
    if (!dash) return;

    const { habit, goals, readinessScore, weeklyStats, weeklyGrid, personalRecords, workouts } = dash;

    els.streakBadgeText.textContent = `${weeklyStats.consistencyStreak}-Day Streak`;
    els.metricSessions.textContent = `${weeklyStats.workoutsCompleted} / ${weeklyStats.weeklyWorkoutTarget}`;
    const pct = Math.min(100, Math.round((weeklyStats.workoutsCompleted / Math.max(1, weeklyStats.weeklyWorkoutTarget)) * 100));
    els.metricSessionsBar.style.width = `${pct}%`;

    els.metricReadiness.textContent = `${readinessScore}%`;
    els.metricReadinessSub.textContent =
      readinessScore >= 80 ? 'Peak recovery zone' : readinessScore >= 55 ? 'Solid momentum' : 'Check hydration & sleep';
    els.metricVolume.textContent = `${weeklyStats.totalVolume.toLocaleString()} kg`;
    els.metricWorkoutStreak.textContent = `${weeklyStats.workoutStreak}-day lift streak`;
    els.metricConsistency.textContent = `${weeklyStats.consistencyStreak} days`;

    els.habitsDateLabel.textContent = `Tracking ${dash.date}`;
    els.waterVal.textContent = habit.waterMl;
    els.waterGoalLabel.textContent = `/ ${goals.waterGoalMl} ml`;
    setRingProgress(els.waterRing, habit.waterMl, goals.waterGoalMl);

    els.stepsVal.textContent = habit.steps >= 1000 ? `${(habit.steps / 1000).toFixed(1)}k` : habit.steps;
    els.stepsGoalLabel.textContent = `/ ${goals.stepsGoal.toLocaleString()}`;
    setRingProgress(els.stepsRing, habit.steps, goals.stepsGoal);

    els.sleepVal.textContent = habit.sleepHours;
    els.sleepGoalLabel.textContent = `/ ${goals.sleepGoalHours}h`;
    setRingProgress(els.sleepRing, habit.sleepHours, goals.sleepGoalHours);

    els.proteinVal.textContent = habit.proteinG;
    els.proteinGoalLabel.textContent = `/ ${goals.proteinGoalG} g`;
    setRingProgress(els.proteinRing, habit.proteinG, goals.proteinGoalG);

    els.mobilityToggleBtn.classList.toggle('active', habit.mobilityDone);
    els.mobilityToggleBtn.setAttribute('aria-pressed', String(habit.mobilityDone));
    els.mobilityToggleBtn.textContent = habit.mobilityDone ? 'Mobility: Done ✓' : 'Mobility: Off';

    els.weeklyGrid.innerHTML = weeklyGrid
      .map((day) => {
        const isActive = day.workoutCount > 0 || day.habitScore >= 60;
        const isSelected = day.date === state.activeDate;
        return `
          <button type="button" class="day-cell ${isActive ? 'active-day' : ''} ${isSelected ? 'selected-day' : ''}" data-select-date="${day.date}">
            <span class="day-name">${formatWeekday(day.date)}</span>
            <span class="day-num">${day.date.slice(5)}</span>
            <span class="day-score">${day.habitScore}%</span>
            <span class="day-workouts">${day.workoutCount > 0 ? `${day.workoutCount} session${day.workoutCount > 1 ? 's' : ''}` : 'Rest'}</span>
          </button>
        `;
      })
      .join('');

    if (personalRecords.length === 0) {
      els.prList.innerHTML = '<p class="muted">Log weighted sets to unlock your PR leaderboard.</p>';
    } else {
      els.prList.innerHTML = personalRecords
        .map(
          (pr) => `
          <div class="pr-item">
            <div>
              <div class="pr-name">${escapeHtml(pr.exercise)}</div>
              <div class="pr-date">${pr.bestRepsAtMax} reps · ${pr.date}</div>
            </div>
            <div class="pr-score">${pr.maxWeight} ${escapeHtml(pr.unit)}</div>
          </div>
        `
        )
        .join('');
    }

    els.workoutCountLabel.textContent = `${workouts.length} logged`;
    if (workouts.length === 0) {
      els.workoutHistoryList.innerHTML = '<p class="muted">No workouts logged yet. Build your first session above!</p>';
    } else {
      els.workoutHistoryList.innerHTML = workouts
        .slice(0, 8)
        .map((w) => {
          const exSummary = (w.exercises || [])
            .map((ex) => {
              const setsTxt = (ex.sets || []).map((s) => `${s.reps}×${s.weight}${s.unit || 'kg'}`).join(', ');
              return `<div><strong>${escapeHtml(ex.name)}:</strong> ${escapeHtml(setsTxt)}</div>`;
            })
            .join('');
          return `
            <div class="history-item">
              <div class="history-head">
                <div>
                  <h3 class="history-title">${escapeHtml(w.title)}</h3>
                  <div class="history-meta">
                    <span class="tag">${escapeHtml(w.category)}</span>
                    <span>${w.date}</span>
                    <span>${w.durationMinutes} min</span>
                    <span>${Number(w.totalVolume).toLocaleString()} kg vol</span>
                  </div>
                </div>
                <button class="btn-danger-mini" type="button" data-delete-workout="${escapeHtml(w.id)}" title="Delete workout">✕</button>
              </div>
              <div class="history-exercises">${exSummary}</div>
              ${w.notes ? `<p class="history-notes">"${escapeHtml(w.notes)}"</p>` : ''}
            </div>
          `;
        })
        .join('');
    }
  }

  async function loadDashboard() {
    state.dashboard = await api(`/api/dashboard?date=${encodeURIComponent(state.activeDate)}`);
    renderDashboard();
  }

  async function loadCoach() {
    els.refreshCoachBtn.disabled = true;
    els.refreshCoachBtn.textContent = 'Analyzing...';
    try {
      const coach = await api('/api/coach', {
        method: 'POST',
        body: JSON.stringify({ date: state.activeDate })
      });
      els.coachSourceLabel.textContent =
        coach.source === 'sarvam' ? 'Powered by Sarvam AI (105B + Prism)' : 'Built-in Telemetry Coach';
      els.coachSummary.textContent = coach.summary;
      els.coachFocus.textContent = coach.focusAction;
      els.coachRecovery.textContent = coach.recoveryTip;
      if (coach.prismReadiness && els.coachPrismRec) {
        els.coachPrismRec.textContent = `${coach.prismReadiness.recommendation} (${coach.prismReadiness.provider === 'sarvam-prism' ? 'Sarvam Prism' : 'Telemetry'})`;
        els.coachPrismRisk.textContent = `Fatigue Risk: ${coach.prismReadiness.fatigueRisk}/5 · Push PR Prob: ${Math.round((coach.prismReadiness.pushHeavyProbability || 0.5) * 100)}%`;
      }
    } catch (err) {
      els.coachSummary.textContent = err.message;
    } finally {
      els.refreshCoachBtn.disabled = false;
      els.refreshCoachBtn.textContent = 'Analyze Today';
    }
  }

  async function updateHabit(patch) {
    const res = await api(`/api/habits/${encodeURIComponent(state.activeDate)}`, {
      method: 'PUT',
      body: JSON.stringify(patch)
    });
    if (state.dashboard) {
      state.dashboard.habit = res.habit;
      state.dashboard.readinessScore = res.readinessScore;
    }
    await loadDashboard();
  }

  function updateLiveVolume() {
    let vol = 0;
    for (const ex of state.exercises) {
      for (const s of ex.sets) {
        vol += (Number(s.reps) || 0) * (Number(s.weight) || 0);
      }
    }
    els.liveVolumeDisplay.textContent = `${Math.round(vol).toLocaleString()} kg`;
  }

  function renderExerciseBuilder() {
    els.exerciseBuilderList.innerHTML = state.exercises
      .map((ex, exIdx) => {
        const setsHtml = ex.sets
          .map(
            (s, setIdx) => `
            <div class="set-row">
              <span class="set-label">S${setIdx + 1}</span>
              <input type="number" min="1" max="1000" value="${s.reps}" data-ex="${exIdx}" data-set="${setIdx}" data-field="reps" aria-label="Reps" placeholder="Reps" />
              <input type="number" min="0" max="2000" step="0.5" value="${s.weight}" data-ex="${exIdx}" data-set="${setIdx}" data-field="weight" aria-label="Weight" placeholder="Weight" />
              <select data-ex="${exIdx}" data-set="${setIdx}" data-field="unit" aria-label="Unit">
                <option value="kg" ${s.unit === 'kg' ? 'selected' : ''}>kg</option>
                <option value="lb" ${s.unit === 'lb' ? 'selected' : ''}>lb</option>
              </select>
              <button class="btn-danger-mini" type="button" data-remove-set="${exIdx}:${setIdx}" title="Remove set">✕</button>
            </div>
          `
          )
          .join('');
        return `
          <div class="exercise-box">
            <div class="exercise-top">
              <input type="text" value="${escapeHtml(ex.name)}" data-ex-name="${exIdx}" placeholder="Exercise name (e.g., Back Squat)" required />
              <button class="btn btn-ghost" type="button" data-add-set="${exIdx}">+ Set</button>
              <button class="btn-danger-mini" type="button" data-remove-ex="${exIdx}" title="Remove exercise">✕</button>
            </div>
            <div class="sets-list">${setsHtml}</div>
          </div>
        `;
      })
      .join('');
    updateLiveVolume();
  }

  function playTimerChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      [0, 0.22].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(idx === 0 ? 784 : 1046.5, ctx.currentTime + offset);
        gain.gain.setValueAtTime(0.18, ctx.currentTime + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + offset);
        osc.stop(ctx.currentTime + offset + 0.36);
      });
    } catch {
      // Audio playback blocked or unsupported
    }
  }

  function renderTimer() {
    const mins = Math.floor(state.timer.remainingSeconds / 60);
    const secs = state.timer.remainingSeconds % 60;
    els.timerClock.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    els.timerPresetLabel.textContent = `${state.timer.presetSeconds}s Target`;

    const ratio = state.timer.presetSeconds > 0 ? state.timer.remainingSeconds / state.timer.presetSeconds : 0;
    els.timerProgressCircle.style.strokeDasharray = String(TIMER_CIRCUMFERENCE);
    els.timerProgressCircle.style.strokeDashoffset = String(TIMER_CIRCUMFERENCE * (1 - Math.max(0, Math.min(1, ratio))));

    els.timerToggleBtn.textContent = state.timer.running ? 'Pause' : state.timer.remainingSeconds === 0 ? 'Restart' : 'Start Rest';
    els.timerStatusBadge.classList.remove('running', 'done');
    if (state.timer.running) {
      els.timerStatusBadge.textContent = 'RESTING';
      els.timerStatusBadge.classList.add('running');
    } else if (state.timer.remainingSeconds === 0) {
      els.timerStatusBadge.textContent = 'GO LIFT';
      els.timerStatusBadge.classList.add('done');
    } else {
      els.timerStatusBadge.textContent = 'READY';
    }
  }

  function stopTimer() {
    if (state.timer.intervalId) {
      clearInterval(state.timer.intervalId);
      state.timer.intervalId = null;
    }
    state.timer.running = false;
    renderTimer();
  }

  function startTimer() {
    if (state.timer.remainingSeconds <= 0) {
      state.timer.remainingSeconds = state.timer.presetSeconds;
    }
    if (state.timer.running) return;
    state.timer.running = true;
    renderTimer();
    state.timer.intervalId = setInterval(() => {
      state.timer.remainingSeconds -= 1;
      if (state.timer.remainingSeconds <= 0) {
        state.timer.remainingSeconds = 0;
        stopTimer();
        playTimerChime();
        return;
      }
      renderTimer();
    }, 1000);
  }

  function bindEvents() {
    els.activeDateInput.value = state.activeDate;
    els.activeDateInput.addEventListener('change', async () => {
      if (!els.activeDateInput.value) return;
      state.activeDate = els.activeDateInput.value;
      await loadDashboard();
      await loadCoach();
    });

    document.querySelectorAll('[data-habit-action]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const type = btn.dataset.habitAction;
        const delta = Number(btn.dataset.delta);
        const h = state.dashboard?.habit;
        if (!h) return;
        if (type === 'water') await updateHabit({ waterMl: Math.max(0, h.waterMl + delta) });
        if (type === 'steps') await updateHabit({ steps: Math.max(0, h.steps + delta) });
        if (type === 'protein') await updateHabit({ proteinG: Math.max(0, h.proteinG + delta) });
        if (type === 'sleep') await updateHabit({ sleepHours: Math.max(0, Math.min(24, Number((h.sleepHours + delta).toFixed(1)))) });
      });
    });

    els.mobilityToggleBtn.addEventListener('click', async () => {
      const current = Boolean(state.dashboard?.habit?.mobilityDone);
      await updateHabit({ mobilityDone: !current });
    });

    els.weeklyGrid.addEventListener('click', async (e) => {
      const cell = e.target.closest('[data-select-date]');
      if (!cell) return;
      state.activeDate = cell.dataset.selectDate;
      els.activeDateInput.value = state.activeDate;
      await loadDashboard();
    });

    document.querySelectorAll('.preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.preset-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        stopTimer();
        state.timer.presetSeconds = Number(btn.dataset.seconds);
        state.timer.remainingSeconds = state.timer.presetSeconds;
        renderTimer();
      });
    });

    els.timerToggleBtn.addEventListener('click', () => {
      if (state.timer.running) stopTimer();
      else startTimer();
    });

    els.timerMinusBtn.addEventListener('click', () => {
      state.timer.remainingSeconds = Math.max(5, state.timer.remainingSeconds - 15);
      renderTimer();
    });

    els.timerPlusBtn.addEventListener('click', () => {
      state.timer.remainingSeconds = Math.min(600, state.timer.remainingSeconds + 15);
      if (state.timer.remainingSeconds > state.timer.presetSeconds) {
        state.timer.presetSeconds = state.timer.remainingSeconds;
      }
      renderTimer();
    });

    els.timerResetBtn.addEventListener('click', () => {
      stopTimer();
      state.timer.remainingSeconds = state.timer.presetSeconds;
      renderTimer();
    });

    document.querySelectorAll('[data-lift]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.exercises.push({
          name: btn.dataset.lift,
          sets: [{ reps: 8, weight: 60, unit: 'kg' }]
        });
        renderExerciseBuilder();
      });
    });

    els.addExerciseBtn.addEventListener('click', () => {
      state.exercises.push({
        name: '',
        sets: [{ reps: 10, weight: 20, unit: 'kg' }]
      });
      renderExerciseBuilder();
    });

    els.exerciseBuilderList.addEventListener('input', (e) => {
      const target = e.target;
      if (target.dataset.exName !== undefined) {
        state.exercises[Number(target.dataset.exName)].name = target.value;
        return;
      }
      if (target.dataset.field) {
        const ex = state.exercises[Number(target.dataset.ex)];
        const set = ex.sets[Number(target.dataset.set)];
        if (target.dataset.field === 'unit') set.unit = target.value;
        else set[target.dataset.field] = Number(target.value);
        updateLiveVolume();
      }
    });

    els.exerciseBuilderList.addEventListener('click', (e) => {
      const addSetBtn = e.target.closest('[data-add-set]');
      if (addSetBtn) {
        const ex = state.exercises[Number(addSetBtn.dataset.addSet)];
        const last = ex.sets[ex.sets.length - 1] || { reps: 8, weight: 40, unit: 'kg' };
        ex.sets.push({ ...last });
        renderExerciseBuilder();
        return;
      }
      const removeExBtn = e.target.closest('[data-remove-ex]');
      if (removeExBtn) {
        if (state.exercises.length === 1) return;
        state.exercises.splice(Number(removeExBtn.dataset.removeEx), 1);
        renderExerciseBuilder();
        return;
      }
      const removeSetBtn = e.target.closest('[data-remove-set]');
      if (removeSetBtn) {
        const [exIdx, setIdx] = removeSetBtn.dataset.removeSet.split(':').map(Number);
        if (state.exercises[exIdx].sets.length === 1) return;
        state.exercises[exIdx].sets.splice(setIdx, 1);
        renderExerciseBuilder();
      }
    });

    els.workoutForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      els.workoutFormFeedback.classList.remove('error');
      els.workoutFormFeedback.textContent = '';

      try {
        await api('/api/workouts', {
          method: 'POST',
          body: JSON.stringify({
            date: state.activeDate,
            title: els.workoutTitleInput.value.trim(),
            category: els.workoutCategoryInput.value,
            durationMinutes: Number(els.workoutDurationInput.value),
            notes: els.workoutNotesInput.value.trim(),
            exercises: state.exercises
          })
        });
        els.workoutTitleInput.value = '';
        els.workoutNotesInput.value = '';
        els.workoutFormFeedback.textContent = 'Workout logged & PRs updated!';
        await loadDashboard();
        await loadCoach();
      } catch (err) {
        els.workoutFormFeedback.classList.add('error');
        els.workoutFormFeedback.textContent = err.message;
      }
    });

    els.workoutHistoryList.addEventListener('click', async (e) => {
      const delBtn = e.target.closest('[data-delete-workout]');
      if (!delBtn) return;
      const id = delBtn.dataset.deleteWorkout;
      await api(`/api/workouts/${encodeURIComponent(id)}`, { method: 'DELETE' });
      await loadDashboard();
      await loadCoach();
    });

    els.refreshCoachBtn.addEventListener('click', loadCoach);

    if (els.speakCoachBtn) {
      els.speakCoachBtn.addEventListener('click', async () => {
        const text = `${els.coachSummary.textContent}. Focus: ${els.coachFocus.textContent}. Recovery: ${els.coachRecovery.textContent}`;
        els.speakCoachBtn.disabled = true;
        els.speakCoachBtn.textContent = 'Speaking...';
        try {
          const res = await api('/api/sarvam/tts', {
            method: 'POST',
            body: JSON.stringify({
              text,
              languageCode: 'en-IN',
              speaker: 'ashwin_en_sports_energetic'
            })
          });
          if (res.audioBase64) {
            const audio = new Audio(`data:${res.mimeType || 'audio/wav'};base64,${res.audioBase64}`);
            await audio.play();
          } else if ('speechSynthesis' in window) {
            window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
          }
        } catch (err) {
          els.coachSummary.textContent = `${els.coachSummary.textContent} (Audio: ${err.message})`;
        } finally {
          els.speakCoachBtn.disabled = false;
          els.speakCoachBtn.textContent = 'Listen (Bulbul v4)';
        }
      });
    }

    if (els.quickParseBtn) {
      els.quickParseBtn.addEventListener('click', async () => {
        const text = (els.quickParseInput.value || '').trim() || 'Bench Press 4x8 @ 60kg, Romanian Deadlift 3x10 @ 80kg';
        els.quickParseBtn.disabled = true;
        els.quickParseBtn.textContent = 'Parsing...';
        try {
          const parsed = await api('/api/workouts/parse', {
            method: 'POST',
            body: JSON.stringify({ text })
          });
          els.workoutTitleInput.value = parsed.title || 'Parsed Workout';
          els.workoutCategoryInput.value = parsed.category || 'Strength';
          state.exercises = parsed.exercises;
          renderExerciseBuilder();
          els.workoutFormFeedback.classList.remove('error');
          els.workoutFormFeedback.textContent = `Parsed via ${parsed.source === 'sarvam' ? 'Sarvam AI (105B)' : 'built-in parser'} — review and click Save Workout!`;
        } catch (err) {
          els.workoutFormFeedback.classList.add('error');
          els.workoutFormFeedback.textContent = err.message;
        } finally {
          els.quickParseBtn.disabled = false;
          els.quickParseBtn.textContent = 'AI Parse';
        }
      });
    }

    els.openGoalsBtn.addEventListener('click', () => {
      const g = state.dashboard?.goals;
      if (g) {
        els.goalWaterInput.value = g.waterGoalMl;
        els.goalSleepInput.value = g.sleepGoalHours;
        els.goalStepsInput.value = g.stepsGoal;
        els.goalProteinInput.value = g.proteinGoalG;
        els.goalWeeklyWorkoutsInput.value = g.weeklyWorkoutTarget;
      }
      els.goalsFeedback.textContent = '';
      els.goalsDialog.showModal();
    });

    els.closeGoalsBtn.addEventListener('click', () => els.goalsDialog.close());

    els.goalsForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/api/goals', {
          method: 'PUT',
          body: JSON.stringify({
            waterGoalMl: Number(els.goalWaterInput.value),
            sleepGoalHours: Number(els.goalSleepInput.value),
            stepsGoal: Number(els.goalStepsInput.value),
            proteinGoalG: Number(els.goalProteinInput.value),
            weeklyWorkoutTarget: Number(els.goalWeeklyWorkoutsInput.value)
          })
        });
        els.goalsDialog.close();
        await loadDashboard();
        await loadCoach();
      } catch (err) {
        els.goalsFeedback.classList.add('error');
        els.goalsFeedback.textContent = err.message;
      }
    });
  }

  async function init() {
    renderExerciseBuilder();
    renderTimer();
    bindEvents();
    await loadDashboard();
    await loadCoach();
  }

  init();
})();
