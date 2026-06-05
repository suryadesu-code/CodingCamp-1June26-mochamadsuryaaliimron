// widgets/clock.js
// Clock Widget — displays current local time and date, updates every second.

// Internal state
let _containerEl = null;
let _timeEl = null;
let _dateEl = null;
let _intervalId = null;

/**
 * Format a Date object as a zero-padded "HH:MM:SS" string.
 * @param {Date} date
 * @returns {string}
 */
export function formatTime(date) {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

/**
 * Format a Date object as "Weekday, D Month YYYY" using browser locale.
 * @param {Date} date
 * @returns {string}
 */
export function formatDate(date) {
  const weekday = date.toLocaleDateString('en-GB', { weekday: 'long' });
  const day     = date.getDate();
  const month   = date.toLocaleDateString('en-GB', { month: 'long' });
  const year    = date.getFullYear();
  return `${weekday}, ${day} ${month} ${year}`;
}

/**
 * Read current time, update the DOM text nodes.
 */
function tick() {
  const now = new Date();
  if (_timeEl) _timeEl.textContent = formatTime(now);
  if (_dateEl) _dateEl.textContent = formatDate(now);
}

export const ClockWidget = {
  /**
   * Initialise the clock widget inside the given container element.
   * @param {HTMLElement} containerEl
   */
  init(containerEl) {
    _containerEl = containerEl;

    // Build DOM structure
    const heading = document.createElement('h2');
    heading.textContent = 'Clock';

    _timeEl = document.createElement('span');
    _timeEl.className = 'clock-time';

    _dateEl = document.createElement('span');
    _dateEl.className = 'clock-date';

    containerEl.appendChild(heading);
    containerEl.appendChild(_timeEl);
    containerEl.appendChild(_dateEl);

    // Render immediately, then start interval
    tick();
    _intervalId = setInterval(tick, 1000);
  },
};
