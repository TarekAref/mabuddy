import type { CheckedDeadline, ExtractedDeadline } from "./types.ts";

/**
 * Returns true if `isoDate` (YYYY-MM-DD) appears in `text` in any of these forms:
 *   "Feb 5", "February 5th", "Sept 5", "2/5", "02/05/2027", "2027-02-05"
 * Uses regex with digit boundaries to avoid partial-number false positives
 * (e.g. "Feb 1" must not match "Feb 11"; "2/5" must not match "12/5").
 * Case-insensitive.
 */
export function dateAppearsInText(isoDate: string, text: string): boolean {
  const [yearStr, monthStr, dayStr] = isoDate.split("-");
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10); // 1-based
  const day = parseInt(dayStr, 10);

  // Month names, abbreviations, and extra aliases (index 0 = January)
  const MONTH_NAMES = [
    "january", "february", "march", "april", "may", "june",
    "july", "august", "september", "october", "november", "december",
  ];
  // Primary 3-letter abbreviations
  const MONTH_ABBR = [
    "jan", "feb", "mar", "apr", "may", "jun",
    "jul", "aug", "sep", "oct", "nov", "dec",
  ];
  // Extra aliases (empty string = no extra alias for that month)
  const MONTH_EXTRA = [
    "", "", "", "", "", "",
    "", "", "sept", "", "", "",
  ];

  const monthName = MONTH_NAMES[month - 1];
  const monthAbbr = MONTH_ABBR[month - 1];
  const monthExtra = MONTH_EXTRA[month - 1];
  const ordinals = ["st", "nd", "rd", "th"];

  // Helper: test a regex against text (case-insensitive)
  function test(re: RegExp): boolean {
    return re.test(text);
  }

  // ISO form: 2027-02-05 — must not be part of a longer digit sequence
  if (test(new RegExp(`(?<![\\d])${escapeRe(isoDate)}(?![\\d])`, "i"))) return true;

  // Numeric slash forms with digit boundaries on both sides:
  //   2/5, 02/05, 2/5/2027, 02/05/2027
  const m = String(month);
  const mm = m.padStart(2, "0");
  const d = String(day);
  const dd = d.padStart(2, "0");
  const slashPatterns = [
    `(?<!\\d)${m}/${d}(?!\\d)`,
    `(?<!\\d)${mm}/${dd}(?!\\d)`,
    `(?<!\\d)${m}/${d}/${year}(?!\\d)`,
    `(?<!\\d)${mm}/${dd}/${year}(?!\\d)`,
  ];
  for (const pat of slashPatterns) {
    if (test(new RegExp(pat, "i"))) return true;
  }

  // Name/abbreviation forms: "Feb 5", "February 5th", "Sept 6", etc.
  // The day must not be followed by another digit (e.g. "Feb 1" ≠ "Feb 11")
  const prefixes = [monthName, monthAbbr, ...(monthExtra ? [monthExtra] : [])];
  for (const prefix of prefixes) {
    // "Feb 5", "Feb. 5", or "Feb 5th/st/nd/rd" — optional period after abbrev, then space
    const ordinalGroup = `(?:${ordinals.join("|")})?`;
    const pat = `(?<![a-z])${escapeRe(prefix)}\\.?\\s+${d}${ordinalGroup}(?!\\d)`;
    if (test(new RegExp(pat, "i"))) return true;
  }

  return false;
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * For each item whose due_date is not null: if that date is NOT found in
 * `syllabusText`, clear it and mark needs_review = true with an explanatory note.
 */
export function applyDateCheck(
  items: ExtractedDeadline[],
  syllabusText: string
): CheckedDeadline[] {
  return items.map((item, index) => {
    const base: CheckedDeadline = {
      ...item,
      id: `item-${index}`,
      needs_review: false,
      source: "syllabus",
    };

    if (base.due_date !== null && !dateAppearsInText(base.due_date, syllabusText)) {
      const invented = base.due_date;
      base.due_date = null;
      base.needs_review = true;
      const aiNote = `AI suggested ${invented}, but it's not in the syllabus - please check.`;
      base.note = base.note ? `${base.note} ${aiNote}` : aiNote;
    }

    return base;
  });
}
