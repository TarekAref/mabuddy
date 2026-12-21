/**
 * Split a deadline note into the syllabus description and the guardrail
 * warnings that lib/syllabus/process.ts and date-check.ts append to it.
 * The guardrails join everything into one string; the UI shows each part
 * on its own line. Pure function — no AI, no network.
 *
 * The phrases below must match the guardrails' text. notes.test.ts runs the
 * real guardrail output through splitNote, so a change there fails a test.
 */

interface WarningPattern {
  re: RegExp;
  /** Text shown to the student; the matched text itself when omitted. */
  label?: string;
}

const PATTERNS: WarningPattern[] = [
  {
    re: /Date outside course window - please check\./g,
    label: "The AI's date was outside your course dates, so it was removed. Please add the right date.",
  },
  { re: /AI suggested \d{4}-\d{2}-\d{2}, but it's not in the syllabus - please check\./g },
  { re: /Needs a date - please check\./g },
  {
    re: /Date from your weekly rule - the number of weeks in your syllabus doesn't match your course dates, please check\./g,
  },
  { re: /Date from your weekly rule - this syllabus also lists exact dates, please check\./g },
  { re: /Year set from your course dates\.?/g, label: "Year set from your course dates." },
];

export interface SplitNote {
  /** What the syllabus said about the item, or null. */
  description: string | null;
  /** Guardrail warnings in the order they appear in the note. */
  warnings: string[];
}

export function splitNote(note: string | null): SplitNote {
  if (!note) return { description: null, warnings: [] };
  const found: { at: number; text: string }[] = [];
  let rest = note;
  for (const { re, label } of PATTERNS) {
    for (const m of note.matchAll(re)) {
      found.push({ at: m.index ?? 0, text: label ?? m[0] });
    }
    rest = rest.replace(re, " ");
  }
  found.sort((a, b) => a.at - b.at);
  const description = rest.replace(/\s+/g, " ").trim();
  return { description: description || null, warnings: found.map((f) => f.text) };
}
