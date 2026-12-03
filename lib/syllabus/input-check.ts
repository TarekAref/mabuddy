/**
 * Client-side and server-side syllabus input validation.
 * Pure function — no AI, no network.
 */

export interface CheckSyllabusInputOptions {
  text: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
}

/** Words that signal a syllabus (whole-word, case-insensitive). */
const DEADLINE_KEYWORDS =
  /\b(week|due|exam|quiz|assignment|midterm|final|lab|project|paper|module|chapter|schedule|syllabus)\b/i;

/** Loose date patterns: "Feb 5", "Sept 6", "2/5", "10/15" etc. */
const DATE_PATTERN =
  /\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{1,2}\b|\b\d{1,2}\/\d{1,2}\b/i;

/**
 * Returns an error message string when the input is not suitable,
 * or null when everything looks OK. Checks are evaluated in order;
 * the first failing check wins.
 */
export function checkSyllabusInput({
  text,
  startDate,
  endDate,
}: CheckSyllabusInputOptions): string | null {
  const trimmed = text.trim();

  // Rule 1: too short
  if (trimmed.length < 200) {
    return "This looks too short to be a syllabus. Paste the full schedule or the part that lists deadlines.";
  }

  // Rule 2: too long
  if (trimmed.length > 40_000) {
    return "This is very long. Paste just the schedule or deadlines section.";
  }

  // Rule 3: no deadline signal
  if (!DEADLINE_KEYWORDS.test(trimmed) && !DATE_PATTERN.test(trimmed)) {
    return "This doesn't look like a syllabus. I couldn't find any weeks, dates or assignments. Check that you pasted the right text.";
  }

  // Rule 4: dates out of order
  if (startDate && endDate && endDate <= startDate) {
    return "The course end date must be after the start date.";
  }

  return null;
}
