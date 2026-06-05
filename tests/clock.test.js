// tests/clock.test.js
// Clock widget tests — property-based (fast-check) and unit/example-based.
// Feature: todo-life-dashboard

import { describe, test, expect } from 'vitest';
import * as fc from 'fast-check';
import { formatTime, formatDate } from '../widgets/clock.js';

// Property 17: Clock time formatting
// Feature: todo-life-dashboard, Property 17: formatTime produces HH:MM:SS with zero-padding
// Validates: Requirements 1.1
describe('Clock widget — formatTime', () => {
  test('Property 17: formatTime matches HH:MM:SS pattern for any Date', () => {
    fc.assert(
      fc.property(fc.date(), (d) => {
        const result = formatTime(d);
        // Must match HH:MM:SS format
        expect(result).toMatch(/^\d{2}:\d{2}:\d{2}$/);
        const [hh, mm, ss] = result.split(':').map(Number);
        // Hours in [0, 23]
        expect(hh).toBeGreaterThanOrEqual(0);
        expect(hh).toBeLessThanOrEqual(23);
        // Minutes in [0, 59]
        expect(mm).toBeGreaterThanOrEqual(0);
        expect(mm).toBeLessThanOrEqual(59);
        // Seconds in [0, 59]
        expect(ss).toBeGreaterThanOrEqual(0);
        expect(ss).toBeLessThanOrEqual(59);
      }),
      { numRuns: 100 }
    );
  });
});

// Property 18: Clock date formatting
// Feature: todo-life-dashboard, Property 18: formatDate contains weekday, day, month, year
// Validates: Requirements 1.3
describe('Clock widget — formatDate', () => {
  test('Property 18: formatDate contains full weekday name, numeric day, full month name, and 4-digit year', () => {
    const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const MONTHS = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    // Constrain to realistic 4-digit year range (1000–9999) since getFullYear()
    // does not zero-pad sub-4-digit years and the spec requires "YYYY" format.
    const minDate = new Date(1000, 0, 1);
    const maxDate = new Date(9999, 11, 31, 23, 59, 59);

    fc.assert(
      fc.property(fc.date({ min: minDate, max: maxDate }), (d) => {
        const result = formatDate(d);

        // Must contain a full weekday name
        const hasWeekday = WEEKDAYS.some((w) => result.includes(w));
        expect(hasWeekday).toBe(true);

        // Must contain the numeric day (no leading zero)
        const dayNum = d.getDate();
        expect(result).toContain(String(dayNum));

        // Must contain a full month name
        const hasMonth = MONTHS.some((m) => result.includes(m));
        expect(hasMonth).toBe(true);

        // Must contain the 4-digit year
        const year = d.getFullYear();
        expect(result).toContain(String(year));

        // Must match the pattern "Weekday, D Month YYYY" (year is 4+ digits)
        expect(result).toMatch(/^[A-Za-z]+, \d{1,2} [A-Za-z]+ \d{4,}$/);
      }),
      { numRuns: 100 }
    );
  });
});

// Unit Test 10.1: formatTime and formatDate produce correct output for known fixed dates
describe('Clock widget — unit tests', () => {
  test('10.1a: formatTime returns "14:05:09" for 14:05:09', () => {
    const d = new Date(2025, 5, 2, 14, 5, 9); // June 2, 2025, 14:05:09
    expect(formatTime(d)).toBe('14:05:09');
  });

  test('10.1b: formatDate returns "Monday, 2 June 2025"', () => {
    const d = new Date(2025, 5, 2); // June 2, 2025 (Monday)
    expect(formatDate(d)).toBe('Monday, 2 June 2025');
  });

  test('10.1c: formatTime zero-pads single-digit hours, minutes, seconds', () => {
    const d = new Date(2025, 0, 1, 0, 0, 0); // midnight
    expect(formatTime(d)).toBe('00:00:00');
  });

  test('10.1d: formatTime handles max valid time 23:59:59', () => {
    const d = new Date(2025, 0, 1, 23, 59, 59);
    expect(formatTime(d)).toBe('23:59:59');
  });
});
