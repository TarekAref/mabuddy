import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { splitNote } from "./notes.ts";
import { applyWindowCheck, runGuardrails } from "./process.ts";
import { applyDateCheck } from "./date-check.ts";
import { suggestEndYear } from "./input-check.ts";
import type { CheckedDeadline } from "./types.ts";

function item(over: Partial<CheckedDeadline>): CheckedDeadline {
  return { id: "item-0", title: "Lab 1", type: "lab", due_date: null, week: null, weight_percent: null, note: null, needs_review: false, source: "syllabus", ...over };
}

const RULE = { startDate: "2027-01-07", endDate: "2027-05-10", dueWeekday: 0, dueTime: "23:59" };

describe("splitNote", () => {
  it("handles empty notes and plain descriptions", () => {
    assert.deepEqual(splitNote(null), { description: null, warnings: [] });
    assert.deepEqual(splitNote("Submit on Blackboard."), { description: "Submit on Blackboard.", warnings: [] });
  });
});

describe("splitNote on real guardrail output", () => {
  it("window check: date removed", () => {
    const out = applyWindowCheck(item({ due_date: "2027-09-01", note: "Bring a cable." }), RULE.startDate, RULE.endDate);
    const s = splitNote(out.note);
    assert.equal(s.description, "Bring a cable.");
    assert.deepEqual(s.warnings, ["The AI's date was outside your course dates, so it was removed. Please add the right date."]);
  });

  it("window check: year set", () => {
    const out = applyWindowCheck(item({ due_date: "2026-02-10", note: "Chapter 2." }), RULE.startDate, RULE.endDate);
    assert.equal(out.due_date, "2027-02-10");
    assert.deepEqual(splitNote(out.note), { description: "Chapter 2.", warnings: ["Year set from your course dates."] });
  });

  it("date check + missing date through runGuardrails", () => {
    const [checked] = applyDateCheck(
      [{ title: "Quiz 1", type: "quiz", due_date: "2027-01-15", week: null, weight_percent: null, note: "Chapter 1." }],
      "Week 1: Quiz 1."
    );
    const { deadlines } = runGuardrails([checked], [], RULE);
    const s = splitNote(deadlines[0].note);
    assert.equal(s.description, "Chapter 1.");
    assert.deepEqual(s.warnings, [
      "AI suggested 2027-01-15, but it's not in the syllabus - please check.",
      "Needs a date - please check.",
    ]);
  });

  it("weekly rule: exact-dates conflict and week mismatch", () => {
    const items = [
      item({ id: "item-0", title: "Exam", type: "exam", due_date: "2027-03-01" }),
      item({ id: "item-1", title: "Lab 30", week: 30, note: "Lab report." }),
    ];
    const { deadlines } = runGuardrails(items, [], RULE);
    const weekly = deadlines.find((d) => d.id === "item-1")!;
    const s = splitNote(weekly.note);
    assert.equal(s.description, "Lab report.");
    assert.ok(s.warnings.length >= 1);
    for (const w of s.warnings) assert.ok(!w.includes("Lab report"), w);
    // Every guardrail phrase is recognised: nothing is left behind in the description.
    for (const d of deadlines) {
      const desc = splitNote(d.note).description ?? "";
      assert.ok(!/please check/.test(desc), desc);
    }
  });
});

describe("suggestEndYear", () => {
  it("fixes a year typo", () => {
    assert.equal(suggestEndYear("2027-01-07", "2026-05-10"), "2027-05-10");
    assert.equal(suggestEndYear("2027-01-07", "2024-05-10"), "2027-05-10");
  });
  it("returns null when the dates are already fine", () => {
    assert.equal(suggestEndYear("2027-01-07", "2027-05-10"), null);
  });
  it("returns null when no year fixes it", () => {
    assert.equal(suggestEndYear("", "2027-05-10"), null);
    assert.equal(suggestEndYear("2028-03-01", "2027-02-29"), null);
  });
  it("moves to the next year when the same year is still before the start", () => {
    assert.equal(suggestEndYear("2027-08-20", "2027-05-10"), "2028-05-10");
  });
});
