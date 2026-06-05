// widgets/links.js
// Quick Links Widget — CRUD operations on quick links with Local Storage
// persistence and a maximum of 50 links.

const STORAGE_KEY = 'dashboard_links';
const MAX_LINKS = 50;

// ── Internal state ─────────────────────────────────────────────────────────

/** @type {Array<{id: string, label: string, url: string, createdAt: number}>} */
export let links = [];

// DOM references set during init
let _containerEl = null;
let _listEl = null;
let _errorEl = null;
let _labelInput = null;
let _urlInput = null;
let _addBtn = null;
let _limitMsgEl = null;

// ── Helpers ────────────────────────────────────────────────────────────────

/**
 * Generate a unique ID.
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
 * Check whether a string is a valid http or https URL.
 * @param {string} str
 * @returns {boolean}
 */
export function isValidHttpUrl(str) {
  try {
    const u = new URL(str);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch (_) {
    return false;
  }
}

/**
 * Validate a quick link label and URL.
 * @param {string} label
 * @param {string} url
 * @returns {{ valid: boolean, error?: string }}
 */
export function validateLink(label, url) {
  const trimmedLabel = typeof label === 'string' ? label.trim() : '';
  if (trimmedLabel.length === 0) {
    return { valid: false, error: 'Label cannot be empty.' };
  }
  if (trimmedLabel.length > 50) {
    return { valid: false, error: 'Label must be 50 characters or fewer.' };
  }
  if (!isValidHttpUrl(url)) {
    return { valid: false, error: 'URL must be a valid http or https address.' };
  }
  return { valid: true };
}

// ── Persistence ────────────────────────────────────────────────────────────

/**
 * Read quick links from Local Storage into the in-memory array.
 * Discards malformed data and logs a console error.
 */
export function loadLinks() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === null) {
    links = [];
    return;
  }
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      console.error('[LinksWidget] Stored links data is not an array — discarding.');
      links = [];
      return;
    }
    links = parsed;
  } catch (err) {
    console.error('[LinksWidget] Failed to parse links data from Local Storage — discarding.', err);
    links = [];
  }
}

/**
 * Write the current in-memory links array to Local Storage.
 */
export function saveLinks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(links));
  } catch (err) {
    console.error('[LinksWidget] Failed to save links to Local Storage.', err);
  }
}

// ── State mutations ────────────────────────────────────────────────────────

/**
 * Add a new quick link. Returns true on success, false on failure.
 * @param {string} label
 * @param {string} url
 * @returns {boolean}
 */
export function addLink(label, url) {
  const result = validateLink(label, url);
  if (!result.valid) return false;
  if (links.length >= MAX_LINKS) return false;

  const link = {
    id: generateId(),
    label: label.trim(),
    url,
    createdAt: Date.now(),
  };
  links.push(link);
  saveLinks();
  renderLinks();
  return true;
}

/**
 * Delete the quick link with the given id.
 * @param {string} id
 */
export function deleteLink(id) {
  links = links.filter((l) => l.id !== id);
  saveLinks();
  renderLinks();
}

// ── Rendering ──────────────────────────────────────────────────────────────

/**
 * Full idempotent re-render of the links list DOM.
 */
export function renderLinks() {
  if (!_listEl) return;

  _listEl.innerHTML = '';

  const atLimit = links.length >= MAX_LINKS;

  // Update add control and limit message
  if (_addBtn) _addBtn.disabled = atLimit;
  if (_limitMsgEl) {
    if (atLimit) {
      _limitMsgEl.classList.add('visible');
    } else {
      _limitMsgEl.classList.remove('visible');
    }
  }

  if (links.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'No links yet — add one above!';
    _listEl.appendChild(empty);
    return;
  }

  links.forEach((link) => {
    const li = document.createElement('li');
    li.className = 'link-item';
    li.dataset.id = link.id;

    const a = document.createElement('a');
    a.href = link.url;
    a.textContent = link.label;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';

    // Defensive: prevent navigation for non-http/https (belt-and-suspenders)
    if (!isValidHttpUrl(link.url)) {
      a.addEventListener('click', (e) => e.preventDefault());
    }

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'link-delete-btn';
    deleteBtn.textContent = '✕';
    deleteBtn.setAttribute('aria-label', `Delete link: ${link.label}`);
    deleteBtn.addEventListener('click', () => deleteLink(link.id));

    li.appendChild(a);
    li.appendChild(deleteBtn);
    _listEl.appendChild(li);
  });
}

// ── Widget init ────────────────────────────────────────────────────────────

export const LinksWidget = {
  /**
   * Initialise the Quick Links widget inside the given container element.
   * @param {HTMLElement} containerEl
   */
  init(containerEl) {
    _containerEl = containerEl;

    // Heading
    const heading = document.createElement('h2');
    heading.textContent = 'Quick Links';

    // Add-link form
    const form = document.createElement('form');
    form.className = 'links-form';

    const row = document.createElement('div');
    row.className = 'links-form-row';

    _labelInput = document.createElement('input');
    _labelInput.type = 'text';
    _labelInput.placeholder = 'Label';
    _labelInput.maxLength = 80;
    _labelInput.setAttribute('aria-label', 'Quick link label');

    _urlInput = document.createElement('input');
    _urlInput.type = 'url';
    _urlInput.placeholder = 'https://example.com';
    _urlInput.setAttribute('aria-label', 'Quick link URL');

    _addBtn = document.createElement('button');
    _addBtn.type = 'submit';
    _addBtn.textContent = 'Add';

    row.appendChild(_labelInput);
    row.appendChild(_urlInput);
    row.appendChild(_addBtn);
    form.appendChild(row);

    // Error element
    _errorEl = document.createElement('p');
    _errorEl.className = 'error-message';
    _errorEl.setAttribute('aria-live', 'polite');

    // Limit message
    _limitMsgEl = document.createElement('p');
    _limitMsgEl.className = 'links-limit-message';
    _limitMsgEl.textContent = 'Maximum of 50 links reached.';

    // Links list
    _listEl = document.createElement('ul');
    _listEl.className = 'links-list';

    containerEl.appendChild(heading);
    containerEl.appendChild(form);
    containerEl.appendChild(_errorEl);
    containerEl.appendChild(_limitMsgEl);
    containerEl.appendChild(_listEl);

    // Load and render
    loadLinks();
    renderLinks();

    // Event: form submit
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const label = _labelInput.value;
      const url   = _urlInput.value;
      const validation = validateLink(label, url);
      if (!validation.valid) {
        _errorEl.textContent = validation.error;
        _errorEl.classList.add('visible');
        return;
      }
      if (links.length >= MAX_LINKS) {
        _errorEl.textContent = 'Maximum of 50 links reached.';
        _errorEl.classList.add('visible');
        return;
      }
      _errorEl.classList.remove('visible');
      addLink(label, url);
      _labelInput.value = '';
      _urlInput.value   = '';
    });

    // Clear error on input change
    [_labelInput, _urlInput].forEach((el) =>
      el.addEventListener('input', () => _errorEl.classList.remove('visible'))
    );
  },
};
