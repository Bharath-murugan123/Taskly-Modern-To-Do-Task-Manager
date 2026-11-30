import { TaskStore, getTodayDateString, localDateOf } from './tasks.js';

function getCurrentWeekDays() {
  const now = new Date();
  const dayIndex = now.getDay(); // 0 = Sun ... 6 = Sat
  const sunday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayIndex);
  const labels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const todayStr = getTodayDateString();

  return labels.map((label, idx) => {
    const d = new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + idx);
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return { label, dateStr, isToday: dateStr === todayStr };
  });
}

function createSvgBarChart(weekDays, dailyCounts) {
  const svgNS = 'http://www.w3.org/2000/svg';
  const width = 520;
  const height = 215;
  const padLeft = 28;
  const padRight = 14;
  const padTop = 24;
  const padBottom = 34;

  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const slotW = plotW / weekDays.length;
  const barW = Math.min(34, slotW * 0.52);
  const maxVal = Math.max(...dailyCounts, 1);

  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('class', 'weekly-svg');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Daily completed tasks bar chart for the current week');

  const baseline = document.createElementNS(svgNS, 'line');
  baseline.setAttribute('x1', String(padLeft));
  baseline.setAttribute('y1', String(padTop + plotH));
  baseline.setAttribute('x2', String(width - padRight));
  baseline.setAttribute('y2', String(padTop + plotH));
  baseline.setAttribute('stroke', 'currentColor');
  baseline.setAttribute('stroke-opacity', '0.2');
  svg.appendChild(baseline);

  weekDays.forEach((day, idx) => {
    const count = dailyCounts[idx];
    const barH = count === 0 ? 5 : Math.max(12, (count / maxVal) * plotH);
    const x = padLeft + idx * slotW + (slotW - barW) / 2;
    const y = padTop + plotH - barH;

    const rect = document.createElementNS(svgNS, 'rect');
    rect.setAttribute('x', x.toFixed(1));
    rect.setAttribute('y', y.toFixed(1));
    rect.setAttribute('width', barW.toFixed(1));
    rect.setAttribute('height', barH.toFixed(1));
    rect.setAttribute('rx', '7');
    rect.setAttribute('fill', day.isToday ? '#6D5CE7' : '#8A7CF0');
    rect.setAttribute('fill-opacity', count === 0 ? '0.25' : '0.9');
    svg.appendChild(rect);

    const valText = document.createElementNS(svgNS, 'text');
    valText.setAttribute('x', (x + barW / 2).toFixed(1));
    valText.setAttribute('y', (y - 6).toFixed(1));
    valText.setAttribute('text-anchor', 'middle');
    valText.setAttribute('font-size', '11');
    valText.setAttribute('font-weight', '700');
    valText.setAttribute('fill', 'currentColor');
    valText.textContent = String(count);
    svg.appendChild(valText);

    const dayText = document.createElementNS(svgNS, 'text');
    dayText.setAttribute('x', (x + barW / 2).toFixed(1));
    dayText.setAttribute('y', String(height - 10));
    dayText.setAttribute('text-anchor', 'middle');
    dayText.setAttribute('font-size', '11');
    dayText.setAttribute('font-weight', day.isToday ? '800' : '600');
    dayText.setAttribute('fill', 'currentColor');
    dayText.textContent = day.label;
    svg.appendChild(dayText);
  });

  return svg;
}

export const StatisticsView = {
  render() {
    const fullContainer = document.getElementById('statisticsContainer');
    const miniContainer = document.getElementById('dashWeeklyMiniChart');
    const tasks = TaskStore.getAll();
    const summary = TaskStore.getSummaryCounts();

    if (!tasks.length) {
      const emptyMarkup = `
        <div class="empty-state">
          <h3>Insufficient task data</h3>
          <p>Create and complete tasks to see weekly productivity trends and category breakdowns.</p>
        </div>`;
      if (fullContainer) fullContainer.innerHTML = emptyMarkup;
      if (miniContainer) miniContainer.innerHTML = `<p class="panel-sub">No tasks stored yet for this week.</p>`;
      return;
    }

    const weekDays = getCurrentWeekDays();
    const weekSet = new Set(weekDays.map((d) => d.dateStr));

    const createdThisWeek = tasks.filter((t) => {
      const createdDay = localDateOf(t.createdAt);
      return weekSet.has(createdDay);
    }).length;

    const dailyCounts = weekDays.map((day) =>
      tasks.filter((t) => t.completedAt && localDateOf(t.completedAt) === day.dateStr).length
    );

    const completedThisWeek = dailyCounts.reduce((acc, n) => acc + n, 0);
    const completionPct = summary.total
      ? Math.round((summary.completed / summary.total) * 100)
      : 0;

    if (miniContainer) {
      miniContainer.innerHTML = '';
      miniContainer.appendChild(createSvgBarChart(weekDays, dailyCounts));
    }

    if (!fullContainer) return;

    const categories = ['Personal', 'Work', 'Study', 'Others'];
    const catHtml = categories
      .map((cat) => {
        const count = tasks.filter((t) => t.category === cat).length;
        const pct = summary.total ? Math.round((count / summary.total) * 100) : 0;
        return `
          <div>
            <div class="cat-row-head">
              <span>${cat}</span>
              <span>${count} (${pct}%)</span>
            </div>
            <div class="cat-track">
              <div class="cat-fill" style="width: ${pct}%"></div>
            </div>
          </div>`;
      })
      .join('');

    fullContainer.innerHTML = `
      <div class="panel-head">
        <div>
          <h2>Weekly Productivity Statistics</h2>
          <p class="panel-sub">Calculated live from your saved tasks in Local Storage</p>
        </div>
      </div>

      <div class="stats-top-grid">
        <div class="stat-tile">
          <strong>${createdThisWeek}</strong>
          <span>Created This Week</span>
        </div>
        <div class="stat-tile">
          <strong>${completedThisWeek}</strong>
          <span>Completed This Week</span>
        </div>
        <div class="stat-tile">
          <strong>${summary.pending}</strong>
          <span>Pending Tasks</span>
        </div>
        <div class="stat-tile">
          <strong>${summary.overdue}</strong>
          <span>Overdue Tasks</span>
        </div>
        <div class="stat-tile">
          <strong>${completionPct}%</strong>
          <span>Completion Rate</span>
        </div>
      </div>

      <div class="stats-charts-grid">
        <div class="chart-box">
          <h3 style="font-size:0.95rem;margin-bottom:0.4rem;">Daily Completed Tasks (Sun – Sat)</h3>
          <div id="fullStatsChartMount"></div>
        </div>
        <div class="chart-box">
          <h3 style="font-size:0.95rem;margin-bottom:0.4rem;">Tasks by Category</h3>
          <div class="cat-progress-list">${catHtml}</div>
        </div>
      </div>`;

    const mount = document.getElementById('fullStatsChartMount');
    if (mount) {
      mount.appendChild(createSvgBarChart(weekDays, dailyCounts));
    }
  }
};