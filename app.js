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
});
