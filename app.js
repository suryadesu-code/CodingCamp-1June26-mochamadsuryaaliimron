// app.js
// Application bootstrap — imports all widget modules and initialises them
// after the DOM is ready.

import { ClockWidget } from './widgets/clock.js';
import { TodoWidget } from './widgets/todo.js';
import { TimerWidget } from './widgets/timer.js';
import { LinksWidget } from './widgets/links.js';

document.addEventListener('DOMContentLoaded', () => {
  ClockWidget.init(document.getElementById('widget-clock'));
  TodoWidget.init(document.getElementById('widget-todo'));
  TimerWidget.init(document.getElementById('widget-timer'));
  LinksWidget.init(document.getElementById('widget-links'));

  // Theme initialization
  const THEME_KEY = 'dashboard_theme';
  const toggleBtn = document.getElementById('theme-toggle');
  if (toggleBtn) {
    const iconEl = toggleBtn.querySelector('.theme-toggle-icon');
    const savedTheme = localStorage.getItem(THEME_KEY);
    const isLight = savedTheme === 'light';

    if (isLight) {
      document.body.classList.add('light-theme');
      if (iconEl) iconEl.textContent = '☀️';
    } else {
      document.body.classList.remove('light-theme');
      if (iconEl) iconEl.textContent = '🌙';
    }

    toggleBtn.addEventListener('click', () => {
      const isCurrentLight = document.body.classList.contains('light-theme');
      if (isCurrentLight) {
        document.body.classList.remove('light-theme');
        localStorage.setItem(THEME_KEY, 'dark');
        if (iconEl) iconEl.textContent = '🌙';
      } else {
        document.body.classList.add('light-theme');
        localStorage.setItem(THEME_KEY, 'light');
        if (iconEl) iconEl.textContent = '☀️';
      }
    });
  }
});
