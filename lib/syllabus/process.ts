import { extractDeadlines } from "./extract.ts";
import { applyWeeklyRule, checkWeekMismatch } from "./weeks.ts";
import type { WeeklyRule } from "./weeks.ts";
import type { CheckedDeadline } from "./types.ts";

export interface ProcessOptions extends WeeklyRule {}

export interface ProcessResult {
  deadlines: CheckedDeadline[];
  warnings: string[];
}

/** Parse a YYYY-MM-DD string into a Date object (local calendar). */
function parseLocal(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Format a Date to YYYY-MM-DD (local calendar). */
function toIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const da = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${da}`;
}

/**
 * Course-window check for a single due_date.
 *
 * If the date falls outside [startDate-14, endDate+14]:
 *   - Try to find another year in which the same month/day falls inside the window.
 *   - If found, replace the year and append "Year set from your course dates" to note.
 *   - Otherwise clear due_date and mark needs_review.
 *
 * Returns the (possibly mutated) deadline.
 */
export function applyWindowCheck(item: CheckedDeadline, startDate: string, endDate: string): CheckedDeadline {
  if (item.due_date === null) return item;

  const windowStart = parseLocal(startDate);
  const windowEnd = parseLocal(endDate);
  windowStart.setDate(windowStart.getDate() - 14);
  windowEnd.setDate(windowEnd.getDate() + 14);

  const dateVal = parseLocal(item.due_date);
  if (dateVal >= windowStart && dateVal <= windowEnd) return item;

  // Date is outside the window — try to find the right year for the same month/day.
  const [, mmStr, ddStr] = item.due_date.split("-");
  const mm = parseInt(mmStr, 10);
  const dd = parseInt(ddStr, 10);

  const startYear = parseLocal(startDate).getFullYear();
  const endYear = parseLocal(endDate).getFullYear();

  let shiftedDate: string | null = null;
  for (let y = startYear - 1; y <= endYear + 1; y++) {
    const candidate = new Date(y, mm - 1, dd);
    // Skip impossible dates (e.g. Feb 30 would roll over)
    if (candidate.getMonth() !== mm - 1 || candidate.getDate() !== dd) continue;
    if (candidate >= windowStart && candidate <= windowEnd) {
      shiftedDate = toIso(candidate);
      break;
    }
  }

  if (shiftedDate !== null) {
    const yearNote = "Year set from your course dates";
    return {
      ...item,
      due_date: shiftedDate,
      note: item.note ? `${item.note} ${yearNote}` : yearNote,
    };
  }

  // No valid year found — clear the date and flag for review
  return {
    ...item,
    due_date: null,
    needs_review: true,
    note: item.note
      ? `${item.note} Date outside course window - please check.`
      : "Date outside course window - please check.",
  };
}

const MISMATCH_NOTE =
  "Date from your weekly rule - the number of weeks in your syllabus doesn't match your course dates, please check.";

/**
 * Flags every weekly-rule item with needs_review and the mismatch note.
 * Does not duplicate the note if it is already present.
 * Pure function — exported for unit tests.
 */
export function flagWeekMismatch(items: CheckedDeadline[]): CheckedDeadline[] {
  return items.map((d) => {
    if (d.source !== "weekly-rule") return d;
    if (d.note?.includes(MISMATCH_NOTE)) return { ...d, needs_review: true };
    return {
      ...d,
      needs_review: true,
      note: d.note ? `${d.note} ${MISMATCH_NOTE}` : MISMATCH_NOTE,
    };
  });
}

/**
 * Flags items with no due_date as needs_review with a "Needs a date" note.
 * Pure function — exported for unit tests.
 */
export function flagMissingDates(items: CheckedDeadline[]): CheckedDeadline[] {
  const dateNote = "Needs a date - please check.";
  return items.map((d) => {
    if (d.due_date !== null) return d;
    if (d.note?.includes(dateNote)) return { ...d, needs_review: true };
    return {
      ...d,
      needs_review: true,
      note: d.note ? `${d.note} ${dateNote}` : dateNote,
    };
  });
}

/**
 * Flags weekly-rule items as needs_review when any syllabus item has an exact date.
 * Pure function — exported for unit tests.
 */
export function flagExactDatesConflict(items: CheckedDeadline[]): CheckedDeadline[] {
  const hasSyllabusDate = items.some(
    (d) => d.source === "syllabus" && d.due_date !== null
  );
  if (!hasSyllabusDate) return items;
  const reviewNote =
    "Date from your weekly rule - this syllabus also lists exact dates, please check.";
  return items.map((d) =>
    d.source === "weekly-rule" && !d.needs_review
      ? { ...d, needs_review: true, note: d.note ? `${d.note} ${reviewNote}` : reviewNote }
      : d
  );
}

/**
 * Pure guardrails pipeline: window check → weekly rule → exact-dates conflict
 * → week-mismatch → missing-dates fallback.
 *
 * Exported so tests can exercise the full ordering without hitting the network.
 */
export function runGuardrails(
  deadlines: CheckedDeadline[],
  warnings: string[],
  options: ProcessOptions
): { deadlines: CheckedDeadline[]; warnings: string[] } {
  const { startDate, endDate, dueWeekday, dueTime } = options;

  const windowChecked = deadlines.map((d) =>
    applyWindowCheck(d, startDate, endDate)
  );

  const rule: WeeklyRule = { startDate, endDate, dueWeekday, dueTime };
  let withDates = applyWeeklyRule(windowChecked, rule);

  withDates = flagExactDatesConflict(withDates);

  const mismatchWarning = checkWeekMismatch(withDates, startDate, endDate);
  if (mismatchWarning) {
    warnings.push(mismatchWarning);
    withDates = flagWeekMismatch(withDates);
  }

  const final = flagMissingDates(withDates);

  return { deadlines: final, warnings };
}

/**
 * Full pipeline: extract deadlines from syllabus text, apply the student's
 * weekly due rule, check for a week-count mismatch, and mark weekly-rule
 * items needs_review when the mismatch check fires.
 *
 * The year used for undated items is derived from startDate so that a
 * Spring 2027 syllabus uploaded in Nov 2026 still uses 2027.
 *
 * Used by both app/api/extract/route.ts and scripts/eval.ts so the eval
 * tests the real pipeline.
 */
export async function processSyllabus(
  syllabusText: string,
  options: ProcessOptions
): Promise<ProcessResult> {
  const { startDate } = options;

  // Derive year from the course start date, not today.
  const year = Number(startDate.slice(0, 4));

  const { deadlines: rawDeadlines, warnings } = await extractDeadlines(syllabusText, year);

  return runGuardrails(rawDeadlines, warnings, options);
}
