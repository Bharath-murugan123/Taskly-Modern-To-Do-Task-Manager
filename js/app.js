import { StorageService, getSampleTasks } from './storage.js';
import { TaskStore, getTodayDateString } from './tasks.js';
import { CalendarView } from './calendar.js';
import { StatisticsView } from './statistics.js';
import { ReminderEngine } from './reminders.js';
import { PomodoroTimer } from './pomodoro.js';
import { Extras } from './extras.js';

const CIRCUMFERENCE = 2 * Math.PI * 68;
let pendingDeleteTaskId = null;

function showToast(message) {
  const stack = document.getElementById('toastStack');
  if (!stack) return;

  const toast = document.createElement('div');
  toast.className = 'toast-item';
  toast.textContent = message;
  stack.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3400);
}

function setActiveSection(sectionName) {
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.section === sectionName);
  });

  document.querySelectorAll('.view-panel').forEach((panel) => {
    panel.classList.toggle('active', panel.id === `view-${sectionName}`);
  });

  document.getElementById('sidebar')?.classList.remove('open');
  document.getElementById('sidebarBackdrop')?.classList.remove('open');

  if (sectionName === 'calendar') {
    CalendarView.render((id) => openEditTaskModal(id));
  } else if (sectionName === 'statistics') {
    StatisticsView.render();
  } else if (sectionName === 'settings') {
    ReminderEngine.updatePermissionStatusLabel();
  }
}

function applyTheme(themeClass) {
  document.body.className = themeClass;
  const isDark = themeClass === 'dark-theme';
  const label = document.getElementById('themeToggleLabel');
  if (label) {
    label.textContent = isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode';
  }
  Extras.applyAccent();
}

function clearFormErrors() {
  document.getElementById('titleError').textContent = '';
  document.getElementById('dueDateError').textContent = '';
  document.getElementById('reminderError').textContent = '';
}

function openCreateTaskModal(presetDate = '') {
  clearFormErrors();
  document.getElementById('taskModalTitle').textContent = 'Add New Task';
  document.getElementById('taskForm').reset();
  document.getElementById('taskEditId').value = '';
  document.getElementById('taskDueDate').value = presetDate || CalendarView.selectedDate || getTodayDateString();
  document.getElementById('reminderDatetimeWrap').hidden = true;
  document.getElementById('taskModal').classList.add('open');
  document.getElementById('taskTitle').focus();
}

function openEditTaskModal(taskId) {
  const task = TaskStore.getById(taskId);
  if (!task) return;

  clearFormErrors();
  document.getElementById('taskModalTitle').textContent = 'Edit Task';
  document.getElementById('taskEditId').value = task.id;
  document.getElementById('taskTitle').value = task.title;
  document.getElementById('taskDescription').value = task.description || '';
  document.getElementById('taskCategory').value = task.category;
  document.getElementById('taskPriority').value = task.priority;
  document.getElementById('taskStatus').value = task.status;
  document.getElementById('taskDueDate').value = task.dueDate;
  document.getElementById('taskDueTime').value = task.dueTime || '';

  const remEnabled = Boolean(task.reminderEnabled);
  document.getElementById('taskReminderEnabled').checked = remEnabled;
  document.getElementById('reminderDatetimeWrap').hidden = !remEnabled;
  document.getElementById('taskReminderDatetime').value = task.reminderDatetime || '';

  document.getElementById('taskModal').classList.add('open');
  document.getElementById('taskTitle').focus();
}

function closeTaskModal() {
  document.getElementById('taskModal').classList.remove('open');
}

function openDeleteConfirm(task) {
  pendingDeleteTaskId = task.id;
  document.getElementById('confirmModalMessage').textContent =
    `Delete "${task.title}"? This action cannot be undone.`;
  document.getElementById('confirmModal').classList.add('open');
}

function closeDeleteConfirm() {
  pendingDeleteTaskId = null;
  document.getElementById('confirmModal').classList.remove('open');
}

function buildTaskCardElement(task, compact = false) {
  const isDone = task.status === 'Completed';
  const card = document.createElement('article');
  card.className = 'task-item-card';
  if (task.priority === 'High') card.classList.add('priority-high');
  if (isDone) card.classList.add('is-completed');

  const left = document.createElement('div');
  left.className = 'task-card-left';

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.className = 'task-check';
  checkbox.checked = isDone;
  checkbox.setAttribute('aria-label', `Mark "${task.title}" as completed`);
  checkbox.addEventListener('change', () => {
    const nextStatus = checkbox.checked ? 'Completed' : 'To Do';
    TaskStore.updateTask(task.id, { status: nextStatus });
    refreshAll();
    showToast(
      checkbox.checked ? `Completed "${task.title}"` : `Reopened "${task.title}"`
    );
  });

  const body = document.createElement('div');
  const titleEl = document.createElement('div');
  titleEl.className = 'task-card-title';
  titleEl.textContent = task.title;
  body.appendChild(titleEl);

  if (!compact && task.description) {
    const descEl = document.createElement('p');
    descEl.className = 'task-card-desc';
    descEl.textContent = task.description;
    body.appendChild(descEl);
  }

  const tags = document.createElement('div');
  tags.className = 'tag-row';

  const catTag = document.createElement('span');
  catTag.className = 'tag tag-cat';
  catTag.textContent = task.category;
  tags.appendChild(catTag);

  const prioTag = document.createElement('span');
  prioTag.className = `tag tag-prio-${task.priority.toLowerCase()}`;
  prioTag.textContent = `${task.priority} Priority`;
  tags.appendChild(prioTag);

  const statusTag = document.createElement('span');
  statusTag.className = `tag ${isDone ? 'tag-status-done' : 'tag-status-other'}`;
  statusTag.textContent = task.status;
  tags.appendChild(statusTag);

  const dateTag = document.createElement('span');
  dateTag.className = 'tag tag-status-other';
  dateTag.textContent = `Due ${task.dueDate}${task.dueTime ? ` · ${task.dueTime}` : ''}`;
  tags.appendChild(dateTag);

  // Extra: overdue / due-today badges
  if (!isDone && task.dueDate) {
    const today = getTodayDateString();
    if (task.dueDate < today) {
      const overdueTag = document.createElement('span');
      overdueTag.className = 'tag tag-overdue';
      overdueTag.textContent = 'Overdue';
      tags.appendChild(overdueTag);
      card.classList.add('is-overdue');
    } else if (task.dueDate === today) {
      const todayTag = document.createElement('span');
      todayTag.className = 'tag tag-due-today';
      todayTag.textContent = 'Due today';
      tags.appendChild(todayTag);
    }
  }

  body.appendChild(tags);
  left.appendChild(checkbox);
  left.appendChild(body);

  const actions = document.createElement('div');
  actions.className = 'task-card-actions';

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'btn-ghost';
  editBtn.textContent = 'Edit';
  editBtn.addEventListener('click', () => openEditTaskModal(task.id));

  const delBtn = document.createElement('button');
  delBtn.type = 'button';
  delBtn.className = 'btn-danger';
  delBtn.textContent = 'Delete';
  delBtn.addEventListener('click', () => openDeleteConfirm(task));

  actions.appendChild(editBtn);
  actions.appendChild(delBtn);

  card.appendChild(left);
  card.appendChild(actions);
  return card;
}

function renderDashboard() {
  const counts = TaskStore.getSummaryCounts();
  document.getElementById('sumTotal').textContent = String(counts.total);
  document.getElementById('sumCompleted').textContent = String(counts.completed);
  document.getElementById('sumPending').textContent = String(counts.pending);
  document.getElementById('sumOverdue').textContent = String(counts.overdue);

  const pct = counts.total ? Math.round((counts.completed / counts.total) * 100) : 0;
  document.getElementById('dailyProgressPct').textContent = `${pct}%`;

  const circle = document.getElementById('dailyProgressCircle');
  if (circle) {
    const offset = CIRCUMFERENCE - (pct / 100) * CIRCUMFERENCE;
    circle.style.strokeDashoffset = String(offset);
  }

  const noteEl = document.getElementById('dailyProgressNote');
  if (noteEl) {
    noteEl.textContent = counts.total
      ? `${counts.completed} of ${counts.total} tasks completed.`
      : 'Add your first task to start tracking progress.';
  }

  const todayStr = getTodayDateString();
  const todaysTasks = TaskStore.getAll().filter((t) => t.dueDate === todayStr);
  const badge = document.getElementById('todayCountBadge');
  if (badge) {
    badge.textContent = `${todaysTasks.length} ${todaysTasks.length === 1 ? 'task' : 'tasks'}`;
  }

  const timelineEl = document.getElementById('todayTimelineList');
  if (!timelineEl) return;
  timelineEl.innerHTML = '';

  if (!todaysTasks.length) {
    timelineEl.innerHTML = `
      <div class="empty-state">
        <h3>Nothing due today</h3>
        <p>Click "+ Add Task" to plan today's priorities.</p>
      </div>`;
    return;
  }

  todaysTasks.forEach((task) => {
    timelineEl.appendChild(buildTaskCardElement(task, true));
  });
}

function renderTaskListView() {
  const container = document.getElementById('tasksListContainer');
  if (!container) return;

  const filtered = TaskStore.filterAndSort({
    search: document.getElementById('searchTitleInput')?.value || '',
    category: document.getElementById('filterCategorySelect')?.value || 'ALL',
    priority: document.getElementById('filterPrioritySelect')?.value || 'ALL',
    status: document.getElementById('filterStatusSelect')?.value || 'ALL',
    sortBy: document.getElementById('sortTasksSelect')?.value || 'dueDate'
  });

  container.innerHTML = '';
  if (!filtered.length) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>No matching tasks found</h3>
        <p>Adjust your search or filters, or create a new task.</p>
      </div>`;
    return;
  }

  filtered.forEach((task) => {
    container.appendChild(buildTaskCardElement(task, false));
  });
}

function renderKanbanBoard() {
  const columns = [
    { status: 'To Do', zoneId: 'colToDo', countId: 'countToDo' },
    { status: 'In Progress', zoneId: 'colInProgress', countId: 'countInProgress' },
    { status: 'Completed', zoneId: 'colCompleted', countId: 'countCompleted' }
  ];

  const allTasks = TaskStore.getAll();

  columns.forEach(({ status, zoneId, countId }) => {
    const zone = document.getElementById(zoneId);
    const countBadge = document.getElementById(countId);
    if (!zone) return;

    const items = allTasks.filter((t) => t.status === status);
    if (countBadge) countBadge.textContent = String(items.length);

    zone.innerHTML = '';
    if (!items.length) {
      zone.innerHTML = `<p class="panel-sub" style="padding:0.75rem;text-align:center;">No tasks in ${status}</p>`;
      return;
    }

    items.forEach((task) => {
      const card = document.createElement('div');
      card.className = 'kanban-card';
      card.draggable = true;
      if (task.priority === 'High') card.classList.add('priority-high');
      if (task.status === 'Completed') card.classList.add('is-completed');

      card.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', task.id);
        e.dataTransfer.effectAllowed = 'move';
      });

      const title = document.createElement('div');
      title.className = 'task-card-title';
      title.textContent = task.title;
      card.appendChild(title);

      if (task.description) {
        const desc = document.createElement('p');
        desc.className = 'task-card-desc';
        desc.textContent = task.description;
        card.appendChild(desc);
      }

      const tags = document.createElement('div');
      tags.className = 'tag-row';
      tags.innerHTML = `
        <span class="tag tag-cat">${task.category}</span>
        <span class="tag tag-prio-${task.priority.toLowerCase()}">${task.priority}</span>
        <span class="tag tag-status-other">${task.dueDate}</span>`;
      card.appendChild(tags);

      const footer = document.createElement('div');
      footer.className = 'kanban-card-footer';

      // Touch & keyboard-accessible status selector
      const statusSelect = document.createElement('select');
      statusSelect.className = 'kanban-status-select';
      statusSelect.setAttribute('aria-label', `Change status for ${task.title}`);
      ['To Do', 'In Progress', 'Completed'].forEach((st) => {
        const opt = document.createElement('option');
        opt.value = st;
        opt.textContent = st;
        opt.selected = task.status === st;
        statusSelect.appendChild(opt);
      });
      statusSelect.addEventListener('change', () => {
        TaskStore.updateTask(task.id, { status: statusSelect.value });
        refreshAll();
        showToast(`Moved "${task.title}" to ${statusSelect.value}`);
      });

      const btnGroup = document.createElement('div');
      btnGroup.style.display = 'flex';
      btnGroup.style.gap = '0.3rem';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn-ghost';
      editBtn.textContent = 'Edit';
      editBtn.style.padding = '0.3rem 0.55rem';
      editBtn.addEventListener('click', () => openEditTaskModal(task.id));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn-danger';
      delBtn.textContent = 'Del';
      delBtn.style.padding = '0.3rem 0.55rem';
      delBtn.addEventListener('click', () => openDeleteConfirm(task));

      btnGroup.appendChild(editBtn);
      btnGroup.appendChild(delBtn);

      footer.appendChild(statusSelect);
      footer.appendChild(btnGroup);
      card.appendChild(footer);

      zone.appendChild(card);
    });
  });
}

function setupKanbanDragAndDrop() {
  document.querySelectorAll('.kanban-column').forEach((col) => {
    const targetStatus = col.dataset.dropStatus;
    const zone = col.querySelector('.kanban-dropzone');
    if (!zone || !targetStatus) return;

    zone.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      zone.classList.add('drag-over');
    });

    zone.addEventListener('dragleave', () => {
      zone.classList.remove('drag-over');
    });

    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.classList.remove('drag-over');
      const taskId = e.dataTransfer.getData('text/plain');
      if (!taskId) return;

      const task = TaskStore.getById(taskId);
      if (task && task.status !== targetStatus) {
        TaskStore.updateTask(taskId, { status: targetStatus });
        refreshAll();
        showToast(`Moved "${task.title}" to ${targetStatus}`);
      }
    });
  });
}

function closeAllModals() {
  closeTaskModal();
  closeDeleteConfirm();
}

function refreshAll() {
  renderDashboard();
  Extras.renderStreakAndQuote();
  renderTaskListView();
  renderKanbanBoard();
  CalendarView.render((id) => openEditTaskModal(id));
  StatisticsView.render();
}

document.addEventListener('DOMContentLoaded', () => {
  applyTheme(StorageService.loadTheme());

  const dateEl = document.getElementById('currentDateText');
  if (dateEl) {
    dateEl.textContent = new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => setActiveSection(btn.dataset.section));
  });

  document.querySelectorAll('[data-jump-section]').forEach((btn) => {
    btn.addEventListener('click', () => setActiveSection(btn.dataset.jumpSection));
  });

  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebarBackdrop');
  document.getElementById('mobileMenuBtn')?.addEventListener('click', () => {
    sidebar?.classList.toggle('open');
    backdrop?.classList.toggle('open');
  });
  backdrop?.addEventListener('click', () => {
    sidebar?.classList.remove('open');
    backdrop?.classList.remove('open');
  });

  const toggleThemeHandler = () => {
    const next = document.body.classList.contains('dark-theme') ? 'light-theme' : 'dark-theme';
    applyTheme(next);
    StorageService.saveTheme(next);
    showToast(`Switched to ${next === 'dark-theme' ? 'Dark Mode' : 'Light Mode'}`);
  };
  document.getElementById('themeToggleBtn')?.addEventListener('click', toggleThemeHandler);
  document.getElementById('settingsThemeBtn')?.addEventListener('click', toggleThemeHandler);

  // Modal & Form
  document.getElementById('openCreateModalBtn')?.addEventListener('click', () => openCreateTaskModal());
  document.getElementById('closeTaskModalBtn')?.addEventListener('click', closeTaskModal);
  document.getElementById('cancelTaskModalBtn')?.addEventListener('click', closeTaskModal);
  document.getElementById('quickAddForDateBtn')?.addEventListener('click', () => {
    openCreateTaskModal(CalendarView.selectedDate);
  });

  const remCheckbox = document.getElementById('taskReminderEnabled');
  remCheckbox?.addEventListener('change', async () => {
    const wrap = document.getElementById('reminderDatetimeWrap');
    if (wrap) wrap.hidden = !remCheckbox.checked;
    if (remCheckbox.checked) {
      await ReminderEngine.requestPermissionIfAppropriate();
    }
  });

  document.getElementById('taskForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    clearFormErrors();

    const editId = document.getElementById('taskEditId').value;
    const title = document.getElementById('taskTitle').value.trim();
    const dueDate = document.getElementById('taskDueDate').value;
    const dueTime = document.getElementById('taskDueTime').value;
    const description = document.getElementById('taskDescription').value.trim();
    const category = document.getElementById('taskCategory').value;
    const priority = document.getElementById('taskPriority').value;
    const status = document.getElementById('taskStatus').value;
    const reminderEnabled = document.getElementById('taskReminderEnabled').checked;
    const reminderDatetime = document.getElementById('taskReminderDatetime').value;

    let valid = true;
    if (!title) {
      document.getElementById('titleError').textContent = 'Task title is required.';
      valid = false;
    }
    if (!dueDate) {
      document.getElementById('dueDateError').textContent = 'Due date is required.';
      valid = false;
    }
    if (reminderEnabled && !reminderDatetime) {
      document.getElementById('reminderError').textContent = 'Please select a reminder date and time.';
      valid = false;
    }
    if (!valid) return;

    if (editId) {
      TaskStore.updateTask(editId, {
        title,
        description,
        category,
        priority,
        status,
        dueDate,
        dueTime,
        reminderEnabled,
        reminderDatetime: reminderEnabled ? reminderDatetime : null
      });
      ReminderEngine.clearNotifiedForTask(editId);
      showToast(`Updated "${title}"`);
    } else {
      TaskStore.addTask({
        title,
        description,
        category,
        priority,
        status,
        dueDate,
        dueTime,
        reminderEnabled,
        reminderDatetime
      });
      showToast(`Added "${title}"`);
    }

    closeTaskModal();
    refreshAll();
  });

  // Delete Confirmation
  document.getElementById('closeConfirmModalBtn')?.addEventListener('click', closeDeleteConfirm);
  document.getElementById('cancelDeleteBtn')?.addEventListener('click', closeDeleteConfirm);
  document.getElementById('confirmDeleteBtn')?.addEventListener('click', () => {
    if (!pendingDeleteTaskId) return;
    const task = TaskStore.getById(pendingDeleteTaskId);
    TaskStore.deleteTask(pendingDeleteTaskId);
    closeDeleteConfirm();
    refreshAll();
    showToast(`Deleted "${task ? task.title : 'task'}"`);
  });

  // List Filters & Sort
  ['searchTitleInput', 'filterCategorySelect', 'filterPrioritySelect', 'filterStatusSelect', 'sortTasksSelect']
    .forEach((id) => {
      document.getElementById(id)?.addEventListener('input', renderTaskListView);
      document.getElementById(id)?.addEventListener('change', renderTaskListView);
    });

  // Calendar Month Controls
  document.getElementById('prevMonthBtn')?.addEventListener('click', () => CalendarView.prevMonth());
  document.getElementById('nextMonthBtn')?.addEventListener('click', () => CalendarView.nextMonth());

  // Settings Actions
  document.getElementById('requestNotifPermBtn')?.addEventListener('click', async () => {
    const status = await ReminderEngine.requestPermissionIfAppropriate();
    showToast(`Notification permission: ${status}`);
  });

  document.getElementById('resetDemoDataBtn')?.addEventListener('click', () => {
    TaskStore.replaceAll(getSampleTasks());
    refreshAll();
    showToast('Restored sample tasks');
  });

  setupKanbanDragAndDrop();

  // Extra features
  PomodoroTimer.init((msg) => showToast(msg));
  Extras.initSettings({ onToast: showToast, onDataChanged: refreshAll });
  Extras.initShortcuts({
    onNavigate: setActiveSection,
    onNewTask: () => openCreateTaskModal(),
    onCloseModals: closeAllModals
  });

  ReminderEngine.start((msg) => showToast(msg));
  refreshAll();
});