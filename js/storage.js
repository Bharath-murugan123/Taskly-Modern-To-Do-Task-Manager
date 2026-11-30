const STORAGE_KEYS = {
  TASKS: 'taskly.v2.tasks',
  THEME: 'taskly.v2.theme',
  NOTIFIED: 'taskly.v2.notifiedIds',
  SEEDED: 'taskly.v2.seeded'
};

function formatLocalDate(offsetDays = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getSampleTasks() {
  const today = formatLocalDate(0);
  const yesterday = formatLocalDate(-1);
  const tomorrow = formatLocalDate(1);
  const nextWeek = formatLocalDate(5);
  const nowIso = new Date().toISOString();

  return [
    {
      id: 'task_demo_1',
      title: 'Finalize Taskly pastel UI layout',
      description: 'Verify lavender sidebar, mint completion cards, and blush high-priority accents.',
      category: 'Work',
      priority: 'High',
      status: 'Completed',
      dueDate: today,
      dueTime: '10:00',
      createdAt: nowIso,
      reminderEnabled: false,
      reminderDatetime: null,
      completedAt: nowIso
    },
    {
      id: 'task_demo_2',
      title: 'Practice ES6 module event handling',
      description: 'Test drag-and-drop Kanban transitions and live filter combinations.',
      category: 'Study',
      priority: 'Medium',
      status: 'In Progress',
      dueDate: today,
      dueTime: '16:30',
      createdAt: nowIso,
      reminderEnabled: false,
      reminderDatetime: null,
      completedAt: null
    },
    {
      id: 'task_demo_3',
      title: 'Update project README & test checklist',
      description: 'Document folder structure and verify local storage persistence.',
      category: 'Work',
      priority: 'High',
      status: 'To Do',
      dueDate: yesterday,
      dueTime: '18:00',
      createdAt: nowIso,
      reminderEnabled: false,
      reminderDatetime: null,
      completedAt: null
    },
    {
      id: 'task_demo_4',
      title: 'Plan weekend reading & grocery list',
      description: 'Pick up fresh fruits and finish two chapters.',
      category: 'Personal',
      priority: 'Low',
      status: 'To Do',
      dueDate: tomorrow,
      dueTime: '',
      createdAt: nowIso,
      reminderEnabled: false,
      reminderDatetime: null,
      completedAt: null
    },
    {
      id: 'task_demo_5',
      title: 'Review monthly calendar milestones',
      description: 'Check upcoming deadlines across Study and Personal goals.',
      category: 'Others',
      priority: 'Medium',
      status: 'To Do',
      dueDate: nextWeek,
      dueTime: '11:15',
      createdAt: nowIso,
      reminderEnabled: false,
      reminderDatetime: null,
      completedAt: null
    }
  ];
}

export const StorageService = {
  loadTasks() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.TASKS);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      }

      const seeded = localStorage.getItem(STORAGE_KEYS.SEEDED);
      if (!seeded) {
        const sample = getSampleTasks();
        this.saveTasks(sample);
        localStorage.setItem(STORAGE_KEYS.SEEDED, 'true');
        return sample;
      }
      return [];
    } catch (error) {
      console.error('Failed to load tasks from Local Storage:', error);
      return [];
    }
  },

  saveTasks(tasks) {
    try {
      localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(tasks));
      localStorage.setItem(STORAGE_KEYS.SEEDED, 'true');
    } catch (error) {
      console.error('Failed to save tasks to Local Storage:', error);
    }
  },

  loadTheme() {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.THEME);
      return saved === 'dark-theme' ? 'dark-theme' : 'light-theme';
    } catch {
      return 'light-theme';
    }
  },

  saveTheme(themeClass) {
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, themeClass);
    } catch (error) {
      console.error('Failed to save theme:', error);
    }
  },

  loadNotifiedIds() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.NOTIFIED);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  saveNotifiedIds(ids) {
    try {
      localStorage.setItem(STORAGE_KEYS.NOTIFIED, JSON.stringify(ids));
    } catch (error) {
      console.error('Failed to save notified IDs:', error);
    }
  }
};