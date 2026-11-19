import type { CheckedDeadline } from "./types.ts";

export interface WeeklyRule {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  dueWeekday: number; // 0 = Sunday, 1 = Monday, … 6 = Saturday
  dueTime: string; // "HH:MM" (not stored in due_date, informational)
}

/** Parse a YYYY-MM-DD string into { year, month (0-based), day } without timezone issues. */
function parseLocalDate(iso: string): { year: number; month: number; day: number } {
  const [y, m, d] = iso.split("-").map(Number);
  return { year: y, month: m - 1, day: d };
}

/** Day-of-week (0=Sun…6=Sat) for a YYYY-MM-DD string, in local calendar. */
function localDayOfWeek(iso: string): number {
  const { year, month, day } = parseLocalDate(iso);
  return new Date(year, month, day).getDay();
}

/** Add `n` days to a YYYY-MM-DD string and return the new YYYY-MM-DD. */
function addDays(iso: string, n: number): string {
  const { year, month, day } = parseLocalDate(iso);
  const d = new Date(year, month, day + n);
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const da = String(d.getDate()).padStart(2, "0");
  return `${y}-${mo}-${da}`;
}

/** Number of weeks in the course, rounded to nearest integer. */
export function courseWeeks(start: string, end: string): number {
  const s = parseLocalDate(start);
  const e = parseLocalDate(end);
  const ms1 = new Date(s.year, s.month, s.day).getTime();
  const ms2 = new Date(e.year, e.month, e.day).getTime();
  const days = (ms2 - ms1) / (1000 * 60 * 60 * 24);
  return Math.round(days / 7);
}

/**
 * Returns the ISO date string (YYYY-MM-DD) for the first occurrence of
 * `dueWeekday` on or after the start of week `week`.
 *
 * Week 1 starts on `startDate`. Week N starts (N-1)*7 days after `startDate`.
 * The due date is the first `dueWeekday` on or after the week's start.
 */
export function weekToDueDate(
  week: number,
  start: string,
  dueWeekday: number // 0=Sun … 6=Sat
): string {
  // Beginning of the requested week
  const weekStart = addDays(start, (week - 1) * 7);

  // Advance to the first occurrence of dueWeekday on or after weekStart
  const diff = (dueWeekday - localDayOfWeek(weekStart) + 7) % 7;
  return addDays(weekStart, diff);
}

/**
 * Fills `due_date` on CheckedDeadline items that have a `week` but no
 * `due_date` yet, using the weekly rule. Sets source to "weekly-rule".
 */
export function applyWeeklyRule(
  items: CheckedDeadline[],
  rule: WeeklyRule
): CheckedDeadline[] {
  return items.map((item) => {
    if (item.due_date !== null || item.week === null) return item;
    return {
      ...item,
      due_date: weekToDueDate(item.week, rule.startDate, rule.dueWeekday),
      source: "weekly-rule",
    };
  });
}

/**
 * Returns a warning string when the highest week found in `items` is more
 * than 2 below or 1 above `courseWeeks(start, end)`, otherwise null.
 */
export function checkWeekMismatch(
  items: CheckedDeadline[],
  start: string,
  end: string
): string | null {
  const weeks = items
    .map((i) => i.week)
    .filter((w): w is number => w !== null);
  if (weeks.length === 0) return null;

  const highest = Math.max(...weeks);
  const total = courseWeeks(start, end);

  if (total - highest > 2 || highest - total >= 1) {
    return `Your syllabus lists ${highest} weeks but your course runs ${total}. Check your weekly schedule.`;
  }
  return null;
}
