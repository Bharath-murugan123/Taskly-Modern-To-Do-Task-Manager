# Taskly – Modern To-Do Task Manager

*Plan Your Day. Make Every Task Count.*

## Team & Credits

Taskly is a **team project**.

- **Original project author:** Aswini R — original design and implementation of the core application
  (repository: https://github.com/aswini-net/Taskly-Modern-To-Do-Task-Manager)
- **Contributor:** `<YOUR FULL NAME>` — extra features, additional styling and fixes listed under
  [What's New in This Version](#whats-new-in-this-version)

## Internship Details

- **Internship Organization:** `<ORGANIZATION NAME>`
- **Domain:** Frontend Web Development
- **Intern ID:** `<YOUR INTERN ID>`
- **Full Name:** `<YOUR FULL NAME>`
- **Email:** `<YOUR EMAIL>`
- **Duration:** `<DURATION>`
- **Project Name:** Taskly – Modern To-Do Task Manager

## Project Overview

**Taskly** is a modern, responsive, client-side productivity dashboard to organize daily tasks, track schedules and
visualize weekly progress. It uses a warm off-white canvas, lavender sidebar, pastel task cards and a coordinated dark
mode, and runs directly in the browser with full `localStorage` persistence and no backend.

## Core Features (original project)

- Left sidebar navigation: Dashboard, My Tasks, Kanban Board, Calendar, Statistics, Settings, with a mobile drawer and theme switcher.
- Dashboard with summary cards (Total, Completed, Pending, Overdue), daily progress ring, Today's timeline and weekly summary chart.
- Full task CRUD: title, description, category, priority, status, due date/time, completion timestamps, delete confirmation.
- Search, filter (category / priority / status) and sort (due date / priority / creation date).
- Kanban board with HTML5 drag-and-drop and an accessible status dropdown.
- Monthly calendar with month navigation, today highlight, date drawer and quick-add.
- Weekly statistics with an inline SVG bar chart and category breakdown.
- Reminders using the Notification API with in-app toast fallback.

## What's New in This Version

### New features
- **Completion streak** card on the dashboard (consecutive days with at least one completed task).
- **Daily thought** card that rotates through productivity tips.
- **Focus timer (Pomodoro)** with Focus / Break modes, progress bar, tab-title countdown and a daily session counter.
- **Overdue and Due-today badges** on task cards.
- **Keyboard shortcuts:** `N` new task, `/` search, `1`–`6` switch views, `Esc` close dialogs.
- **Accent colour picker** (Violet, Ocean, Rose, Forest, Amber) that adapts to light and dark mode and is remembered.
- **Backup & restore:** export tasks to JSON and import them back (with validation).
- **Clear completed tasks** action in Settings.

### Styling improvements
- Gradient sidebar and brand mark, active-nav indicator bar and hover micro-interactions.
- Gradient primary buttons with accent-coloured glow and press feedback.
- Colour-coded top edge on summary cards, glow on the progress ring.
- Animated toasts, lifted Kanban cards with grab cursor.
- `prefers-reduced-motion` support and refined responsive layout for the new widgets.

### Fixes
- Weekly chart day labels (Sun–Sat) now render correctly (SVG text was created without the SVG namespace).
- Weekly statistics now use the **local date** for completion/creation times instead of UTC, which previously
  shifted tasks to the wrong day in timezones such as IST.

## Technologies Used

- **HTML5** – semantic layout, accessible forms and dialogs
- **CSS3** – custom properties, light/dark themes, Grid/Flexbox, responsive breakpoints, `color-mix()`
- **Vanilla JavaScript (ES6 modules)** – state management, calendar math, SVG charts, drag-and-drop, reminders, `localStorage`

## Folder Structure

```text
Taskly/
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── app.js
│   ├── tasks.js
│   ├── calendar.js
│   ├── statistics.js
│   ├── reminders.js
│   ├── storage.js
│   ├── extras.js        (new – streak, quote, accent, import/export, shortcuts)
│   └── pomodoro.js      (new – focus timer)
├── screenshots/
│   ├── Dashboard.PNG
│   ├── My_Tasks.PNG
│   ├── Kanban.PNG
│   ├── Calendar.PNG
│   ├── Statistics.PNG
│   └── Settings.PNG
└── README.md
```

## How to Run

1. Download or clone this repository.
2. Open the `Taskly` folder in Visual Studio Code.
3. Run `index.html` with the **Live Server** extension (recommended — the app uses ES6 modules, which browsers
   block when a page is opened directly from the file system).

## Screenshots

| Dashboard | My Tasks |
|---|---|
| ![Dashboard](screenshots/Dashboard.PNG) | ![My Tasks](screenshots/My_Tasks.PNG) |

| Kanban | Calendar |
|---|---|
| ![Kanban](screenshots/Kanban.PNG) | ![Calendar](screenshots/Calendar.PNG) |

| Statistics | Settings |
|---|---|
| ![Statistics](screenshots/Statistics.PNG) | ![Settings](screenshots/Settings.PNG) |

## Conclusion

Taskly demonstrates a fully functional, responsive and stateful web application built with HTML, CSS and vanilla
JavaScript, covering client-side data management, date and chart logic, dynamic DOM updates and responsive UI design.
