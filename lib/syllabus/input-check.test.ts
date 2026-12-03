import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { checkSyllabusInput } from "./input-check.ts";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Load real eval syllabi (they should pass).
const NET125 = readFileSync(
  join(__dirname, "../../docs/evals/net125-syllabus.txt"),
  "utf8"
);
const PSYC101 = readFileSync(
  join(__dirname, "../../docs/evals/psyc101-syllabus.txt"),
  "utf8"
);

const VALID_DATES = { startDate: "2026-08-17", endDate: "2026-12-16" };

// A short but realistic-looking syllabus (pad to >200 chars just for
// rule-3 / rule-4 tests that need a valid rule-1 pass).
function padTo200(s: string): string {
  // Repeat the base until we clear 200 chars.
  let out = s;
  while (out.length < 200) out += " ";
  return out;
}

// 300+ char recipe — no syllabus keywords or dates.
const RECIPE =
  "Chocolate chip cookies: preheat oven to 375 degrees. " +
  "Combine two cups of flour, one teaspoon baking soda, and one teaspoon salt. " +
  "In another bowl beat butter with granulated sugar and brown sugar until creamy. " +
  "Add eggs one at a time then vanilla extract. " +
  "Gradually blend in flour mixture then stir in chocolate chips. " +
  "Drop rounded tablespoons onto ungreased baking sheets. " +
  "Bake nine to eleven minutes or until golden brown. Cool on baking sheet two minutes.";

// 300+ char news paragraph — no syllabus keywords or dates.
// (Avoids: week, due, exam, quiz, assignment, midterm, final, lab, project,
//  paper, module, chapter, schedule, syllabus — and any date pattern.)
const NEWS =
  "City council voted Tuesday to approve a new downtown park renovation. " +
  "The renovation will cost approximately two million dollars and is expected to be completed " +
  "within eighteen months. Residents expressed strong support during the public comment " +
  "portion of the meeting, with many citing the need for more green space in the urban core. " +
  "Construction crews will begin clearing the site in the spring season.";

describe("checkSyllabusInput", () => {
  // ── Rule 1: too short ────────────────────────────────────────────────────────
  it("rule 1 fires for text shorter than 200 chars", () => {
    const msg = checkSyllabusInput({ text: "Week 1: Quiz", ...VALID_DATES });
    assert.ok(msg?.includes("too short"), `got: ${msg}`);
  });

  it("rule 1 fires when trimmed text is exactly 199 chars", () => {
    const text = "a".repeat(199);
    const msg = checkSyllabusInput({ text, ...VALID_DATES });
    assert.ok(msg?.includes("too short"), `got: ${msg}`);
  });

  // ── Rule 2: too long ─────────────────────────────────────────────────────────
  it("rule 2 fires for text longer than 40,000 chars", () => {
    // Start with a valid-looking block so we clear rule 1 and 3
    const base = "Week 1: Assignment due Feb 5. ".repeat(50); // ~1500 chars
    const text = base.repeat(30); // ~45,000 chars
    const msg = checkSyllabusInput({ text, ...VALID_DATES });
    assert.ok(msg?.includes("very long"), `got: ${msg}`);
  });

  // ── Rule 3: no deadline signal ───────────────────────────────────────────────
  it("rule 3 fires for a recipe (300+ chars, no keywords or dates)", () => {
    assert.ok(RECIPE.length > 300, "recipe fixture must be 300+ chars");
    const msg = checkSyllabusInput({ text: RECIPE, ...VALID_DATES });
    assert.ok(msg?.includes("doesn't look like a syllabus"), `got: ${msg}`);
  });

  it("rule 3 fires for a news paragraph (300+ chars, no keywords or dates)", () => {
    assert.ok(NEWS.length > 300, "news fixture must be 300+ chars");
    const msg = checkSyllabusInput({ text: NEWS, ...VALID_DATES });
    assert.ok(msg?.includes("doesn't look like a syllabus"), `got: ${msg}`);
  });

  it("rule 3 passes when text contains keyword 'week'", () => {
    const text = padTo200("Week 3: Assignment.").padEnd(200, " ");
    // If this passes rule 3, any error must NOT be rule-3 message.
    const msg = checkSyllabusInput({ text, ...VALID_DATES });
    assert.ok(
      msg === null || !msg.includes("doesn't look like"),
      `should not fire rule 3; got: ${msg}`
    );
  });

  it("rule 3 passes when text contains a date like 'Feb 5'", () => {
    // 200 chars of text with no keywords but containing a date pattern.
    const text = ("Read the material carefully and remember that the submission deadline is Feb 5 " +
      "in the afternoon. You must submit through the online portal and confirm receipt. ").padEnd(
      200,
      " "
    );
    const msg = checkSyllabusInput({ text, ...VALID_DATES });
    assert.ok(
      msg === null || !msg.includes("doesn't look like"),
      `should not fire rule 3; got: ${msg}`
    );
  });

  // Whole-word check: "labor" must NOT trigger rule-3 pass via "lab"
  it("'labor' does not count as keyword 'lab' (whole-word check)", () => {
    // Build a 300+ char text with only "labor" (no syllabus keywords, no date).
    const text = ("The labor movement of the early twentieth century fundamentally changed " +
      "the relationship between employers and their workers across the industrialized world. " +
      "Labor unions advocated tirelessly for safer conditions and fair wages in a time when " +
      "such rights were far from guaranteed for most ordinary working people everywhere.").padEnd(
      300,
      " "
    );
    const msg = checkSyllabusInput({ text, ...VALID_DATES });
    assert.ok(msg?.includes("doesn't look like"), `got: ${msg}`);
  });

  // ── Rule 4: dates out of order ───────────────────────────────────────────────
  it("rule 4 fires when endDate equals startDate", () => {
    const msg = checkSyllabusInput({
      text: NET125,
      startDate: "2026-08-17",
      endDate: "2026-08-17",
    });
    assert.ok(msg?.includes("end date must be after"), `got: ${msg}`);
  });

  it("rule 4 fires when endDate is before startDate", () => {
    const msg = checkSyllabusInput({
      text: NET125,
      startDate: "2026-12-16",
      endDate: "2026-08-17",
    });
    assert.ok(msg?.includes("end date must be after"), `got: ${msg}`);
  });

  // ── Eval syllabi pass ────────────────────────────────────────────────────────
  it("NET-125 syllabus passes all checks", () => {
    const msg = checkSyllabusInput({ text: NET125, ...VALID_DATES });
    assert.equal(msg, null, `expected null but got: ${msg}`);
  });

  it("PSYC-101 syllabus passes all checks", () => {
    const msg = checkSyllabusInput({
      text: PSYC101,
      startDate: "2027-01-19",
      endDate: "2027-05-10",
    });
    assert.equal(msg, null, `expected null but got: ${msg}`);
  });
});
