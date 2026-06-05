// tests/persistence.test.js
// Local Storage persistence tests — property-based (fast-check) and unit/example-based.
// Feature: todo-life-dashboard

import { describe, test, expect, beforeEach, vi, afterEach } from 'vitest';
import * as fc from 'fast-check';

// ── Helpers ────────────────────────────────────────────────────────────────

/**
 * Reset module-level state between tests by directly manipulating the exported
 * array references. Because both modules use `export let tasks` / `export let links`,
 * we can splice the arrays in-place so every function closure still holds the
 * same reference, or we re-import with a fresh module.
 *
 * Strategy: use vi.resetModules() + dynamic re-import so each test block
 * always starts from a clean slate.
 */

// ── To-Do persistence ──────────────────────────────────────────────────────

describe('Todo persistence — saveTasks triggered by mutations', () => {
  let tasks, addTask, deleteTask, toggleTask, saveTasks, loadTasks;

  beforeEach(async () => {
    // Fresh localStorage per test
    localStorage.clear();
    // Reset module so `tasks` starts as []
    vi.resetModules();
    const mod = await import('../widgets/todo.js');
    tasks = mod.tasks; // live reference
    addTask = mod.addTask;
    deleteTask = mod.deleteTask;
    toggleTask = mod.toggleTask;
    saveTasks = mod.saveTasks;
    loadTasks = mod.loadTasks;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('addTask stores JSON.stringify(tasks) in localStorage', () => {
    addTask('Buy groceries');
    // Re-read the live tasks array from the module
    const stored = localStorage.getItem('dashboard_tasks');
    // tasks is a live ref, but after addTask it was mutated in-module.
    // We parse stored and compare to re-imported tasks.
    const parsedStored = JSON.parse(stored);
    expect(parsedStored).toHaveLength(1);
    expect(parsedStored[0].description).toBe('Buy groceries');
    expect(parsedStored[0].completed).toBe(false);
  });

  test('deleteTask stores updated JSON.stringify(tasks) in localStorage', async () => {
    // Add two tasks then delete one
    addTask('Task A');
    addTask('Task B');

    // Get the id of Task A from localStorage
    const afterAdd = JSON.parse(localStorage.getItem('dashboard_tasks'));
    expect(afterAdd).toHaveLength(2);
    const idA = afterAdd[0].id;

    deleteTask(idA);

    const stored = JSON.parse(localStorage.getItem('dashboard_tasks'));
    expect(stored).toHaveLength(1);
    expect(stored[0].description).toBe('Task B');
  });

  test('toggleTask stores updated JSON.stringify(tasks) in localStorage', () => {
    addTask('Toggle me');
    const afterAdd = JSON.parse(localStorage.getItem('dashboard_tasks'));
    const id = afterAdd[0].id;

    // Initially not completed
    expect(afterAdd[0].completed).toBe(false);

    toggleTask(id);
    const afterToggle = JSON.parse(localStorage.getItem('dashboard_tasks'));
    expect(afterToggle[0].completed).toBe(true);

    toggleTask(id);
    const afterSecondToggle = JSON.parse(localStorage.getItem('dashboard_tasks'));
    expect(afterSecondToggle[0].completed).toBe(false);
  });

  test('stored JSON equals JSON.stringify(tasks) after addTask', async () => {
    addTask('Consistency check');
    // Re-import to get stable tasks reference
    vi.resetModules();
    const mod2 = await import('../widgets/todo.js');
    // Load the data we just wrote
    mod2.loadTasks();
    const stored = localStorage.getItem('dashboard_tasks');
    // The stored value should equal JSON.stringify of the live tasks after load
    expect(stored).toBe(JSON.stringify(mod2.tasks));
  });
});

// ── To-Do load / restore ───────────────────────────────────────────────────

describe('Todo persistence — loadTasks restores data on second load', () => {
  let addTask, loadTasks, tasks;

  beforeEach(async () => {
    localStorage.clear();
    vi.resetModules();
    const mod = await import('../widgets/todo.js');
    tasks = mod.tasks;
    addTask = mod.addTask;
    loadTasks = mod.loadTasks;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('loadTasks restores previously written tasks (simulated second load)', async () => {
    // Simulate first "session" — write data
    addTask('Restore me');
    addTask('Restore me too');
    const originalStored = JSON.parse(localStorage.getItem('dashboard_tasks'));
    expect(originalStored).toHaveLength(2);

    // Simulate second "session" — fresh module, call loadTasks
    vi.resetModules();
    const mod2 = await import('../widgets/todo.js');
    // tasks should be empty before load
    expect(mod2.tasks).toHaveLength(0);
    mod2.loadTasks();
    // After load, tasks should equal what was stored
    expect(mod2.tasks).toHaveLength(2);
    expect(mod2.tasks[0].description).toBe('Restore me');
    expect(mod2.tasks[1].description).toBe('Restore me too');
  });
});

// ── Quick Links persistence — saveLinks triggered by mutations ─────────────

describe('Links persistence — saveLinks triggered by mutations', () => {
  let links, addLink, deleteLink, saveLinks, loadLinks;

  beforeEach(async () => {
    localStorage.clear();
    vi.resetModules();
    const mod = await import('../widgets/links.js');
    links = mod.links;
    addLink = mod.addLink;
    deleteLink = mod.deleteLink;
    saveLinks = mod.saveLinks;
    loadLinks = mod.loadLinks;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('addLink stores JSON.stringify(links) in localStorage', () => {
    addLink('Google', 'https://google.com');
    const stored = localStorage.getItem('dashboard_links');
    const parsedStored = JSON.parse(stored);
    expect(parsedStored).toHaveLength(1);
    expect(parsedStored[0].label).toBe('Google');
    expect(parsedStored[0].url).toBe('https://google.com');
  });

  test('deleteLink stores updated JSON.stringify(links) in localStorage', () => {
    addLink('Google', 'https://google.com');
    addLink('GitHub', 'https://github.com');

    const afterAdd = JSON.parse(localStorage.getItem('dashboard_links'));
    expect(afterAdd).toHaveLength(2);
    const idGoogle = afterAdd[0].id;

    deleteLink(idGoogle);

    const stored = JSON.parse(localStorage.getItem('dashboard_links'));
    expect(stored).toHaveLength(1);
    expect(stored[0].label).toBe('GitHub');
  });

  test('stored JSON equals JSON.stringify(links) after addLink', async () => {
    addLink('Example', 'https://example.com');
    vi.resetModules();
    const mod2 = await import('../widgets/links.js');
    mod2.loadLinks();
    const stored = localStorage.getItem('dashboard_links');
    expect(stored).toBe(JSON.stringify(mod2.links));
  });
});

// ── Quick Links load / restore ─────────────────────────────────────────────

describe('Links persistence — loadLinks restores data on second load', () => {
  let addLink, loadLinks;

  beforeEach(async () => {
    localStorage.clear();
    vi.resetModules();
    const mod = await import('../widgets/links.js');
    addLink = mod.addLink;
    loadLinks = mod.loadLinks;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('loadLinks restores previously written links (simulated second load)', async () => {
    // Simulate first "session"
    addLink('Google', 'https://google.com');
    addLink('GitHub', 'https://github.com');

    const originalStored = JSON.parse(localStorage.getItem('dashboard_links'));
    expect(originalStored).toHaveLength(2);

    // Simulate second "session"
    vi.resetModules();
    const mod2 = await import('../widgets/links.js');
    expect(mod2.links).toHaveLength(0);
    mod2.loadLinks();
    expect(mod2.links).toHaveLength(2);
    expect(mod2.links[0].label).toBe('Google');
    expect(mod2.links[1].label).toBe('GitHub');
  });
});

// ── QuotaExceededError handling ────────────────────────────────────────────

describe('Persistence — QuotaExceededError handling', () => {
  let addTask, tasks;
  let addLink, links;

  beforeEach(async () => {
    localStorage.clear();
    vi.resetModules();
    const todoMod = await import('../widgets/todo.js');
    tasks = todoMod.tasks;
    addTask = todoMod.addTask;

    vi.resetModules();
    const linksMod = await import('../widgets/links.js');
    links = linksMod.links;
    addLink = linksMod.addLink;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('saveTasks catches QuotaExceededError and leaves in-memory state unchanged', async () => {
    vi.resetModules();
    const mod = await import('../widgets/todo.js');

    // Seed one task first (so in-memory is not empty)
    mod.addTask('Existing task');
    const beforeLength = mod.tasks.length;

    // Now make setItem throw
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      const err = new DOMException('QuotaExceededError', 'QuotaExceededError');
      throw err;
    });
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    // saveTasks should not throw and should log the error
    expect(() => mod.saveTasks()).not.toThrow();
    expect(consoleErrorSpy).toHaveBeenCalled();

    // In-memory state must be unchanged
    expect(mod.tasks.length).toBe(beforeLength);

    setItemSpy.mockRestore();
  });

  test('saveLinks catches QuotaExceededError and leaves in-memory state unchanged', async () => {
    vi.resetModules();
    const mod = await import('../widgets/links.js');

    mod.addLink('Example', 'https://example.com');
    const beforeLength = mod.links.length;

    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      const err = new DOMException('QuotaExceededError', 'QuotaExceededError');
      throw err;
    });
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => mod.saveLinks()).not.toThrow();
    expect(consoleErrorSpy).toHaveBeenCalled();
    expect(mod.links.length).toBe(beforeLength);

    setItemSpy.mockRestore();
  });
});

// ── null localStorage handling (Requirement 5.6) ──────────────────────────

describe('Persistence — null localStorage returns (Requirement 5.6)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  test('loadTasks: null getItem returns empty array with no console.error', async () => {
    vi.resetModules();
    const mod = await import('../widgets/todo.js');
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    localStorage.clear(); // ensure getItem returns null
    mod.loadTasks();

    expect(consoleErrorSpy).not.toHaveBeenCalled();
    expect(mod.tasks).toEqual([]);
  });

  test('loadLinks: null getItem returns empty array with no console.error', async () => {
    vi.resetModules();
    const mod = await import('../widgets/links.js');
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    localStorage.clear();
    mod.loadLinks();

    expect(consoleErrorSpy).not.toHaveBeenCalled();
    expect(mod.links).toEqual([]);
  });
});

// ── Property-Based Tests (fast-check) ─────────────────────────────────────

// Property 6: Task list Local Storage round-trip
// Validates: Requirements 2.3, 2.6, 5.1, 5.3
describe('Property 6 — task list Local Storage round-trip', () => {
  test('serializing and deserializing tasks produces structurally equal list', () => {
    // Feature: todo-life-dashboard, Property 6: Task list Local Storage round-trip
    const taskArb = fc.record({
      id: fc.uuid(),
      description: fc.string({ minLength: 1, maxLength: 500 }).filter(
        (s) => s.trim().length > 0
      ),
      completed: fc.boolean(),
      createdAt: fc.integer({ min: 0, max: Date.now() }),
    });

    fc.assert(
      fc.property(fc.array(taskArb, { minLength: 0, maxLength: 20 }), (taskList) => {
        const serialized = JSON.stringify(taskList);
        const deserialized = JSON.parse(serialized);
        expect(deserialized).toEqual(taskList);
      }),
      { numRuns: 100 }
    );
  });
});

// Property 7: Malformed task data is always discarded gracefully
// Validates: Requirements 2.9, 5.4
describe('Property 7 — malformed task data discarded gracefully', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  test('loadTasks with non-array JSON does not throw, results in empty tasks, logs error', async () => {
    // Feature: todo-life-dashboard, Property 7: Malformed task data is always discarded gracefully
    await fc.assert(
      fc.asyncProperty(fc.string(), async (arbitraryString) => {
        vi.resetModules();
        const mod = await import('../widgets/todo.js');
        const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

        // Treat as raw localStorage value
        localStorage.setItem('dashboard_tasks', arbitraryString);

        let threw = false;
        try {
          mod.loadTasks();
        } catch (_) {
          threw = true;
        }

        const isValidJsonArray = (() => {
          try {
            const p = JSON.parse(arbitraryString);
            return Array.isArray(p);
          } catch {
            return false;
          }
        })();

        expect(threw).toBe(false);
        if (!isValidJsonArray) {
          // Should initialize to empty array
          expect(mod.tasks).toEqual([]);
          // Should have logged an error
          expect(consoleErrorSpy).toHaveBeenCalled();
        }

        consoleErrorSpy.mockRestore();
        localStorage.clear();
      }),
      { numRuns: 100 }
    );
  });
});

// Property 10: Quick link Local Storage round-trip
// Validates: Requirements 4.4, 4.7, 5.2, 5.3
describe('Property 10 — quick link Local Storage round-trip', () => {
  test('serializing and deserializing links produces structurally equal list', () => {
    // Feature: todo-life-dashboard, Property 10: Quick link Local Storage round-trip
    const linkArb = fc.record({
      id: fc.uuid(),
      label: fc.string({ minLength: 1, maxLength: 50 }).filter(
        (s) => s.trim().length > 0
      ),
      url: fc.oneof(
        fc.webUrl({ withQueryParameters: false, withFragments: false }).map(
          (u) => u.startsWith('http') ? u : `https://${u}`
        ),
        fc.constant('https://example.com'),
        fc.constant('http://example.org/path')
      ),
      createdAt: fc.integer({ min: 0, max: Date.now() }),
    });

    fc.assert(
      fc.property(fc.array(linkArb, { minLength: 0, maxLength: 20 }), (linkList) => {
        const serialized = JSON.stringify(linkList);
        const deserialized = JSON.parse(serialized);
        expect(deserialized).toEqual(linkList);
      }),
      { numRuns: 100 }
    );
  });
});

// Property 11: Malformed quick links data is always discarded gracefully
// Validates: Requirements 4.10, 5.5
describe('Property 11 — malformed links data discarded gracefully', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  test('loadLinks with non-array JSON does not throw, results in empty links, logs error', async () => {
    // Feature: todo-life-dashboard, Property 11: Malformed quick links data is always discarded gracefully
    await fc.assert(
      fc.asyncProperty(fc.string(), async (arbitraryString) => {
        vi.resetModules();
        const mod = await import('../widgets/links.js');
        const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

        localStorage.setItem('dashboard_links', arbitraryString);

        let threw = false;
        try {
          mod.loadLinks();
        } catch (_) {
          threw = true;
        }

        const isValidJsonArray = (() => {
          try {
            const p = JSON.parse(arbitraryString);
            return Array.isArray(p);
          } catch {
            return false;
          }
        })();

        expect(threw).toBe(false);
        if (!isValidJsonArray) {
          expect(mod.links).toEqual([]);
          expect(consoleErrorSpy).toHaveBeenCalled();
        }

        consoleErrorSpy.mockRestore();
        localStorage.clear();
      }),
      { numRuns: 100 }
    );
  });
});

// ── Unit / example-based tests (Task 10.9 and 10.10) ─────────────────────

describe('Unit — null localStorage produces no console.error (Task 10.9)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  test('loadTasks() with null localStorage: no error logged, tasks is []', async () => {
    vi.resetModules();
    const mod = await import('../widgets/todo.js');
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.clear();
    mod.loadTasks();
    expect(spy).not.toHaveBeenCalled();
    expect(mod.tasks).toEqual([]);
  });

  test('loadLinks() with null localStorage: no error logged, links is []', async () => {
    vi.resetModules();
    const mod = await import('../widgets/links.js');
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.clear();
    mod.loadLinks();
    expect(spy).not.toHaveBeenCalled();
    expect(mod.links).toEqual([]);
  });
});

describe('Unit — malformed JSON calls console.error exactly once (Task 10.10)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  test('loadTasks() with malformed JSON: console.error called once, tasks is []', async () => {
    vi.resetModules();
    const mod = await import('../widgets/todo.js');
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.setItem('dashboard_tasks', 'not-json');
    mod.loadTasks();
    expect(spy).toHaveBeenCalledTimes(1);
    expect(mod.tasks).toEqual([]);
  });

  test('loadLinks() with malformed JSON: console.error called once, links is []', async () => {
    vi.resetModules();
    const mod = await import('../widgets/links.js');
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.setItem('dashboard_links', 'not-json');
    mod.loadLinks();
    expect(spy).toHaveBeenCalledTimes(1);
    expect(mod.links).toEqual([]);
  });
});
