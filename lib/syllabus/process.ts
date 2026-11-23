import { extractDeadlines } from "./extract.ts";
import { applyWeeklyRule, checkWeekMismatch } from "./weeks.ts";
import type { WeeklyRule } from "./weeks.ts";
import type { CheckedDeadline } from "./types.ts";

export interface ProcessOptions extends WeeklyRule {}

export interface ProcessResult {
  deadlines: CheckedDeadline[];
  warnings: string[];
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
  const { startDate, endDate, dueWeekday, dueTime } = options;

  // Derive year from the course start date, not today.
  const year = Number(startDate.slice(0, 4));

  const { deadlines, warnings } = await extractDeadlines(syllabusText, year);

  const rule: WeeklyRule = { startDate, endDate, dueWeekday, dueTime };
  let withDates = applyWeeklyRule(deadlines, rule);

  const mismatchWarning = checkWeekMismatch(withDates, startDate, endDate);
  if (mismatchWarning) {
    warnings.push(mismatchWarning);
    withDates = withDates.map((d) =>
      d.source === "weekly-rule" ? { ...d, needs_review: true } : d
    );
  }

  return { deadlines: withDates, warnings };
}
