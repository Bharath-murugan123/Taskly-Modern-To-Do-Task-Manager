// Focus timer (Pomodoro) widget – extra feature
const MODES = {
  focus: { label: 'Focus', seconds: 25 * 60 },
  break: { label: 'Break', seconds: 5 * 60 }
};

const SESSIONS_KEY = 'taskly.v2.pomodoroSessions';

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function loadSessions() {
  try {
    const parsed = JSON.parse(localStorage.getItem(SESSIONS_KEY) || '{}');
    return parsed.date === todayKey() ? parsed.count || 0 : 0;
  } catch {
    return 0;
  }
}

function saveSessions(count) {
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify({ date: todayKey(), count }));
  } catch {
    /* storage unavailable – timer still works */
  }
}

export const PomodoroTimer = {
  mode: 'focus',
  remaining: MODES.focus.seconds,
  timerId: null,
  sessions: loadSessions(),
  onToast: null,

  init(onToast) {
    this.onToast = onToast;
    document.getElementById('pomoStartBtn')?.addEventListener('click', () => this.toggle());
    document.getElementById('pomoResetBtn')?.addEventListener('click', () => this.reset());
    document.querySelectorAll('[data-pomo-mode]').forEach((btn) => {
      btn.addEventListener('click', () => this.setMode(btn.dataset.pomoMode));
    });
    this.render();
  },

  get running() {
    return this.timerId !== null;
  },

  toggle() {
    if (this.running) {
      this.pause();
    } else {
      this.timerId = setInterval(() => this.tick(), 1000);
    }
    this.render();
  },

  pause() {
    clearInterval(this.timerId);
    this.timerId = null;
  },

  reset() {
    this.pause();
    this.remaining = MODES[this.mode].seconds;
    this.render();
  },

  setMode(mode) {
    if (!MODES[mode]) return;
    this.pause();
    this.mode = mode;
    this.remaining = MODES[mode].seconds;
    this.render();
  },

  tick() {
    this.remaining -= 1;
    if (this.remaining <= 0) {
      this.pause();
      if (this.mode === 'focus') {
        this.sessions += 1;
        saveSessions(this.sessions);
        this.onToast?.('Focus session complete — take a short break!');
        this.mode = 'break';
      } else {
        this.onToast?.('Break over — ready for the next focus session?');
        this.mode = 'focus';
      }
      this.remaining = MODES[this.mode].seconds;
    }
    this.render();
  },

  render() {
    const mins = String(Math.floor(this.remaining / 60)).padStart(2, '0');
    const secs = String(this.remaining % 60).padStart(2, '0');

    const display = document.getElementById('pomoDisplay');
    if (display) display.textContent = `${mins}:${secs}`;

    const startBtn = document.getElementById('pomoStartBtn');
    if (startBtn) startBtn.textContent = this.running ? 'Pause' : 'Start';

    const sessionEl = document.getElementById('pomoSessions');
    if (sessionEl) {
      sessionEl.textContent = `${this.sessions} focus ${this.sessions === 1 ? 'session' : 'sessions'} today`;
    }

    document.querySelectorAll('[data-pomo-mode]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.pomoMode === this.mode);
    });

    const bar = document.getElementById('pomoBar');
    if (bar) {
      const total = MODES[this.mode].seconds;
      bar.style.width = `${((total - this.remaining) / total) * 100}%`;
    }

    document.title = this.running
      ? `${mins}:${secs} · ${MODES[this.mode].label} – Taskly`
      : 'Taskly – Modern To-Do Task Manager';
  }
};
