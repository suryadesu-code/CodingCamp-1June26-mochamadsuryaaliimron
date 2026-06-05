// widgets/todo.js
// To-Do List Widget — CRUD task management with Local Storage persistence.

const STORAGE_KEY = 'dashboard_tasks';

// Internal state — single source of truth
/** @type {Array<{id: string, description: string, completed: boolean, createdAt: number}>} */
export let tasks = [];

// DOM references set during init
let _containerEl = null;
let _listEl = null;
let _errorEl = null;
let _inputEl = null;

// ── Helpers ────────────────────────────────────────────────────────────────

/**
 * Generate a unique ID. Uses crypto.randomUUID() when available, falls back
 * to a timestamp-based string.
 * @returns {string}
 */
function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return Date.now().toString();
}

// ── Validation ─────────────────────────────────────────────────────────────

/**
 * Validate a task description.
 * @param {string} desc
 * @returns {{ valid: boolean, error?: string }}
 */
export function validateDescription(desc) {
  const trimmed = typeof desc === 'string' ? desc.trim() : '';
  if (trimmed.length === 0) {
    return { valid: false, error: 'Task description cannot be empty.' };
  }
  if (trimmed.length > 500) {
    return { valid: false, error: 'Task description must be 500 characters or fewer.' };
  }
  const isDuplicate = tasks.some(
    (task) => task.description.trim().toLowerCase() === trimmed.toLowerCase()
  );
  if (isDuplicate) {
    return { valid: false, error: 'Task already exists.' };
  }
  return { valid: true };
}

// ── Persistence ────────────────────────────────────────────────────────────

/**
 * Read tasks from Local Storage into the in-memory array.
 * Discards malformed data and logs a console error.
 */
export function loadTasks() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === null) {
    tasks = [];
    return;
  }
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      console.error('[TodoWidget] Stored task data is not an array — discarding.');
      tasks = [];
      return;
    }
    tasks = parsed;
  } catch (err) {
    console.error('[TodoWidget] Failed to parse task data from Local Storage — discarding.', err);
    tasks = [];
  }
}

/**
 * Write the current in-memory tasks array to Local Storage.
 */
export function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (err) {
    console.error('[TodoWidget] Failed to save tasks to Local Storage.', err);
  }
}

// ── State mutations ────────────────────────────────────────────────────────

/**
 * Add a new task. Returns true on success, false on validation failure.
 * @param {string} description
 * @returns {boolean}
 */
export function addTask(description) {
  const result = validateDescription(description);
  if (!result.valid) {
    return false;
  }
  const task = {
    id: generateId(),
    description: description.trim(),
    completed: false,
    createdAt: Date.now(),
  };
  tasks.push(task);
  saveTasks();
  renderTasks();
  return true;
}

/**
 * Delete the task with the given id.
 * @param {string} id
 */
export function deleteTask(id) {
  tasks = tasks.filter((t) => t.id !== id);
  saveTasks();
  renderTasks();
}

/**
 * Toggle the completed state of the task with the given id.
 * @param {string} id
 */
export function toggleTask(id) {
  const task = tasks.find((t) => t.id === id);
  if (task) {
    task.completed = !task.completed;
    saveTasks();
    renderTasks();
  }
}

// ── Rendering ──────────────────────────────────────────────────────────────

/**
 * Full idempotent re-render of the task list DOM.
 */
export function renderTasks() {
  if (!_listEl) return;

  _listEl.innerHTML = '';

  if (tasks.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'No tasks yet — add one above!';
    _listEl.appendChild(empty);
    return;
  }

  tasks.forEach((task) => {
    const li = document.createElement('li');
    li.className = 'task-item' + (task.completed ? ' task--completed' : '');
    li.dataset.id = task.id;

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.id = `task-${task.id}`;
    checkbox.checked = task.completed;
    checkbox.addEventListener('change', () => toggleTask(task.id));

    const label = document.createElement('label');
    label.htmlFor = `task-${task.id}`;
    label.textContent = task.description;

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'task-delete-btn';
    deleteBtn.textContent = '✕';
    deleteBtn.setAttribute('aria-label', `Delete task: ${task.description}`);
    deleteBtn.addEventListener('click', () => deleteTask(task.id));

    li.appendChild(checkbox);
    li.appendChild(label);
    li.appendChild(deleteBtn);
    _listEl.appendChild(li);
  });
}

// ── Widget init ────────────────────────────────────────────────────────────

export const TodoWidget = {
  /**
   * Initialise the to-do list widget inside the given container element.
   * @param {HTMLElement} containerEl
   */
  init(containerEl) {
    _containerEl = containerEl;

    // Build heading
    const heading = document.createElement('h2');
    heading.textContent = 'To-Do List';

    // Build form
    const form = document.createElement('form');
    form.className = 'todo-form';

    _inputEl = document.createElement('input');
    _inputEl.type = 'text';
    _inputEl.placeholder = 'Add a new task…';
    _inputEl.setAttribute('aria-label', 'New task description');
    _inputEl.maxLength = 600; // allow over-length to trigger validation message

    const addBtn = document.createElement('button');
    addBtn.type = 'submit';
    addBtn.textContent = 'Add';

    form.appendChild(_inputEl);
    form.appendChild(addBtn);

    // Error element
    _errorEl = document.createElement('p');
    _errorEl.className = 'error-message';
    _errorEl.setAttribute('aria-live', 'polite');

    // Task list
    _listEl = document.createElement('ul');
    _listEl.className = 'task-list';

    containerEl.appendChild(heading);
    containerEl.appendChild(form);
    containerEl.appendChild(_errorEl);
    containerEl.appendChild(_listEl);

    // Load and render
    loadTasks();
    renderTasks();

    // Event: form submit
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const desc = _inputEl.value;
      const validation = validateDescription(desc);
      if (!validation.valid) {
        _errorEl.textContent = validation.error;
        _errorEl.classList.add('visible');
        return;
      }
      _errorEl.classList.remove('visible');
      addTask(desc);
      _inputEl.value = '';
    });

    // Clear error on input change
    _inputEl.addEventListener('input', () => {
      _errorEl.classList.remove('visible');
    });
  },
};
