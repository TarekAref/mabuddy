import { readFileSync } from "node:fs";
import { join } from "node:path";
import { askGranite } from "../granite.ts";
import { parseModelOutput } from "./validate.ts";
import { applyDateCheck } from "./date-check.ts";
import type { CheckedDeadline } from "./types.ts";

/** JSON Schema for a single ExtractedDeadline — passed to Ollama as `format`. */
const DEADLINE_SCHEMA = {
  type: "array",
  items: {
    type: "object",
    properties: {
      title: { type: "string" },
      type: {
        type: "string",
        enum: [
          "quiz",
          "exam",
          "assignment",
          "lab",
          "paper",
          "project",
          "presentation",
          "other",
        ],
      },
      due_date: { type: ["string", "null"] },
      week: { type: ["integer", "null"] },
      weight_percent: { type: ["number", "null"] },
      note: { type: ["string", "null"] },
    },
    required: ["title", "type", "due_date", "week", "weight_percent", "note"],
  },
};

function loadPrompt(syllabusText: string, year: number): string {
  // __dirname-equivalent for ESM: resolve relative to this file's location via cwd
  const promptPath = join(process.cwd(), "docs", "prompts", "extract-deadlines.md");
  let raw: string;
  try {
    raw = readFileSync(promptPath, "utf8");
  } catch {
    throw new Error(`Could not load prompt at ${promptPath}`);
  }

  // Strip the HTML comment block at the top (<!-- … -->)
  const withoutComment = raw.replace(/^<!--[\s\S]*?-->\n?/, "");

  // Use a replacer function so a "$" in the replacement text
  // doesn't trigger special String.replace patterns.
  return withoutComment
    .replace("{{YEAR}}", () => String(year))
    .replace("{{SYLLABUS}}", () => syllabusText);
}

export interface ExtractResult {
  deadlines: CheckedDeadline[];
  warnings: string[];
}

/**
 * Calls Granite to extract deadlines from `syllabusText`, then runs
 * parseModelOutput → applyDateCheck. Returns items + warnings.
 *
 * @param year — The year to use for undated items (defaults to current year).
 */
export async function extractDeadlines(
  syllabusText: string,
  year?: number
): Promise<ExtractResult> {
  const resolvedYear = year ?? new Date().getFullYear();
  const prompt = loadPrompt(syllabusText, resolvedYear);

  const raw = await askGranite(prompt, { jsonSchema: DEADLINE_SCHEMA });

  const extracted = parseModelOutput(raw);
  const deadlines = applyDateCheck(extracted, syllabusText);

  const warnings: string[] = [];
  const invented = deadlines.filter(
    (d) => d.needs_review && d.note?.includes("not in the syllabus")
  );
  if (invented.length > 0) {
    warnings.push(
      `${invented.length} date(s) suggested by AI were not found in the syllabus and have been cleared.`
    );
  }

  return { deadlines, warnings };
}
