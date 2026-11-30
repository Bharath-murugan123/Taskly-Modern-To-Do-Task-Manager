import { StorageService } from './storage.js';
import { TaskStore } from './tasks.js';

export const ReminderEngine = {
  notifiedIds: new Set(StorageService.loadNotifiedIds()),
  timerId: null,
  onInAppAlert: null,

  start(onInAppAlert) {
    this.onInAppAlert = onInAppAlert;
    this.checkDueReminders();
    if (this.timerId) clearInterval(this.timerId);
    this.timerId = setInterval(() => this.checkDueReminders(), 20000);
    this.updatePermissionStatusLabel();
  },

  async requestPermissionIfAppropriate() {
    if (!('Notification' in window)) {
      this.updatePermissionStatusLabel();
      return 'unsupported';
    }
    if (Notification.permission === 'default') {
      try {
        const result = await Notification.requestPermission();
        this.updatePermissionStatusLabel();
        return result;
      } catch {
        this.updatePermissionStatusLabel();
        return Notification.permission;
      }
    }
    this.updatePermissionStatusLabel();
    return Notification.permission;
  },

  updatePermissionStatusLabel() {
    const labelEl = document.getElementById('notificationPermissionText');
    if (!labelEl) return;

    if (!('Notification' in window)) {
      labelEl.textContent = 'Status: Browser notifications not supported — using in-app alerts.';
      return;
    }

    if (Notification.permission === 'granted') {
      labelEl.textContent = 'Status: Enabled (Browser notifications + in-app toast).';
    } else if (Notification.permission === 'denied') {
      labelEl.textContent = 'Status: Blocked in browser — using in-app toast fallback.';
    } else {
      labelEl.textContent = 'Status: Not requested yet (will ask when enabling a reminder).';
    }
  },

  checkDueReminders() {
    const nowMs = Date.now();
    const tasks = TaskStore.getAll();
    let changed = false;

    tasks.forEach((task) => {
      if (!task.reminderEnabled || !task.reminderDatetime || task.status === 'Completed') {
        return;
      }
      if (this.notifiedIds.has(task.id)) return;

      const targetMs = new Date(task.reminderDatetime).getTime();
      if (Number.isNaN(targetMs)) return;

      if (nowMs >= targetMs) {
        this.dispatchReminder(task);
        this.notifiedIds.add(task.id);
        changed = true;
      }
    });

    if (changed) {
      StorageService.saveNotifiedIds([...this.notifiedIds]);
    }
  },

  clearNotifiedForTask(taskId) {
    if (this.notifiedIds.delete(taskId)) {
      StorageService.saveNotifiedIds([...this.notifiedIds]);
    }
  },

  dispatchReminder(task) {
    const message = `Reminder: "${task.title}" (${task.priority} priority)`;

    if (typeof this.onInAppAlert === 'function') {
      this.onInAppAlert(message);
    }

    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification('Taskly Reminder', {
          body: `${task.title} — Due ${task.dueDate}${task.dueTime ? ` at ${task.dueTime}` : ''}`
        });
      } catch (error) {
        console.warn('Browser notification failed, relying on in-app toast:', error);
      }
    }
  }
};