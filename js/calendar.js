import { TaskStore, getTodayDateString } from './tasks.js';

function toDateStr(year, monthIndex, day) {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export const CalendarView = {
  viewYear: new Date().getFullYear(),
  viewMonth: new Date().getMonth(),
  selectedDate: getTodayDateString(),

  setSelectedDate(dateStr) {
    if (!dateStr) return;
    this.selectedDate = dateStr;
    const [y, m] = dateStr.split('-').map(Number);
    if (y && m) {
      this.viewYear = y;
      this.viewMonth = m - 1;
    }
    this.render();
  },

  prevMonth() {
    this.viewMonth -= 1;
    if (this.viewMonth < 0) {
      this.viewMonth = 11;
      this.viewYear -= 1;
    }
    this.render();
  },

  nextMonth() {
    this.viewMonth += 1;
    if (this.viewMonth > 11) {
      this.viewMonth = 0;
      this.viewYear += 1;
    }
    this.render();
  },

  render(onSelectTaskToEdit) {
    const gridEl = document.getElementById('calendarGrid');
    const labelEl = document.getElementById('calendarMonthLabel');
    if (!gridEl || !labelEl) return;

    const monthTitle = new Date(this.viewYear, this.viewMonth, 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric'
    });
    labelEl.textContent = monthTitle;

    const firstWeekday = new Date(this.viewYear, this.viewMonth, 1).getDay();
    const totalDays = new Date(this.viewYear, this.viewMonth + 1, 0).getDate();
    const todayStr = getTodayDateString();
    const allTasks = TaskStore.getAll();

    const fragment = document.createDocumentFragment();

    for (let i = 0; i < firstWeekday; i += 1) {
      const padCell = document.createElement('button');
      padCell.type = 'button';
      padCell.className = 'cal-day-btn is-muted';
      padCell.disabled = true;
      padCell.setAttribute('aria-hidden', 'true');
      fragment.appendChild(padCell);
    }

    for (let day = 1; day <= totalDays; day += 1) {
      const dateStr = toDateStr(this.viewYear, this.viewMonth, day);
      const dayTasks = allTasks.filter((t) => t.dueDate === dateStr);

      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'cal-day-btn';
      if (dateStr === todayStr) cell.classList.add('is-today');
      if (dateStr === this.selectedDate) cell.classList.add('is-selected');

      const topRow = document.createElement('div');
      topRow.className = 'cal-day-top';

      const numSpan = document.createElement('span');
      numSpan.textContent = String(day);
      topRow.appendChild(numSpan);

      if (dateStr === todayStr) {
        const badge = document.createElement('span');
        badge.className = 'today-tag';
        badge.textContent = 'Today';
        topRow.appendChild(badge);
      }

      cell.appendChild(topRow);

      dayTasks.slice(0, 2).forEach((task) => {
        const pill = document.createElement('span');
        pill.className = 'cal-event-dot';
        if (task.priority === 'High') pill.classList.add('high');
        if (task.status === 'Completed') pill.classList.add('done');
        pill.textContent = `${task.dueTime ? `${task.dueTime} ` : ''}${task.title}`;
        cell.appendChild(pill);
      });

      if (dayTasks.length > 2) {
        const more = document.createElement('span');
        more.className = 'cal-event-dot';
        more.textContent = `+${dayTasks.length - 2} more`;
        cell.appendChild(more);
      }

      cell.addEventListener('click', () => {
        this.selectedDate = dateStr;
        this.render(onSelectTaskToEdit);
      });

      fragment.appendChild(cell);
    }

    gridEl.innerHTML = '';
    gridEl.appendChild(fragment);

    this.renderSelectedDatePanel(allTasks, onSelectTaskToEdit);
  },

  renderSelectedDatePanel(allTasks, onSelectTaskToEdit) {
    const headingEl = document.getElementById('selectedDateHeading');
    const subEl = document.getElementById('selectedDateSub');
    const listEl = document.getElementById('selectedDateTasksList');
    if (!headingEl || !subEl || !listEl) return;

    const [y, m, d] = this.selectedDate.split('-').map(Number);
    const formatted = new Date(y, (m || 1) - 1, d || 1).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });

    headingEl.textContent = formatted;
    const matches = allTasks.filter((t) => t.dueDate === this.selectedDate);
    subEl.textContent = matches.length
      ? `${matches.length} task(s) scheduled — click a task to edit`
      : 'No tasks on this date yet';

    listEl.innerHTML = '';
    if (!matches.length) {
      listEl.innerHTML = `<p class="panel-sub">Use "+ Add Task on This Date" to schedule something here.</p>`;
      return;
    }

    matches.forEach((task) => {
      const row = document.createElement('div');
      row.className = 'mini-date-task';
      row.tabIndex = 0;
      row.setAttribute('role', 'button');

      const titleSpan = document.createElement('span');
      titleSpan.style.fontWeight = '700';
      titleSpan.style.fontSize = '0.86rem';
      titleSpan.textContent = task.title;

      const metaSpan = document.createElement('span');
      metaSpan.className = `tag ${task.status === 'Completed' ? 'tag-status-done' : 'tag-cat'}`;
      metaSpan.textContent = task.status;

      row.appendChild(titleSpan);
      row.appendChild(metaSpan);

      const openEdit = () => {
        if (typeof onSelectTaskToEdit === 'function') onSelectTaskToEdit(task.id);
      };
      row.addEventListener('click', openEdit);
      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openEdit();
        }
      });

      listEl.appendChild(row);
    });
  }
};