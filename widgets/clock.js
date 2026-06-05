// widgets/clock.js
// Clock Widget — displays current local time and date, updates every second.

// Internal state
let _containerEl = null;
let _timeEl = null;
let _dateEl = null;
let _intervalId = null;
let _greetingPrefixEl = null;
let _nameEl = null;

function getGreetingPrefix(date) {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) {
    return 'Good morning';
  } else if (hour >= 12 && hour < 17) {
    return 'Good afternoon';
  } else if (hour >= 17 && hour < 22) {
    return 'Good evening';
  } else {
    return 'Good night';
  }
}

function getSavedUsername() {
  const name = localStorage.getItem('dashboard_username');
  return name && name.trim() ? name.trim() : 'Guest';
}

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
  
  if (_greetingPrefixEl) {
    const prefix = getGreetingPrefix(now);
    if (_greetingPrefixEl.textContent !== prefix) {
      _greetingPrefixEl.textContent = prefix;
    }
  }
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
    heading.className = 'clock-heading';

    _greetingPrefixEl = document.createElement('span');
    _greetingPrefixEl.className = 'greeting-prefix';

    const commaText = document.createTextNode(', ');

    _nameEl = document.createElement('span');
    _nameEl.className = 'editable-name';
    _nameEl.setAttribute('contenteditable', 'true');
    _nameEl.setAttribute('spellcheck', 'false');
    _nameEl.textContent = getSavedUsername();

    // Prevent enter key from inserting newlines and trigger blur instead
    _nameEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        _nameEl.blur();
      }
    });

    // Save on blur, restore fallback if empty
    _nameEl.addEventListener('blur', () => {
      let name = _nameEl.textContent.trim();
      if (!name) {
        name = 'Guest';
        _nameEl.textContent = name;
      }
      localStorage.setItem('dashboard_username', name);
    });

    const exclText = document.createTextNode('!');

    heading.appendChild(_greetingPrefixEl);
    heading.appendChild(commaText);
    heading.appendChild(_nameEl);
    heading.appendChild(exclText);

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
