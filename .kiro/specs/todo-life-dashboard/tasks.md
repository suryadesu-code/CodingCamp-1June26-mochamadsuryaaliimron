# Implementation Plan: To-Do List Life Dashboard

## Overview

This plan implements the To-Do List Life Dashboard — a single-page, client-side productivity hub featuring four widgets (Clock, To-Do List, Focus Timer, Quick Links), Local Storage persistence, a responsive CSS layout, and a full dual-layer test suite (property-based with fast-check + Vitest, and unit/example-based tests).

## Task Dependency Graph

```json
{
  "waves": [
    { "wave": 1, "tasks": ["1"] },
    { "wave": 2, "tasks": ["2", "3", "4", "5"] },
    { "wave": 3, "tasks": ["6"] },
    { "wave": 4, "tasks": ["7"] },
    { "wave": 5, "tasks": ["8"] },
    { "wave": 6, "tasks": ["9"] },
    { "wave": 7, "tasks": ["10"] }
  ]
}
```

## Notes

- All widget modules must export a single `init(containerEl)` function so `app.js` can wire them uniformly.
- Tasks 2–5 can be developed in parallel once Task 1 scaffolding is complete.
- Tasks 9 and 10 depend on the pure logic functions being exported from each widget module (no DOM required for most properties); import only the logic helpers in test files, not the full `init()`.
- Use Vitest's jsdom environment (`@vitest/environment-jsdom`) for DOM-dependent unit tests (Tasks 10.2–10.8).
- The `crypto.randomUUID()` API is available in modern browsers and in Node 19+; add a `Date.now().toString()` fallback for older test runtimes.

---

## Tasks

- [x] 1. Project Scaffolding
  - Create the file/folder structure: `index.html`, `style.css`, `app.js`, `widgets/clock.js`, `widgets/todo.js`, `widgets/timer.js`, `widgets/links.js`, and a `tests/` directory with empty placeholder test files (`clock.test.js`, `todo.test.js`, `timer.test.js`, `links.test.js`, `persistence.test.js`).
  - Initialize `package.json` with `npm init -y` and install dev dependencies: `vitest` and `fast-check`.
  - Add a `"test"` script to `package.json`: `"vitest --run"`.
  - Scaffold `index.html` with the four widget containers (`<div id="widget-clock">`, `<div id="widget-todo">`, `<div id="widget-timer">`, `<div id="widget-links">`), link `style.css`, and load `app.js` as a module.
  - Scaffold `style.css` with CSS custom property tokens (colors, spacing, font sizes) and a CSS grid layout shell.
  - Scaffold each widget file (`clock.js`, `todo.js`, `timer.js`, `links.js`) with an exported `init()` stub function and its internal state variable declarations (no logic yet).
  - Scaffold `app.js` with the `DOMContentLoaded` listener that calls each widget's `init()`.
  - **References**: Design §Architecture, §App Bootstrap; Requirements §6

- [x] 2. Clock Widget Implementation
  - Implement `formatTime(date)` in `widgets/clock.js`: returns a zero-padded `"HH:MM:SS"` string from a `Date` object.
  - Implement `formatDate(date)` in `widgets/clock.js`: returns a `"Weekday, D Month YYYY"` string using the browser locale's full weekday and month names.
  - Implement `ClockWidget.init(containerEl)`: renders two `<span>` elements (time and date) inside the container, calls `tick()` once immediately, and starts a `setInterval(tick, 1000)`.
  - Implement `tick()`: reads `new Date()`, calls `formatTime` and `formatDate`, and writes the results to the two DOM text nodes without a full re-render.
  - Export `ClockWidget` so `app.js` can import it.
  - **References**: Design §1 Clock Widget; Requirements §1.1, §1.2, §1.3

- [x] 3. To-Do List Widget Implementation
  - Define the `Task` data model in `widgets/todo.js`: `{ id, description, completed, createdAt }`.
  - Implement `validateDescription(desc)`: trims the input, returns `{ valid: false, error }` for empty/whitespace and for length > 500; otherwise returns `{ valid: true }`.
  - Implement `addTask(description)`: validates, generates a UUID (`crypto.randomUUID()` or timestamp fallback), pushes to the in-memory `tasks` array, calls `saveTasks()` and `renderTasks()`, returns `true` on success, `false` on failure.
  - Implement `deleteTask(id)`: filters the task from `tasks`, calls `saveTasks()` and `renderTasks()`.
  - Implement `toggleTask(id)`: flips `task.completed`, calls `saveTasks()` and `renderTasks()`.
  - Implement `loadTasks()`: reads `localStorage.getItem('dashboard_tasks')`, handles `null` gracefully (no error, empty array), wraps `JSON.parse` in try/catch (logs `console.error` on failure and on non-array result, initializes empty array).
  - Implement `saveTasks()`: calls `localStorage.setItem('dashboard_tasks', JSON.stringify(tasks))`, catches and logs storage errors.
  - Implement `renderTasks()`: performs a full idempotent re-render of the task list DOM; applies `task--completed` CSS class to completed tasks; shows an empty-state message when the list is empty.
  - Implement `TodoWidget.init(containerEl)`: renders the add-task form and task list container, calls `loadTasks()` then `renderTasks()`, attaches all event listeners (form submit, click delegation for toggle/delete).
  - Show inline `<p class="error-message">` for validation failures; clear on next valid submission or input change.
  - **References**: Design §2 To-Do List Widget, §Data Models Task; Requirements §2.1–2.9

- [x] 4. Focus Timer Widget Implementation
  - Define in-memory `state` object in `widgets/timer.js`: `{ status: 'idle', totalSeconds: 1500, remainingSeconds: 1500, intervalId: null }`.
  - Implement `formatCountdown(seconds)`: returns a zero-padded `"MM:SS"` string.
  - Implement `setDuration(minutes)`: validates the input is a number in `[1, 90]`; if valid and status is `'idle'`, updates `totalSeconds` and `remainingSeconds`; otherwise shows inline error and leaves state unchanged.
  - Implement `start()`: guard — ignore if `status !== 'idle'`; sets `status = 'running'`, starts `setInterval(tick, 1000)`, updates UI button states.
  - Implement `pause()`: guard — ignore if `status !== 'running'`; clears the interval, sets `status = 'paused'`, updates UI.
  - Implement `resume()`: guard — ignore if `status !== 'paused'`; restarts `setInterval(tick, 1000)`, sets `status = 'running'`, updates UI.
  - Implement `reset()`: clears the interval, sets `remainingSeconds = totalSeconds`, sets `status = 'idle'`, hides completion indicator, updates UI.
  - Implement `tick()`: decrements `remainingSeconds`; if it reaches 0, calls `onComplete()`.
  - Implement `onComplete()`: clears interval, sets `status = 'idle'`, shows completion indicator, attempts to play an `Audio` alert if browser permits, re-enables start/reset controls, renders `"00:00"`.
  - Implement `TimerWidget.init(containerEl)`: renders the timer display, custom-duration input, and control buttons (Start, Pause, Resume, Reset); attaches event listeners; renders initial state.
  - **References**: Design §3 Focus Timer Widget, §Data Models Focus Timer State; Requirements §3.1–3.8

- [x] 5. Quick Links Widget Implementation
  - Define the `QuickLink` data model in `widgets/links.js`: `{ id, label, url, createdAt }`.
  - Implement `isValidHttpUrl(str)`: uses `new URL(str)` inside a try/catch; returns `true` only if `protocol` is `'http:'` or `'https:'`.
  - Implement `validateLink(label, url)`: trims label; returns `{ valid: false, error }` for empty label, label > 50 chars, or invalid URL; otherwise `{ valid: true }`.
  - Implement `addLink(label, url)`: validates, checks total count < 50, generates ID, pushes to `links`, calls `saveLinks()` and `renderLinks()`, returns `true`/`false`.
  - Implement `deleteLink(id)`: filters from `links`, calls `saveLinks()` and `renderLinks()`.
  - Implement `loadLinks()`: reads `localStorage.getItem('dashboard_links')`, handles `null` gracefully, wraps parse in try/catch (logs error on malformed/non-array data).
  - Implement `saveLinks()`: calls `localStorage.setItem('dashboard_links', JSON.stringify(links))`, catches and logs storage errors.
  - Implement `renderLinks()`: full idempotent re-render; renders each link as `<a target="_blank" rel="noopener noreferrer">`; prevents navigation for non-http/https URLs; shows placeholder when list is empty; disables add control and shows limit message when `links.length >= 50`.
  - Implement `LinksWidget.init(containerEl)`: renders the add-link form and links container, calls `loadLinks()` then `renderLinks()`, attaches event listeners.
  - Show inline `<p class="error-message">` for all validation failures.
  - **References**: Design §4 Quick Links Widget, §Data Models QuickLink; Requirements §4.1–4.10

- [x] 6. App Bootstrap and Widget Wiring
  - In `app.js`, import all four widget modules (`ClockWidget`, `TodoWidget`, `TimerWidget`, `LinksWidget`).
  - Inside `DOMContentLoaded`, call `ClockWidget.init(document.getElementById('widget-clock'))`, `TodoWidget.init(document.getElementById('widget-todo'))`, `TimerWidget.init(document.getElementById('widget-timer'))`, `LinksWidget.init(document.getElementById('widget-links'))`.
  - Ensure the bootstrap sequence matches the design: Local Storage reads and initial renders happen before the first `setInterval` tick of the clock.
  - Verify in a browser (or via Node + jsdom smoke test) that all four widgets mount without errors on a fresh load (empty Local Storage).
  - **References**: Design §App Bootstrap, §Data Flow; Requirements §5.3, §5.6

- [x] 7. Local Storage Persistence Layer
  - Verify that `addTask` / `deleteTask` / `toggleTask` each trigger `saveTasks()` and that the stored JSON string equals `JSON.stringify(tasks)`.
  - Verify that `addLink` / `deleteLink` each trigger `saveLinks()` and that the stored JSON equals `JSON.stringify(links)`.
  - Verify that `loadTasks()` and `loadLinks()` correctly restore data on a simulated second load (write data, call load, assert in-memory state equals original).
  - Handle the `localStorage.setItem` `QuotaExceededError`: wrap in try/catch, log to `console.error`, leave in-memory state unchanged so the UI still reflects the current state.
  - Handle `null` returns from `localStorage.getItem` for both keys: initialize with empty arrays without logging any error (Requirement 5.6).
  - **References**: Design §Data Models Local Storage Schema, §Error Handling; Requirements §5.1–5.6

- [x] 8. Responsive Layout and Visual Design (CSS)
  - In `style.css`, define CSS custom properties (tokens) for the color palette, spacing scale, and typography scale (body ≥ 14px, headings ≥ 20% larger).
  - Implement a CSS Grid layout for `index.html` that places all four widgets in a 2×2 (or equivalent) grid on viewports ≥ 768px, with the full dashboard visible within a single 600px+ viewport height on a 1280px-wide screen.
  - Add a responsive breakpoint (`@media (max-width: 767px)`) that collapses the grid to a single column.
  - Assign each widget a visually distinct background color or border so no two adjacent widgets share the same background color.
  - Style the task list: apply `task--completed` class styles (e.g., `text-decoration: line-through`, reduced opacity).
  - Style all inline `<p class="error-message">` elements (hidden by default with `display: none`, visible in error state).
  - Style the timer completion indicator (hidden by default, shown on completion).
  - Style the quick links as clickable `<a>` elements with hover states.
  - Style the empty-state messages for both the task list and quick links widgets.
  - Ensure all interactive controls (buttons, inputs) have clear focus styles for keyboard accessibility.
  - **References**: Design §Overview; Requirements §6.1–6.4

- [ ] 9. Property-Based Tests (fast-check + Vitest)
  - All tests use `fast-check` and run under `vitest`. Each test is tagged with `// Feature: todo-life-dashboard, Property N: <text>` per the design strategy. Minimum 100 runs per property (fast-check default).

  - [x] 9.1 Write property test for Property 1 — Whitespace task descriptions are always rejected
    - Generator: `fc.string()` filtered/mapped to all-whitespace strings.
    - Assert: `addTask(ws)` returns `false` and `tasks.length` is unchanged.
    - File: `tests/todo.test.js`
    - **Validates: Requirements 2.2**

  - [ ] 9.2 Write property test for Property 2 — Valid task descriptions are always accepted and persisted
    - Generator: `fc.string({ minLength: 1, maxLength: 500 })` filtered to non-whitespace-only strings.
    - Assert: `addTask(desc)` returns `true`, `tasks.length` increments by 1, and the task appears in `localStorage.getItem('dashboard_tasks')`.
    - File: `tests/todo.test.js`
    - **Validates: Requirements 2.1, 2.3, 5.1**

  - [ ] 9.3 Write property test for Property 3 — Task descriptions exceeding 500 characters are always rejected
    - Generator: `fc.string({ minLength: 501 })` (ensure trimmed length > 500).
    - Assert: `addTask(longDesc)` returns `false` and `tasks.length` is unchanged.
    - File: `tests/todo.test.js`
    - **Validates: Requirements 2.8**

  - [ ] 9.4 Write property test for Property 4 — Task completion toggle is idempotent per state
    - Generator: `fc.record({ id: fc.uuid(), description: fc.string({ minLength: 1, maxLength: 500 }), completed: fc.boolean(), createdAt: fc.integer({ min: 0 }) })`.
    - Assert: toggling twice restores original `completed` value.
    - File: `tests/todo.test.js`
    - **Validates: Requirements 2.4**

  - [ ] 9.5 Write property test for Property 5 — Task deletion round-trip
    - Generator: `fc.record({ ... })` for a single valid task.
    - Assert: after `addTask` then `deleteTask(id)`, task is absent from `tasks` array and absent from parsed Local Storage.
    - File: `tests/todo.test.js`
    - **Validates: Requirements 2.5, 5.1**

  - [ ] 9.6 Write property test for Property 6 — Task list Local Storage round-trip
    - Generator: `fc.array(taskArb)` where `taskArb` produces valid `Task` objects.
    - Assert: `JSON.parse(JSON.stringify(tasks))` is structurally equal to `tasks` (same ids, descriptions, completed states, order).
    - File: `tests/persistence.test.js`
    - **Validates: Requirements 2.3, 2.6, 5.1, 5.3**

  - [ ] 9.7 Write property test for Property 7 — Malformed task data is always discarded gracefully
    - Generator: `fc.string()` (arbitrary, not necessarily valid JSON array).
    - Assert: calling `loadTasks()` with this value in Local Storage does not throw, results in empty `tasks` array, and calls `console.error` (spy) when the data is non-null and malformed.
    - File: `tests/persistence.test.js`
    - **Validates: Requirements 2.9, 5.4**

  - [ ] 9.8 Write property test for Property 8 — Valid quick link label and URL are always accepted
    - Generator: `fc.string({ minLength: 1, maxLength: 50 })` (non-whitespace label) + valid http/https URL generator.
    - Assert: `addLink(label, url)` returns `true` when `links.length < 50`.
    - File: `tests/links.test.js`
    - **Validates: Requirements 4.1, 4.4**

  - [ ] 9.9 Write property test for Property 9 — Invalid quick link URLs are always rejected
    - Generator: strings that are not valid http/https URLs (e.g., `fc.string()` filtered to exclude `http://` and `https://` prefixes, plus explicit invalid schemes like `ftp://`).
    - Assert: `addLink(label, invalidUrl)` returns `false` and `links.length` is unchanged.
    - File: `tests/links.test.js`
    - **Validates: Requirements 4.3**

  - [ ] 9.10 Write property test for Property 10 — Quick link Local Storage round-trip
    - Generator: `fc.array(linkArb)` where `linkArb` produces valid `QuickLink` objects.
    - Assert: `JSON.parse(JSON.stringify(links))` is structurally equal to `links`.
    - File: `tests/persistence.test.js`
    - **Validates: Requirements 4.4, 4.7, 5.2, 5.3**

  - [ ] 9.11 Write property test for Property 11 — Malformed quick links data is always discarded gracefully
    - Generator: `fc.string()` (arbitrary).
    - Assert: `loadLinks()` does not throw, results in empty `links` array, and calls `console.error` when the data is non-null and malformed.
    - File: `tests/persistence.test.js`
    - **Validates: Requirements 4.10, 5.5**

  - [ ] 9.12 Write property test for Property 12 — Quick link limit enforcement
    - Setup: populate `links` with exactly 50 valid entries.
    - Generator: valid `{ label, url }` pair.
    - Assert: `addLink(label, url)` returns `false` and `links.length` remains 50.
    - File: `tests/links.test.js`
    - **Validates: Requirements 4.9**

  - [ ] 9.13 Write property test for Property 13 — Focus timer invalid state guards
    - Generator: `fc.constantFrom` combinations of (status, command) that are invalid: `start()` when running/paused, `pause()` when idle/paused, `resume()` when idle/running.
    - Assert: calling the command leaves `state.status` and `state.remainingSeconds` unchanged.
    - File: `tests/timer.test.js`
    - **Validates: Requirements 3.8**

  - [ ] 9.14 Write property test for Property 14 — Focus timer custom duration validation
    - Generator: integers outside `[1, 90]` and non-numeric strings via `fc.oneof(fc.integer().filter(n => n < 1 || n > 90), fc.string().filter(s => isNaN(Number(s))))`.
    - Assert: `setDuration(input)` leaves `state.totalSeconds` and `state.remainingSeconds` unchanged.
    - File: `tests/timer.test.js`
    - **Validates: Requirements 3.7**

  - [ ] 9.15 Write property test for Property 15 — Focus timer countdown correctness
    - Generator: `fc.integer({ min: 1, max: 90 })` for duration in minutes.
    - Setup: call `start()`, then manually invoke `tick()` exactly `minutes * 60` times.
    - Assert: `state.remainingSeconds === 0` and `state.status === 'idle'`.
    - File: `tests/timer.test.js`
    - **Validates: Requirements 3.2, 3.6**

  - [ ] 9.16 Write property test for Property 16 — Focus timer reset restores duration
    - Generator: `fc.constantFrom('idle', 'running', 'paused')` for initial state.
    - Assert: after `reset()`, `state.remainingSeconds === state.totalSeconds` and `state.status === 'idle'`.
    - File: `tests/timer.test.js`
    - **Validates: Requirements 3.5**

  - [ ] 9.17 Write property test for Property 17 — Clock time formatting
    - Generator: `fc.date()`.
    - Assert: `formatTime(d)` matches `/^\d{2}:\d{2}:\d{2}$/`; hours in [00–23], minutes/seconds in [00–59].
    - File: `tests/clock.test.js`
    - **Validates: Requirements 1.1**

  - [ ] 9.18 Write property test for Property 18 — Clock date formatting
    - Generator: `fc.date()`.
    - Assert: `formatDate(d)` matches a pattern that contains a full weekday name, numeric day, full month name, and 4-digit year in the format `"Weekday, D Month YYYY"`.
    - File: `tests/clock.test.js`
    - **Validates: Requirements 1.3**

- [ ] 10. Unit and Example-Based Tests
  - [ ] 10.1 Clock: `formatTime` and `formatDate` produce correct output for known fixed dates
    - Assert `formatTime(new Date(2025, 5, 2, 14, 5, 9))` === `"14:05:09"`.
    - Assert `formatDate(new Date(2025, 5, 2))` === `"Monday, 2 June 2025"`.
    - File: `tests/clock.test.js`

  - [ ] 10.2 To-Do List: task with `completed: true` has `task--completed` CSS class in rendered DOM
    - Use jsdom (Vitest provides a jsdom environment): add a task, toggle it, assert the rendered `<li>` has `class` containing `task--completed`.
    - File: `tests/todo.test.js`

  - [ ] 10.3 To-Do List: empty task list shows empty-state message
    - Initialize widget with an empty list; assert the empty-state element is visible in the rendered DOM.
    - File: `tests/todo.test.js`

  - [ ] 10.4 To-Do List: submitting whitespace-only form input shows inline error element
    - Simulate a form submission with `"   "` as the description; assert that the `<p class="error-message">` element is visible.
    - File: `tests/todo.test.js`

  - [ ] 10.5 Quick Links: link renders as `<a target="_blank" rel="noopener noreferrer">`
    - Add a valid link and render; assert the anchor element has `target="_blank"` and `rel="noopener noreferrer"`.
    - File: `tests/links.test.js`

  - [ ] 10.6 Quick Links: list at 50 items disables add button and shows limit message
    - Populate `links` with 50 entries; call `renderLinks()`; assert add button is `disabled` and limit message element is visible.
    - File: `tests/links.test.js`

  - [ ] 10.7 Focus Timer: countdown reaches zero — completion indicator is shown
    - Simulate the timer reaching zero by calling `onComplete()` directly; assert the completion indicator element is visible and the display reads `"00:00"`.
    - File: `tests/timer.test.js`

  - [ ] 10.8 Focus Timer: `Audio.play()` is called on completion
    - Mock `window.Audio`; call `onComplete()`; assert `Audio.play` was invoked.
    - File: `tests/timer.test.js`

  - [ ] 10.9 Persistence: `null` Local Storage on first load produces no `console.error` and empty state
    - Stub `localStorage.getItem` to return `null`; call `loadTasks()` and `loadLinks()`; spy on `console.error`; assert it was never called and both in-memory arrays are empty.
    - File: `tests/persistence.test.js`

  - [ ] 10.10 Persistence: malformed JSON in Local Storage calls `console.error` exactly once per widget
    - Stub `localStorage.getItem('dashboard_tasks')` to return `"not-json"`; call `loadTasks()`; assert `console.error` called exactly once and `tasks` is `[]`.
    - Repeat for `dashboard_links` / `loadLinks()`.
    - File: `tests/persistence.test.js`
