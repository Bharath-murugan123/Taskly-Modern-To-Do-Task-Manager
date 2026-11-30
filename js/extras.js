// Extra features: streak, daily quote, accent colours, import/export, shortcuts
import { TaskStore, localDateOf, getTodayDateString } from './tasks.js';

const ACCENT_KEY = 'taskly.v2.accent';

const ACCENTS = {
  violet: { name: 'Violet', light: '#6D5CE7', dark: '#9B8CFF' },
  ocean: { name: 'Ocean', light: '#2F7FD1', dark: '#6DB3FF' },
  rose: { name: 'Rose', light: '#D6437A', dark: '#FF8FB5' },
  forest: { name: 'Forest', light: '#2E8B62', dark: '#6FD9A2' },
  amber: { name: 'Amber', light: '#C77A0A', dark: '#FFC35A' }
};

const QUOTES = [
  'Small steps every day add up to big results.',
  'Done is better than perfect — start with the next small task.',
  'Focus on progress, not on being busy.',
  'Plan the work, then work the plan.',
  'One finished task beats ten half-started ones.',
  'Clear tasks make a clear mind.',
  'Consistency turns effort into habit.',
  'Tackle the hardest task while your energy is fresh.',
  'Break big goals into tasks you can finish today.',
  'A short list you complete beats a long list you ignore.'
];

function safeGet(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}

export const Extras = {
  accent: safeGet(ACCENT_KEY) in ACCENTS ? safeGet(ACCENT_KEY) : 'violet',

  /* ---------- Accent colour ---------- */
  applyAccent() {
    const palette = ACCENTS[this.accent] || ACCENTS.violet;
    const isDark = document.body.classList.contains('dark-theme');
    const color = isDark ? palette.dark : palette.light;
    const base = isDark ? '#13121D' : '#FFFFFF';
    const style = document.body.style;
    style.setProperty('--accent-lavender', color);
    style.setProperty('--pastel-lavender', `color-mix(in srgb, ${color} ${isDark ? 20 : 14}%, ${base})`);
    style.setProperty('--pastel-lavender-deep', `color-mix(in srgb, ${color} ${isDark ? 30 : 24}%, ${base})`);
    style.setProperty('--accent-lavender-text', isDark ? '#F5F3FF' : `color-mix(in srgb, ${color} 70%, #000)`);
  },

  renderAccentPicker() {
    const mount = document.getElementById('accentPicker');
    if (!mount) return;
    mount.innerHTML = '';
    Object.entries(ACCENTS).forEach(([key, palette]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'accent-swatch';
      btn.style.setProperty('--swatch', palette.light);
      btn.title = palette.name;
      btn.setAttribute('aria-label', `${palette.name} accent`);
      btn.setAttribute('aria-pressed', String(key === this.accent));
      btn.addEventListener('click', () => {
        this.accent = key;
        safeSet(ACCENT_KEY, key);
        this.applyAccent();
        this.renderAccentPicker();
      });
      mount.appendChild(btn);
    });
  },

  /* ---------- Streak + quote ---------- */
  computeStreak() {
    const doneDays = new Set(
      TaskStore.getAll()
        .filter((t) => t.completedAt)
        .map((t) => localDateOf(t.completedAt))
    );

    const cursor = new Date();
    const fmt = (d) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    // A streak is still alive if today has no completion yet but yesterday does.
    if (!doneDays.has(fmt(cursor))) cursor.setDate(cursor.getDate() - 1);

    let streak = 0;
    while (doneDays.has(fmt(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  },

  renderStreakAndQuote() {
    const streak = this.computeStreak();
    const streakEl = document.getElementById('streakValue');
    if (streakEl) streakEl.textContent = String(streak);
    const unitEl = document.getElementById('streakUnit');
    if (unitEl) unitEl.textContent = streak === 1 ? 'day' : 'days';

    const noteEl = document.getElementById('streakNote');
    if (noteEl) {
      noteEl.textContent = streak
        ? `${streak}-day completion streak. Keep it going!`
        : 'Complete a task today to start a streak.';
    }

    const quoteEl = document.getElementById('dailyQuote');
    if (quoteEl) {
      const dayOfYear = Math.floor((new Date() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
      quoteEl.textContent = QUOTES[dayOfYear % QUOTES.length];
    }
  },

  /* ---------- Export / Import ---------- */
  exportTasks(onToast) {
    const payload = {
      app: 'Taskly',
      version: 2,
      exportedAt: new Date().toISOString(),
      tasks: TaskStore.getAll()
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `taskly-backup-${getTodayDateString()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    onToast?.(`Exported ${payload.tasks.length} tasks`);
  },

  importTasks(file, onDone, onToast) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const list = Array.isArray(parsed) ? parsed : parsed.tasks;
        if (!Array.isArray(list)) throw new Error('No task list found');

        const clean = list
          .filter((t) => t && typeof t.title === 'string' && t.title.trim() && t.dueDate)
          .map((t, i) => ({
            id: t.id || `task_import_${Date.now().toString(36)}_${i}`,
            title: t.title.trim(),
            description: t.description || '',
            category: ['Personal', 'Work', 'Study', 'Others'].includes(t.category) ? t.category : 'Others',
            priority: ['High', 'Medium', 'Low'].includes(t.priority) ? t.priority : 'Medium',
            status: ['To Do', 'In Progress', 'Completed'].includes(t.status) ? t.status : 'To Do',
            dueDate: t.dueDate,
            dueTime: t.dueTime || '',
            createdAt: t.createdAt || new Date().toISOString(),
            reminderEnabled: Boolean(t.reminderEnabled),
            reminderDatetime: t.reminderDatetime || null,
            completedAt: t.status === 'Completed' ? t.completedAt || new Date().toISOString() : null
          }));

        TaskStore.replaceAll(clean);
        onDone?.();
        onToast?.(`Imported ${clean.length} tasks`);
      } catch (error) {
        onToast?.('Import failed: please choose a valid Taskly backup file');
        console.error(error);
      }
    };
    reader.readAsText(file);
  },

  /* ---------- Keyboard shortcuts ---------- */
  initShortcuts({ onNavigate, onNewTask, onCloseModals }) {
    const sections = ['dashboard', 'tasks', 'kanban', 'calendar', 'statistics', 'settings'];

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        onCloseModals();
        return;
      }

      const target = e.target;
      const typing =
        target instanceof HTMLElement &&
        (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
      if (typing || e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        onNewTask();
      } else if (e.key === '/') {
        e.preventDefault();
        onNavigate('tasks');
        document.getElementById('searchTitleInput')?.focus();
      } else if (/^[1-6]$/.test(e.key)) {
        onNavigate(sections[Number(e.key) - 1]);
      }
    });
  },

  /* ---------- Settings wiring ---------- */
  initSettings({ onToast, onDataChanged }) {
    this.renderAccentPicker();

    document.getElementById('exportTasksBtn')?.addEventListener('click', () => this.exportTasks(onToast));

    const fileInput = document.getElementById('importTasksInput');
    document.getElementById('importTasksBtn')?.addEventListener('click', () => fileInput?.click());
    fileInput?.addEventListener('change', () => {
      const file = fileInput.files && fileInput.files[0];
      if (file) this.importTasks(file, onDataChanged, onToast);
      fileInput.value = '';
    });

    document.getElementById('clearCompletedBtn')?.addEventListener('click', () => {
      const remaining = TaskStore.getAll().filter((t) => t.status !== 'Completed');
      const removed = TaskStore.getAll().length - remaining.length;
      if (!removed) {
        onToast?.('No completed tasks to clear');
        return;
      }
      TaskStore.replaceAll(remaining);
      onDataChanged?.();
      onToast?.(`Cleared ${removed} completed ${removed === 1 ? 'task' : 'tasks'}`);
    });
  }
};
