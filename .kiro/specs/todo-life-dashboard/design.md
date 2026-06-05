# Design Document: To-Do List Life Dashboard

## Overview

The To-Do List Life Dashboard is a single-page, client-side web application built with plain HTML, CSS, and vanilla JavaScript. It provides four self-contained widgets — Clock/Date, To-Do List, Focus Timer, and Quick Links — in a responsive grid layout. No build tools, frameworks, or backend are required; the entire application ships as a single HTML file (or a small folder of static assets) that can be opened directly in a browser.

### Key Design Decisions

- **No frameworks** — keeps the bundle at zero bytes of external JavaScript and makes the project trivially hostable.
- **Module pattern** — each widget is implemented as a plain JavaScript module (IIFE or ES module) to avoid global scope pollution while remaining framework-free.
- **Single source of truth in memory** — each widget owns an in-memory state array/object that is the authoritative state. Local Storage is a write-through cache; reads happen only on initial load.
- **Event-driven updates** — DOM mutations are triggered by state changes, not direct DOM manipulation in response to user events.

---

## Architecture

The application follows a **widget-per-module** architecture with a thin bootstrap layer.

```
index.html
├── style.css            (global tokens + grid layout)
├── app.js               (bootstrap: wires widgets, reads Local Storage)
└── widgets/
    ├── clock.js         (Clock widget module)
    ├── todo.js          (To-Do List widget module)
    ├── timer.js         (Focus Timer widget module)
    └── links.js         (Quick Links widget module)
```

### Data Flow

```
┌─────────────────────────────────────────────────────────┐
│                        Browser                          │
│                                                         │
│  User Interaction                                       │
│       │                                                 │
│       ▼                                                 │
│  Widget Module                                          │
│   ├─ validate input                                     │
│   ├─ update in-memory state                             │
│   ├─ persist to Local Storage (write-through)           │
│   └─ re-render DOM from state                           │
│                                                         │
│  On Load                                                │
│   ├─ read Local Storage                                 │
│   ├─ parse & validate (discard on error, log to console)│
│   └─ render initial DOM from state                      │
└─────────────────────────────────────────────────────────┘
```

### Bootstrap Sequence

1. `DOMContentLoaded` fires.
2. `app.js` calls each widget's `init()` function.
3. Each `init()` reads its Local Storage key, parses JSON, validates structure, and sets initial in-memory state.
4. Each `init()` renders the initial DOM.
5. Clock widget starts its 1-second `setInterval`.
6. Event listeners are attached.

---

## Components and Interfaces

### 1. Clock Widget (`clock.js`)

**Responsibility**: Display and continuously update the current local time and date.

**Public API**:
```js
ClockWidget.init(containerEl)
// Renders time/date, starts interval. No Local Storage I/O.
```

**Internal behaviour**:
- Uses `new Date()` to read system time.
- `setInterval(tick, 1000)` drives updates.
- `tick()` formats time as `HH:MM:SS` (zero-padded) and date as `"Weekday, D Month YYYY"`.
- Writes to two DOM text nodes (time span, date span) — no full re-render.

**Formatting helpers**:
```js
formatTime(date) → "14:05:09"
formatDate(date) → "Monday, 2 June 2025"
```

---

### 2. To-Do List Widget (`todo.js`)

**Responsibility**: Manage CRUD operations on tasks with Local Storage persistence.

**Public API**:
```js
TodoWidget.init(containerEl)
// Loads from Local Storage, renders list, attaches event listeners.
```

**Internal state**:
```js
let tasks = []  // Array<Task>
```

**Key functions**:
```js
loadTasks()         // read + parse Local Storage; discard malformed data
saveTasks()         // JSON.stringify(tasks) → Local Storage
addTask(description) → boolean  // validates, mutates state, saves, re-renders
deleteTask(id)      // mutates state, saves, re-renders
toggleTask(id)      // mutates state, saves, re-renders
renderTasks()       // idempotent full re-render of task list DOM
validateDescription(desc) → { valid: boolean, error?: string }
```

**Validation rules**:
- Trim description; reject if empty after trim.
- Reject if length > 500 characters.
- Both rejections produce an inline error message (no state change).

**Local Storage key**: `dashboard_tasks`

---

### 3. Focus Timer Widget (`timer.js`)

**Responsibility**: Countdown timer with start/pause/resume/reset and custom duration.

**Public API**:
```js
TimerWidget.init(containerEl)
// Renders timer UI, attaches event listeners. No Local Storage I/O.
```

**State machine**:

```
          ┌─────────────────────────────────┐
          │                                 │
    ┌─────▼──────┐  start()  ┌─────────────┐
    │   IDLE     │──────────▶│   RUNNING   │
    │ (stopped)  │           │             │
    └────────────┘◀──reset() ─┤             │
                              └──────┬──────┘
                                     │ pause()
                                     ▼
                              ┌─────────────┐
                              │   PAUSED    │
                              │             │
                              └──────┬──────┘
                                     │ resume()
                                     ▼
                              ┌─────────────┐
                              │   RUNNING   │ ──(reaches 0)──▶ IDLE + visual indicator
                              └─────────────┘
```

**State**:
```js
let state = {
  status: 'idle',         // 'idle' | 'running' | 'paused'
  totalSeconds: 25 * 60,  // default
  remainingSeconds: 25 * 60,
  intervalId: null
}
```

**Key functions**:
```js
start()     // guard: ignore if status !== 'idle'
pause()     // guard: ignore if status !== 'running'
resume()    // guard: ignore if status !== 'paused'
reset()     // stop interval, restore remainingSeconds to totalSeconds, status = 'idle'
tick()      // decrement remainingSeconds; if 0 → onComplete()
onComplete() // clear interval, status = 'idle', show indicator, optional Audio alert
setDuration(minutes) // validate 1–90, update totalSeconds + remainingSeconds if idle
formatCountdown(seconds) → "MM:SS"
```

---

### 4. Quick Links Widget (`links.js`)

**Responsibility**: Manage CRUD operations on quick links with Local Storage persistence.

**Public API**:
```js
LinksWidget.init(containerEl)
// Loads from Local Storage, renders links, attaches event listeners.
```

**Internal state**:
```js
let links = []  // Array<QuickLink>
```

**Key functions**:
```js
loadLinks()           // read + parse Local Storage; discard malformed data
saveLinks()           // JSON.stringify(links) → Local Storage
addLink(label, url) → boolean  // validates, mutates state, saves, re-renders
deleteLink(id)        // mutates state, saves, re-renders
renderLinks()         // idempotent full re-render of links DOM
validateLink(label, url) → { valid: boolean, error?: string }
isValidHttpUrl(str) → boolean
```

**Validation rules**:
- Trim label; reject if empty after trim.
- Label max length: 50 characters.
- URL must parse as a valid `URL` object with `protocol` of `http:` or `https:`.
- Max 50 links total; disable add control and show limit message when reached.

**Local Storage key**: `dashboard_links`

---

### 5. App Bootstrap (`app.js`)

```js
document.addEventListener('DOMContentLoaded', () => {
  ClockWidget.init(document.getElementById('widget-clock'))
  TodoWidget.init(document.getElementById('widget-todo'))
  TimerWidget.init(document.getElementById('widget-timer'))
  LinksWidget.init(document.getElementById('widget-links'))
})
```

---

## Data Models

### Task

```ts
interface Task {
  id: string          // crypto.randomUUID() or Date.now().toString()
  description: string // 1–500 chars (trimmed)
  completed: boolean
  createdAt: number   // Unix ms timestamp
}
```

**Local Storage serialization**: `JSON.stringify(Task[])`

**Local Storage key**: `"dashboard_tasks"`

---

### QuickLink

```ts
interface QuickLink {
  id: string   // crypto.randomUUID() or Date.now().toString()
  label: string // 1–50 chars (trimmed)
  url: string  // well-formed http/https URL
  createdAt: number // Unix ms timestamp
}
```

**Local Storage serialization**: `JSON.stringify(QuickLink[])`

**Local Storage key**: `"dashboard_links"`

---

### Focus Timer State (in-memory only, not persisted)

```ts
interface TimerState {
  status: 'idle' | 'running' | 'paused'
  totalSeconds: number      // 60–5400 (1–90 minutes)
  remainingSeconds: number  // 0–totalSeconds
  intervalId: number | null // return value of setInterval
}
```

---

### Local Storage Schema

| Key                  | Value type       | Notes                            |
|----------------------|------------------|----------------------------------|
| `dashboard_tasks`    | `JSON (Task[])`  | Full array on every write        |
| `dashboard_links`    | `JSON (QuickLink[])` | Full array on every write    |

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Whitespace task descriptions are always rejected

*For any* string composed entirely of whitespace characters (spaces, tabs, newlines), attempting to add it as a task description SHALL leave the task list unchanged.

**Validates: Requirements 2.2**

---

### Property 2: Valid task descriptions are always accepted and persisted

*For any* non-empty string of 500 characters or fewer (after trimming), adding a task SHALL increase the task list length by exactly one and the new task SHALL appear in Local Storage.

**Validates: Requirements 2.1, 2.3, 5.1**

---

### Property 3: Task descriptions exceeding 500 characters are always rejected

*For any* string whose trimmed length exceeds 500 characters, attempting to add it as a task description SHALL leave the task list unchanged.

**Validates: Requirements 2.8**

---

### Property 4: Task completion toggle is idempotent per state

*For any* task in the list, toggling its completion status twice SHALL return it to its original completion state (round-trip invariant).

**Validates: Requirements 2.4**

---

### Property 5: Task deletion round-trip

*For any* task that exists in the task list, deleting it SHALL result in the task no longer appearing in the list and no longer appearing in Local Storage.

**Validates: Requirements 2.5, 5.1**

---

### Property 6: Task list Local Storage round-trip

*For any* sequence of add/complete/delete operations on the task list, serializing the in-memory state to Local Storage and then deserializing it SHALL produce an equivalent task list (same tasks, same order, same completion states).

**Validates: Requirements 2.3, 2.6, 5.1, 5.3**

---

### Property 7: Malformed task data is always discarded gracefully

*For any* string stored in `dashboard_tasks` that is not valid JSON representing an array, loading the dashboard SHALL result in an empty task list and a console error, without throwing an unhandled exception.

**Validates: Requirements 2.9, 5.4**

---

### Property 8: Valid quick link label and URL are always accepted

*For any* label between 1 and 50 characters (trimmed, non-empty) and any well-formed http/https URL, adding a quick link SHALL increase the links list length by exactly one, provided the total count is below 50.

**Validates: Requirements 4.1, 4.4**

---

### Property 9: Invalid quick link URLs are always rejected

*For any* URL string that does not parse as a valid http or https URL (e.g., ftp://, relative paths, empty string), attempting to add a quick link SHALL leave the links list unchanged.

**Validates: Requirements 4.3**

---

### Property 10: Quick link Local Storage round-trip

*For any* sequence of add/delete operations on the quick links list, serializing to Local Storage and deserializing SHALL produce an equivalent links list (same links, same order).

**Validates: Requirements 4.4, 4.7, 5.2, 5.3**

---

### Property 11: Malformed quick links data is always discarded gracefully

*For any* string stored in `dashboard_links` that is not valid JSON representing an array, loading the dashboard SHALL result in an empty links list and a console error, without throwing an unhandled exception.

**Validates: Requirements 4.10, 5.5**

---

### Property 12: Quick link limit enforcement

*For any* quick links list that has reached exactly 50 items, attempting to add another quick link SHALL leave the list unchanged and the add control SHALL remain disabled.

**Validates: Requirements 4.9**

---

### Property 13: Focus timer invalid state guards

*For any* timer state, invoking `start()` when already running, `pause()` when not running, or `resume()` when not paused SHALL leave the timer state unchanged.

**Validates: Requirements 3.8**

---

### Property 14: Focus timer custom duration validation

*For any* input value outside the range [1, 90] or any non-numeric input, calling `setDuration()` SHALL leave the timer's current duration unchanged.

**Validates: Requirements 3.7**

---

### Property 15: Focus timer countdown correctness

*For any* valid starting duration D (in seconds), after exactly D ticks of the timer interval, the remaining time SHALL equal zero and the timer SHALL be in the idle state with the completion indicator visible.

**Validates: Requirements 3.2, 3.6**

---

### Property 16: Focus timer reset restores duration

*For any* timer state (running, paused, or idle), calling `reset()` SHALL set `remainingSeconds` equal to `totalSeconds` and set `status` to `'idle'`.

**Validates: Requirements 3.5**

---

### Property 17: Clock time formatting

*For any* `Date` object, `formatTime()` SHALL produce a string matching the pattern `HH:MM:SS` with zero-padded hours, minutes, and seconds, all in the range [0, 23] for hours and [0, 59] for minutes/seconds.

**Validates: Requirements 1.1**

---

### Property 18: Clock date formatting

*For any* `Date` object, `formatDate()` SHALL produce a string containing the full weekday name, numeric day, full month name, and full 4-digit year, in the format `"Weekday, D Month YYYY"`.

**Validates: Requirements 1.3**

---

## Error Handling

### Principle

All errors that originate from user input are surfaced inline (near the input) and do not throw exceptions. All errors from corrupted external state (Local Storage) are logged to `console.error` and trigger a safe fallback to an empty initial state.

### Error Scenarios and Handling

| Scenario | Handling |
|---|---|
| Task description is empty or whitespace | Show inline error message; no state change |
| Task description > 500 chars | Show inline error message; no state change |
| Quick link label empty or > 50 chars | Show inline error message; no state change |
| Quick link URL not valid http/https | Show inline error message; no state change |
| Quick links list at 50 items | Disable add button; show limit reached message |
| Timer: start while running | Silently ignore (guard clause) |
| Timer: pause while stopped/idle | Silently ignore (guard clause) |
| Timer: resume while not paused | Silently ignore (guard clause) |
| Timer: custom duration out of [1, 90] | Show inline error; retain previous duration |
| Timer: custom duration non-numeric | Show inline error; retain previous duration |
| `localStorage.getItem` returns null | Treat as empty array (no error logged) |
| `JSON.parse` throws on task data | Log to `console.error`; initialize empty task list |
| `JSON.parse` throws on links data | Log to `console.error`; initialize empty links list |
| Parsed data is not an array | Log to `console.error`; initialize with empty array |
| Quick link click with non-http/https URL (defensive) | `preventDefault`; do not navigate |
| `localStorage.setItem` throws (storage full) | Log to `console.error`; UI reflects in-memory state |

### Inline Error UX

- Inline error messages are rendered as a `<p class="error-message">` element adjacent to the triggering input.
- The element is hidden by default (`display: none` or `hidden` attribute).
- It becomes visible on validation failure and is cleared on the next valid submission or on input change.

---

## Testing Strategy

### Overview

The testing approach is dual-layered:

1. **Property-based tests** — verify universal correctness properties across randomly generated inputs using a PBT library.
2. **Unit tests (example-based)** — verify specific behaviours, integration points, and edge cases with concrete fixtures.

No integration tests against a live browser are required; all logic under test is pure JavaScript that can be exercised in Node.js (or a headless JS runtime).

### Property-Based Testing Library

**[fast-check](https://github.com/dubzzz/fast-check)** (JavaScript/TypeScript, MIT license) is the chosen PBT library.

- Runs in Node.js without a DOM; widget logic functions are tested in isolation.
- Minimum **100 iterations** per property test (default fast-check run count is ≥100).
- Each test is tagged with a comment: `// Feature: todo-life-dashboard, Property N: <property text>`

### Property Tests

Each property from the Correctness Properties section maps to a single fast-check test:

| Property | Test description |
|---|---|
| P1 | `fc.string()` composed of whitespace → `addTask` returns false, list unchanged |
| P2 | `fc.string({minLength:1, maxLength:500})` (non-whitespace) → `addTask` returns true, list grows by 1, LS contains task |
| P3 | `fc.string({minLength:501})` (trimmed) → `addTask` returns false, list unchanged |
| P4 | `fc.record({...})` task → toggle twice → same `completed` value |
| P5 | `fc.record({...})` task → add then delete → not in list, not in LS |
| P6 | `fc.array(taskArb)` → serialize → deserialize → structurally equal |
| P7 | `fc.string()` (arbitrary) → pass to load function → no thrown exception, empty list |
| P8 | `fc.string({minLength:1, maxLength:50})` label + valid URL → `addLink` returns true (if below 50 limit) |
| P9 | invalid URL strings (ftp://, relative, empty) → `addLink` returns false |
| P10 | `fc.array(linkArb)` → serialize → deserialize → structurally equal |
| P11 | `fc.string()` (arbitrary) → pass to load function → no thrown exception, empty list |
| P12 | array of 50 links + one more → `addLink` returns false, list length stays 50 |
| P13 | arbitrary timer state + invalid command → state unchanged |
| P14 | `fc.integer()` outside [1,90] + `fc.string()` non-numeric → `setDuration` rejects, duration unchanged |
| P15 | `fc.integer({min:1, max:90})` minutes → simulate D ticks → remainingSeconds === 0, status === 'idle' |
| P16 | arbitrary running/paused/idle state → `reset()` → remainingSeconds === totalSeconds, status === 'idle' |
| P17 | `fc.date()` → `formatTime(d)` matches `/^\d{2}:\d{2}:\d{2}$/` |
| P18 | `fc.date()` → `formatDate(d)` contains weekday, numeric day, month name, year |

### Unit Tests (Example-Based)

- Clock renders correct initial time and date string on `init`.
- Task with `completed: true` has CSS class `task--completed` in rendered DOM.
- Empty task list shows empty state message.
- Submitting form with whitespace shows inline error element.
- Quick link opens in new tab (`target="_blank"`, `rel="noopener noreferrer"`).
- Quick links list at 50 items: add button is `disabled`, limit message is visible.
- Timer at 00:00 shows completion indicator element.
- Timer audio alert: `Audio.play()` is called on completion (mock).
- Local Storage null on first load → no console.error, empty state rendered.
- Local Storage malformed JSON → console.error called exactly once.

### Test File Layout

```
tests/
├── clock.test.js
├── todo.test.js
├── timer.test.js
├── links.test.js
└── persistence.test.js
```

### Running Tests

```bash
# Install fast-check and a test runner (e.g., Vitest)
npm install --save-dev fast-check vitest

# Run all tests (single execution, no watch mode)
npx vitest --run
```
