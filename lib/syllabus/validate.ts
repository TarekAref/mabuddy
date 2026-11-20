import type { DeadlineType, ExtractedDeadline } from "./types.ts";

const VALID_TYPES = new Set<string>([
  "quiz",
  "exam",
  "assignment",
  "lab",
  "paper",
  "project",
  "presentation",
  "other",
]);

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isRealDate(s: string): boolean {
  if (!ISO_DATE_RE.test(s)) return false;
  // Parse in local calendar; round-trip rejects impossible dates like 2027-02-30
  const [y, mo, da] = s.split("-").map(Number);
  const d = new Date(y, mo - 1, da);
  return d.getFullYear() === y && d.getMonth() === mo - 1 && d.getDate() === da;
}

/** Accept a positive integer week from number or numeric string; anything else → null. */
function parseWeek(raw: unknown): number | null {
  let n: number;
  if (typeof raw === "number") {
    n = raw;
  } else if (typeof raw === "string" && raw.trim() !== "") {
    n = Number(raw);
  } else {
    return null;
  }
  if (!Number.isFinite(n) || !Number.isInteger(n) || n < 1) return null;
  return n;
}

function normaliseType(raw: unknown): DeadlineType {
  if (typeof raw === "string" && VALID_TYPES.has(raw.toLowerCase())) {
    return raw.toLowerCase() as DeadlineType;
  }
  return "other";
}

/** Pull the JSON array out of the model reply, validate and normalise items. */
export function parseModelOutput(text: string): ExtractedDeadline[] {
  // Find the first '[' and the last ']'
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");
  if (start === -1 || end === -1 || end <= start) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(text.slice(start, end + 1));
  } catch {
    return [];
  }

  if (!Array.isArray(parsed)) return [];

  const results: ExtractedDeadline[] = [];
  for (const item of parsed) {
    if (typeof item !== "object" || item === null) continue;
    const obj = item as Record<string, unknown>;

    // Drop items without a title
    if (typeof obj.title !== "string" || obj.title.trim() === "") continue;

    const due_date_raw = obj.due_date;
    const due_date =
      typeof due_date_raw === "string" && isRealDate(due_date_raw)
        ? due_date_raw
        : null;

    const week_raw = obj.week;
    const week = parseWeek(week_raw);

    const weight_raw = obj.weight_percent;
    const weight_percent =
      typeof weight_raw === "number" && Number.isFinite(weight_raw)
        ? weight_raw
        : null;

    const note =
      typeof obj.note === "string" && obj.note.trim() !== ""
        ? obj.note.trim()
        : null;

    results.push({
      title: obj.title.trim(),
      type: normaliseType(obj.type),
      due_date,
      week: week as number | null,
      weight_percent,
      note,
    });
  }
  return results;
}
