import { StorageService } from './storage.js';

let tasksState = StorageService.loadTasks();

function generateUniqueId() {
  return `task_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Converts an ISO timestamp to the user's local YYYY-MM-DD (avoids UTC off-by-one errors)
export function localDateOf(isoString) {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const TaskStore = {
  getAll() {
    return [...tasksState];
  },

  getById(id) {
    return tasksState.find((t) => t.id === id) || null;
  },

  addTask(payload) {
    const isCompleted = payload.status === 'Completed';
    const newTask = {
      id: generateUniqueId(),
      title: payload.title.trim(),
      description: (payload.description || '').trim(),
      category: payload.category || 'Personal',
      priority: payload.priority || 'Medium',
      status: payload.status || 'To Do',
      dueDate: payload.dueDate,
      dueTime: payload.dueTime || '',
      createdAt: new Date().toISOString(),
      reminderEnabled: Boolean(payload.reminderEnabled),
      reminderDatetime: payload.reminderEnabled ? payload.reminderDatetime || null : null,
      completedAt: isCompleted ? new Date().toISOString() : null
    };

    tasksState.unshift(newTask);
    StorageService.saveTasks(tasksState);
    return newTask;
  },

  updateTask(id, updates) {
    let updatedItem = null;
    tasksState = tasksState.map((task) => {
      if (task.id !== id) return task;

      const nextStatus = updates.status !== undefined ? updates.status : task.status;
      const becameCompleted = nextStatus === 'Completed';
      const nextCompletedAt = becameCompleted
        ? task.completedAt || new Date().toISOString()
        : null;

      updatedItem = {
        ...task,
        ...updates,
        status: nextStatus,
        completedAt: nextCompletedAt
      };
      return updatedItem;
    });

    StorageService.saveTasks(tasksState);
    return updatedItem;
  },

  deleteTask(id) {
    tasksState = tasksState.filter((t) => t.id !== id);
    StorageService.saveTasks(tasksState);
  },

  replaceAll(newList) {
    tasksState = Array.isArray(newList) ? [...newList] : [];
    StorageService.saveTasks(tasksState);
  },

  getSummaryCounts() {
    const today = getTodayDateString();
    const total = tasksState.length;
    const completed = tasksState.filter((t) => t.status === 'Completed').length;
    const pending = tasksState.filter((t) => t.status !== 'Completed').length;
    const overdue = tasksState.filter(
      (t) => t.status !== 'Completed' && t.dueDate && t.dueDate < today
    ).length;

    return { total, completed, pending, overdue };
  },

  filterAndSort({ search = '', category = 'ALL', priority = 'ALL', status = 'ALL', sortBy = 'dueDate' }) {
    const q = search.trim().toLowerCase();
    const prioWeight = { High: 1, Medium: 2, Low: 3 };

    return tasksState
      .filter((task) => {
        if (q && !task.title.toLowerCase().includes(q)) return false;
        if (category !== 'ALL' && task.category !== category) return false;
        if (priority !== 'ALL' && task.priority !== priority) return false;
        if (status !== 'ALL' && task.status !== status) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'priority') {
          return (prioWeight[a.priority] || 9) - (prioWeight[b.priority] || 9);
        }
        if (sortBy === 'createdAt') {
          return new Date(b.createdAt) - new Date(a.createdAt);
        }
        return (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31');
      });
  }
};