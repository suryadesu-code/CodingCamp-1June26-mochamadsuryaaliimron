// widgets/timer.js
// Focus Timer Widget — countdown timer with start/pause/resume/reset and
// custom duration support.

// ── Internal state ─────────────────────────────────────────────────────────

/** @type {{ status: 'idle'|'running'|'paused', totalSeconds: number, remainingSeconds: number, intervalId: ReturnType<typeof setInterval>|null }} */
export let state = {
  status: 'idle',
  totalSeconds: 25 * 60,      // default: 25 minutes
  remainingSeconds: 25 * 60,
  intervalId: null,
};

// DOM references set during init
let _containerEl = null;
let _displayEl = null;
let _completionEl = null;
let _startBtn = null;
let _pauseBtn = null;
let _resumeBtn = null;
let _resetBtn = null;
let _durationInput = null;
let _durationErrorEl = null;

// ── Formatting helper ──────────────────────────────────────────────────────

/**
 * Format a number of seconds as a zero-padded "MM:SS" string.
 * @param {number} seconds
 * @returns {string}
 */
export function formatCountdown(seconds) {
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

// ── Duration validation ────────────────────────────────────────────────────

/**
 * Set a custom timer duration (in minutes). Valid range: 1–90 inclusive.
 * Only accepted when the timer is idle; shows inline error otherwise.
 * @param {number|string} minutes
 */
export function setDuration(minutes) {
  const num = Number(minutes);
  if (isNaN(num) || num < 1 || num > 90 || !Number.isFinite(num)) {
    if (_durationErrorEl) {
      _durationErrorEl.textContent = 'Please enter a value between 1 and 90 minutes.';
      _durationErrorEl.classList.add('visible');
    }
    return;
  }
  if (state.status !== 'idle') {
    if (_durationErrorEl) {
      _durationErrorEl.textContent = 'Reset the timer before changing the duration.';
      _durationErrorEl.classList.add('visible');
    }
    return;
  }
  if (_durationErrorEl) _durationErrorEl.classList.remove('visible');
  state.totalSeconds = num * 60;
  state.remainingSeconds = num * 60;
  _updateDisplay();
}

// ── Timer controls ─────────────────────────────────────────────────────────

/**
 * Start the timer. Guard: ignored if status !== 'idle'.
 */
export function start() {
  if (state.status !== 'idle') return;
  state.status = 'running';
  state.intervalId = setInterval(tick, 1000);
  _updateButtons();
  if (_completionEl) _completionEl.classList.remove('visible');
}

/**
 * Pause the timer. Guard: ignored if status !== 'running'.
 */
export function pause() {
  if (state.status !== 'running') return;
  clearInterval(state.intervalId);
  state.intervalId = null;
  state.status = 'paused';
  _updateButtons();
}

/**
 * Resume the timer. Guard: ignored if status !== 'paused'.
 */
export function resume() {
  if (state.status !== 'paused') return;
  state.status = 'running';
  state.intervalId = setInterval(tick, 1000);
  _updateButtons();
}

/**
 * Reset the timer to its total duration and set status to 'idle'.
 */
export function reset() {
  clearInterval(state.intervalId);
  state.intervalId = null;
  state.remainingSeconds = state.totalSeconds;
  state.status = 'idle';
  if (_completionEl) _completionEl.classList.remove('visible');
  _updateDisplay();
  _updateButtons();
}

/**
 * Decrement remainingSeconds by one. Calls onComplete() when it reaches 0.
 */
export function tick() {
  state.remainingSeconds -= 1;
  _updateDisplay();
  if (state.remainingSeconds <= 0) {
    onComplete();
  }
}

/**
 * Called when the countdown reaches zero.
 */
export function onComplete() {
  clearInterval(state.intervalId);
  state.intervalId = null;
  state.status = 'idle';
  state.remainingSeconds = 0;
  _updateDisplay();
  _updateButtons();
  if (_completionEl) _completionEl.classList.add('visible');

  // Optional audio alert
  try {
    const audio = new Audio();
    audio.src =
      'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2ozEgAAABhVe5/S8tGtYx8AAAAA';
    audio.play().catch(() => {/* autoplay blocked — silent fail */});
  } catch (_) {
    // Audio not supported — silent fail
  }
}

// ── Private UI helpers ─────────────────────────────────────────────────────

function _updateDisplay() {
  if (_displayEl) _displayEl.textContent = formatCountdown(state.remainingSeconds);
}

function _updateButtons() {
  if (!_startBtn) return;
  const isIdle    = state.status === 'idle';
  const isRunning = state.status === 'running';
  const isPaused  = state.status === 'paused';

  _startBtn.disabled  = !isIdle;
  _pauseBtn.disabled  = !isRunning;
  _resumeBtn.disabled = !isPaused;
  _resetBtn.disabled  = false; // reset is always available
}

// ── Widget init ────────────────────────────────────────────────────────────

export const TimerWidget = {
  /**
   * Initialise the Focus Timer widget inside the given container element.
   * @param {HTMLElement} containerEl
   */
  init(containerEl) {
    _containerEl = containerEl;

    // Heading
    const heading = document.createElement('h2');
    heading.textContent = 'Focus Timer';

    // Countdown display
    _displayEl = document.createElement('div');
    _displayEl.className = 'timer-display';

    // Completion indicator (hidden by default)
    _completionEl = document.createElement('div');
    _completionEl.className = 'timer-completion';
    _completionEl.textContent = '🎉 Session complete!';

    // Duration form
    const durationForm = document.createElement('form');
    durationForm.className = 'timer-duration-form';

    _durationInput = document.createElement('input');
    _durationInput.type = 'number';
    _durationInput.min = '1';
    _durationInput.max = '90';
    _durationInput.placeholder = 'Minutes (1–90)';
    _durationInput.setAttribute('aria-label', 'Custom timer duration in minutes');

    const setBtn = document.createElement('button');
    setBtn.type = 'submit';
    setBtn.textContent = 'Set';

    durationForm.appendChild(_durationInput);
    durationForm.appendChild(setBtn);

    // Duration error
    _durationErrorEl = document.createElement('p');
    _durationErrorEl.className = 'error-message';
    _durationErrorEl.setAttribute('aria-live', 'polite');

    // Control buttons
    const controls = document.createElement('div');
    controls.className = 'timer-controls';

    _startBtn  = document.createElement('button');
    _startBtn.type = 'button';
    _startBtn.textContent = 'Start';
    _startBtn.addEventListener('click', start);

    _pauseBtn  = document.createElement('button');
    _pauseBtn.type = 'button';
    _pauseBtn.textContent = 'Pause';
    _pauseBtn.addEventListener('click', pause);

    _resumeBtn = document.createElement('button');
    _resumeBtn.type = 'button';
    _resumeBtn.textContent = 'Resume';
    _resumeBtn.addEventListener('click', resume);

    _resetBtn  = document.createElement('button');
    _resetBtn.type = 'button';
    _resetBtn.textContent = 'Reset';
    _resetBtn.addEventListener('click', reset);

    controls.appendChild(_startBtn);
    controls.appendChild(_pauseBtn);
    controls.appendChild(_resumeBtn);
    controls.appendChild(_resetBtn);

    // Assemble
    containerEl.appendChild(heading);
    containerEl.appendChild(_displayEl);
    containerEl.appendChild(_completionEl);
    containerEl.appendChild(durationForm);
    containerEl.appendChild(_durationErrorEl);
    containerEl.appendChild(controls);

    // Duration form submit
    durationForm.addEventListener('submit', (e) => {
      e.preventDefault();
      setDuration(_durationInput.value);
    });

    // Clear duration error on input
    _durationInput.addEventListener('input', () => {
      _durationErrorEl.classList.remove('visible');
    });

    // Render initial state
    _updateDisplay();
    _updateButtons();
  },
};
