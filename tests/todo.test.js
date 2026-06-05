// tests/todo.test.js
// To-Do List widget tests — property-based (fast-check) and unit/example-based.
// Feature: todo-life-dashboard

import { describe, test, beforeEach, expect } from 'vitest';
import * as fc from 'fast-check';
import { addTask, tasks } from '../widgets/todo.js';

// Helper to reset in-memory task list before each test
function resetTasks() {
  tasks.length = 0;
}

describe('To-Do List widget', () => {
  beforeEach(() => {
    resetTasks();
    localStorage.clear();
  });

  // Feature: todo-life-dashboard, Property 1: Whitespace task descriptions are always rejected
  // Validates: Requirements 2.2
  test('Property 1 — whitespace descriptions rejected (Task 9.1)', () => {
    // Generator: strings composed entirely of whitespace characters
    // Build all-whitespace strings by mapping an array of whitespace chars to a joined string
    const whitespaceCharArb = fc.constantFrom(' ', '\t', '\n', '\r', '\f', '\v');
    const whitespaceStringArb = fc.array(whitespaceCharArb).map(chars => chars.join(''));

    fc.assert(
      fc.property(whitespaceStringArb, (ws) => {
        const lengthBefore = tasks.length;
        const result = addTask(ws);
        expect(result).toBe(false);
        expect(tasks.length).toBe(lengthBefore);
      })
    );
  });

  // Feature: todo-life-dashboard, Property 2: Valid task descriptions are always accepted and persisted
  // Validates: Requirements 2.1, 2.3, 5.1
  test('Property 2 — valid descriptions accepted and persisted (Task 9.2)', () => {
    // Generator: non-empty strings up to 500 chars that are not whitespace-only
    const validDescArb = fc
      .string({ minLength: 1, maxLength: 500 })
      .filter((s) => s.trim().length > 0);

    fc.assert(
      fc.property(validDescArb, (desc) => {
        // Reset state before each sample to keep assertions isolated
        tasks.length = 0;
        localStorage.clear();

        const lengthBefore = tasks.length;
        const result = addTask(desc);

        // addTask should return true for a valid description
        expect(result).toBe(true);

        // The in-memory list should have grown by exactly 1
        expect(tasks.length).toBe(lengthBefore + 1);

        // The task must be persisted in Local Storage
        const stored = localStorage.getItem('dashboard_tasks');
        expect(stored).not.toBeNull();
        const parsed = JSON.parse(stored);
        const found = parsed.some((t) => t.description === desc.trim());
        expect(found).toBe(true);
      })
    );
  });
  test.todo('Property 3 — descriptions > 500 chars rejected (Task 9.3)');
  test.todo('Property 4 — toggle is idempotent (Task 9.4)');
  test.todo('Property 5 — task deletion round-trip (Task 9.5)');
  test.todo('completed task has task--completed CSS class (Task 10.2)');
  test.todo('empty list shows empty-state message (Task 10.3)');
  test.todo('whitespace form input shows inline error (Task 10.4)');

  test('rejects duplicate task descriptions (case-insensitive)', () => {
    expect(addTask('Buy milk')).toBe(true);
    // Exact duplicate
    expect(addTask('Buy milk')).toBe(false);
    // Duplicate with different casing
    expect(addTask('buy MILK')).toBe(false);
    // Duplicate with leading/trailing whitespaces
    expect(addTask('  Buy milk  ')).toBe(false);
    // Unique task should still be added
    expect(addTask('Buy bread')).toBe(true);
    expect(tasks.length).toBe(2);
  });
});
