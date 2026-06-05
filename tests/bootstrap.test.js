// tests/bootstrap.test.js
// Smoke test: verifies that all four widgets mount without errors on a fresh
// load with empty Local Storage (Requirements §5.3, §5.6; Design §App Bootstrap).
//
// @vitest-environment jsdom

import { describe, test, expect, beforeEach, vi } from 'vitest';
import { ClockWidget } from '../widgets/clock.js';
import { TodoWidget, tasks } from '../widgets/todo.js';
import { TimerWidget, state as timerState } from '../widgets/timer.js';
import { LinksWidget, links } from '../widgets/links.js';

// ── Helpers ────────────────────────────────────────────────────────────────

/**
 * Create a minimal DOM with all four widget containers, mirroring index.html.
 */
function buildDOM() {
  document.body.innerHTML = `
    <main class="dashboard">
      <div id="widget-clock"  class="widget widget--clock"></div>
      <div id="widget-todo"   class="widget widget--todo"></div>
      <div id="widget-timer"  class="widget widget--timer"></div>
      <div id="widget-links"  class="widget widget--links"></div>
    </main>
  `;
}

// ── Setup ──────────────────────────────────────────────────────────────────

beforeEach(() => {
  // Clear Local Storage (empty — simulates fresh load)
  localStorage.clear();
  // Reset DOM
  buildDOM();
  // Silence console.error calls that should not occur on fresh load
  vi.spyOn(console, 'error');
});

// ── Tests ──────────────────────────────────────────────────────────────────

describe('App Bootstrap — all widgets mount on fresh load (empty Local Storage)', () => {
  test('ClockWidget.init mounts without throwing and renders time + date spans', () => {
    const container = document.getElementById('widget-clock');
    expect(() => ClockWidget.init(container)).not.toThrow();

    // Two text nodes for time and date should be present
    const timeEl = container.querySelector('.clock-time');
    const dateEl = container.querySelector('.clock-date');
    expect(timeEl).not.toBeNull();
    expect(dateEl).not.toBeNull();

    // Both should have non-empty text content (formatted by tick on init)
    expect(timeEl.textContent).toMatch(/^\d{2}:\d{2}:\d{2}$/);
    expect(dateEl.textContent).toMatch(/^[A-Za-z]+, \d{1,2} [A-Za-z]+ \d{4,}$/);
  });

  test('TodoWidget.init mounts without throwing and shows empty-state message', () => {
    const container = document.getElementById('widget-todo');
    expect(() => TodoWidget.init(container)).not.toThrow();

    // Empty state message must be visible (Requirement 2.7)
    const emptyState = container.querySelector('.empty-state');
    expect(emptyState).not.toBeNull();
    expect(emptyState.textContent.length).toBeGreaterThan(0);

    // In-memory tasks array must be empty
    expect(tasks).toHaveLength(0);

    // console.error must NOT have been called for null Local Storage (Requirement 5.6)
    expect(console.error).not.toHaveBeenCalled();
  });

  test('TimerWidget.init mounts without throwing and renders 25:00 by default', () => {
    const container = document.getElementById('widget-timer');
    expect(() => TimerWidget.init(container)).not.toThrow();

    // Display should show the default 25:00
    const display = container.querySelector('.timer-display');
    expect(display).not.toBeNull();
    expect(display.textContent).toBe('25:00');

    // Timer state must be idle
    expect(timerState.status).toBe('idle');
    expect(timerState.remainingSeconds).toBe(25 * 60);
  });

  test('LinksWidget.init mounts without throwing and shows empty-state placeholder', () => {
    const container = document.getElementById('widget-links');
    expect(() => LinksWidget.init(container)).not.toThrow();

    // Empty state placeholder must be visible (Requirement 4.8)
    const emptyState = container.querySelector('.empty-state');
    expect(emptyState).not.toBeNull();
    expect(emptyState.textContent.length).toBeGreaterThan(0);

    // In-memory links array must be empty
    expect(links).toHaveLength(0);

    // console.error must NOT have been called for null Local Storage (Requirement 5.6)
    expect(console.error).not.toHaveBeenCalled();
  });

  test('All four widgets init in bootstrap order without errors', () => {
    // Mirrors the DOMContentLoaded sequence in app.js exactly
    expect(() => {
      ClockWidget.init(document.getElementById('widget-clock'));
      TodoWidget.init(document.getElementById('widget-todo'));
      TimerWidget.init(document.getElementById('widget-timer'));
      LinksWidget.init(document.getElementById('widget-links'));
    }).not.toThrow();

    // Verify all containers have children (widgets rendered something)
    expect(document.getElementById('widget-clock').children.length).toBeGreaterThan(0);
    expect(document.getElementById('widget-todo').children.length).toBeGreaterThan(0);
    expect(document.getElementById('widget-timer').children.length).toBeGreaterThan(0);
    expect(document.getElementById('widget-links').children.length).toBeGreaterThan(0);

    // No console.error should fire on a clean first load
    expect(console.error).not.toHaveBeenCalled();
  });
});
