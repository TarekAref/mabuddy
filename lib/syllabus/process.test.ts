import { describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { applyDateCheck } from "./date-check.ts";
import { flagWeekMismatch } from "./process.ts";
import type { ExtractedDeadline } from "./types.ts";

// --- Item 3: date-check appends to existing note ---

describe("applyDateCheck: note preservation", () => {
  it("appends AI-note to an existing note instead of replacing it", () => {
    const items: ExtractedDeadline[] = [
      {
        title: "Course Entry Quiz",
        type: "quiz",
        due_date: "2026-01-15",
        week: null,
        weight_percent: null,
        note: "by the 10% mark",
      },
    ];
    const text = "Week 1: Course Entry Quiz."; // date NOT in text
    const result = applyDateCheck(items, text);
    assert.equal(result[0].due_date, null);
    assert.equal(result[0].needs_review, true);
    // Must keep the original note AND add the AI note
    assert.ok(result[0].note?.includes("by the 10% mark"), "original note preserved");
    assert.ok(result[0].note?.includes("not in the syllabus"), "AI note appended");
  });

  it("sets the AI-note as the full note when there was no prior note", () => {
    const items: ExtractedDeadline[] = [
      {
        title: "Quiz 2",
        type: "quiz",
        due_date: "2026-09-10",
        week: null,
        weight_percent: null,
        note: null,
      },
    ];
    const text = "Week 2: Quiz on chapter 2.";
    const result = applyDateCheck(items, text);
    assert.ok(result[0].note?.startsWith("AI suggested"));
    assert.ok(result[0].note?.includes("not in the syllabus"));
  });
});

// --- Items 1 & 2: window-check and no-date fallback ---
// We test these via the exported helpers by importing process.ts functions
// directly — but processSyllabus calls askGranite (network), so we test the
// pure logic by extracting/replicating the helper functions here.

function parseLocal(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function toIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const da = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${da}`;
}

import type { CheckedDeadline } from "./types.ts";

function applyWindowCheck(
  item: CheckedDeadline,
  startDate: string,
  endDate: string
): CheckedDeadline {
  if (item.due_date === null) return item;

  const windowStart = parseLocal(startDate);
  const windowEnd = parseLocal(endDate);
  windowStart.setDate(windowStart.getDate() - 14);
  windowEnd.setDate(windowEnd.getDate() + 14);

  const dateVal = parseLocal(item.due_date);
  if (dateVal >= windowStart && dateVal <= windowEnd) return item;

  const [, mmStr, ddStr] = item.due_date.split("-");
  const mm = parseInt(mmStr, 10);
  const dd = parseInt(ddStr, 10);

  const startYear = parseLocal(startDate).getFullYear();
  const endYear = parseLocal(endDate).getFullYear();

  let shiftedDate: string | null = null;
  for (let y = startYear - 1; y <= endYear + 1; y++) {
    const candidate = new Date(y, mm - 1, dd);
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

  return {
    ...item,
    due_date: null,
    needs_review: true,
    note: item.note
      ? `${item.note} Date outside course window - please check.`
      : "Date outside course window - please check.",
  };
}

function makeItem(overrides: Partial<CheckedDeadline> = {}): CheckedDeadline {
  return {
    id: "test-0",
    title: "Test Item",
    type: "quiz",
    due_date: null,
    week: null,
    weight_percent: null,
    note: null,
    needs_review: false,
    source: "syllabus",
    ...overrides,
  };
}

describe("applyWindowCheck (item 1)", () => {
  // Spring 2027: 2027-01-18 to 2027-05-14
  const START = "2027-01-18";
  const END = "2027-05-14";

  it("leaves a date inside the window unchanged", () => {
    const item = makeItem({ due_date: "2027-01-29" });
    const result = applyWindowCheck(item, START, END);
    assert.equal(result.due_date, "2027-01-29");
    assert.equal(result.note, null);
  });

  it("shifts 2026-01-29 to 2027-01-29 for a Spring 2027 course", () => {
    const item = makeItem({ due_date: "2026-01-29" });
    const result = applyWindowCheck(item, START, END);
    assert.equal(result.due_date, "2027-01-29");
    assert.ok(result.note?.includes("Year set from your course dates"));
  });

  it("appends year note to an existing note", () => {
    const item = makeItem({ due_date: "2026-01-29", note: "original note" });
    const result = applyWindowCheck(item, START, END);
    assert.equal(result.due_date, "2027-01-29");
    assert.ok(result.note?.includes("original note"));
    assert.ok(result.note?.includes("Year set from your course dates"));
  });

  it("clears a date with no valid year and marks needs_review", () => {
    // June 15 is outside any reasonable window for Spring 2027 (ends May 28)
    // and also not shiftable within window
    const item = makeItem({ due_date: "2020-06-15" }); // way outside any year
    // Use a narrow window: Jan 18 - May 14 → window is Jan 4 to May 28
    // June 15 of 2026, 2027, 2028 all fall outside → should clear
    const result = applyWindowCheck(item, "2027-01-18", "2027-05-14");
    // June 15 2027 = 2027-06-15, which is > 2027-05-28 → outside window → cleared
    assert.equal(result.due_date, null);
    assert.equal(result.needs_review, true);
    assert.ok(result.note?.includes("outside course window"));
  });

  it("date within 14-day buffer before start is accepted", () => {
    // 2027-01-05 is 13 days before 2027-01-18 → inside window (windowStart = 2027-01-04)
    const item = makeItem({ due_date: "2027-01-05" });
    const result = applyWindowCheck(item, START, END);
    assert.equal(result.due_date, "2027-01-05");
  });

  it("null due_date is returned unchanged", () => {
    const item = makeItem({ due_date: null });
    const result = applyWindowCheck(item, START, END);
    assert.equal(result.due_date, null);
    assert.equal(result.needs_review, false);
  });
});

describe("no-date fallback (item 2)", () => {
  // Simulate the final step in processSyllabus: items with no due_date
  // should get needs_review=true and "Needs a date - please check." note.
  function applyNoDateFallback(items: CheckedDeadline[]): CheckedDeadline[] {
    return items.map((d) => {
      if (d.due_date !== null) return d;
      const dateNote = "Needs a date - please check.";
      if (d.note?.includes(dateNote)) return d;
      return {
        ...d,
        needs_review: true,
        note: d.note ? `${d.note} ${dateNote}` : dateNote,
      };
    });
  }

  it("sets needs_review and note on item without due_date", () => {
    const items = [makeItem({ due_date: null })];
    const result = applyNoDateFallback(items);
    assert.equal(result[0].needs_review, true);
    assert.ok(result[0].note?.includes("Needs a date - please check."));
  });

  it("does not modify items that already have a due_date", () => {
    const items = [makeItem({ due_date: "2027-02-05" })];
    const result = applyNoDateFallback(items);
    assert.equal(result[0].needs_review, false);
    assert.equal(result[0].note, null);
  });

  it("appends to existing note", () => {
    const items = [makeItem({ due_date: null, note: "by the 10% mark", needs_review: true })];
    const result = applyNoDateFallback(items);
    assert.ok(result[0].note?.includes("by the 10% mark"));
    assert.ok(result[0].note?.includes("Needs a date - please check."));
  });

  it("does not duplicate the note if already present", () => {
    const items = [
      makeItem({ due_date: null, note: "Needs a date - please check.", needs_review: true }),
    ];
    const result = applyNoDateFallback(items);
    // Should not duplicate
    const count = (result[0].note?.match(/Needs a date/g) ?? []).length;
    assert.equal(count, 1);
  });
});

// --- Item 4: weekly-rule items are needs_review when syllabus has exact dates ---

describe("hasSyllabusDate guard (weekly-rule needs_review)", () => {
  // Replicate the guard logic from processSyllabus without calling the network.
  function applyHasSyllabusDateGuard(items: CheckedDeadline[]): CheckedDeadline[] {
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

  it("marks weekly-rule items needs_review when a syllabus item has an exact date", () => {
    const items: CheckedDeadline[] = [
      makeItem({ source: "syllabus", due_date: "2027-04-21", title: "Group presentation (day 1)" }),
      makeItem({ source: "weekly-rule", due_date: "2027-04-25", title: "Group presentations", needs_review: false }),
    ];
    const result = applyHasSyllabusDateGuard(items);
    const weeklyItem = result.find((d) => d.source === "weekly-rule")!;
    assert.equal(weeklyItem.needs_review, true);
    assert.ok(weeklyItem.note?.includes("Date from your weekly rule"));
    assert.ok(weeklyItem.note?.includes("exact dates, please check"));
  });

  it("does NOT mark needs_review when no syllabus item has an exact date", () => {
    const items: CheckedDeadline[] = [
      makeItem({ source: "syllabus", due_date: null, title: "Some item" }),
      makeItem({ source: "weekly-rule", due_date: "2027-04-25", title: "Weekly item", needs_review: false }),
    ];
    const result = applyHasSyllabusDateGuard(items);
    const weeklyItem = result.find((d) => d.source === "weekly-rule")!;
    assert.equal(weeklyItem.needs_review, false);
  });

  it("preserves existing note when adding the review note", () => {
    const items: CheckedDeadline[] = [
      makeItem({ source: "syllabus", due_date: "2027-02-05", title: "Quiz" }),
      makeItem({ source: "weekly-rule", due_date: "2027-02-08", title: "HW", note: "original", needs_review: false }),
    ];
    const result = applyHasSyllabusDateGuard(items);
    const weeklyItem = result.find((d) => d.source === "weekly-rule")!;
    assert.ok(weeklyItem.note?.includes("original"));
    assert.ok(weeklyItem.note?.includes("Date from your weekly rule"));
  });

  it("does not double-flag already needs_review weekly-rule items", () => {
    const items: CheckedDeadline[] = [
      makeItem({ source: "syllabus", due_date: "2027-02-05", title: "Quiz" }),
      makeItem({ source: "weekly-rule", due_date: "2027-02-08", title: "HW", needs_review: true, note: "already flagged" }),
    ];
    const result = applyHasSyllabusDateGuard(items);
    const weeklyItem = result.find((d) => d.source === "weekly-rule")!;
    // needs_review stays true, but the new note is NOT appended again
    assert.equal(weeklyItem.note, "already flagged");
  });
});

// --- Mismatch note test ---

describe("mismatch note on weekly-rule items", () => {
  it("weekly-rule items get the mismatch note", () => {
    const items: CheckedDeadline[] = [
      makeItem({ source: "weekly-rule", due_date: "2027-02-07", title: "Module 1" }),
    ];
    const result = flagWeekMismatch(items);
    assert.equal(result[0].needs_review, true);
    assert.ok(result[0].note?.includes("doesn't match your course dates"), `got: ${result[0].note}`);
  });

  it("non-weekly-rule items are not changed", () => {
    const items: CheckedDeadline[] = [
      makeItem({ source: "syllabus", due_date: "2027-02-05", title: "Quiz" }),
    ];
    const result = flagWeekMismatch(items);
    assert.equal(result[0].needs_review, false);
    assert.equal(result[0].note, null);
  });

  it("note is not duplicated if already present", () => {
    const mismatchNote =
      "Date from your weekly rule - the number of weeks in your syllabus doesn't match your course dates, please check.";
    const items: CheckedDeadline[] = [
      makeItem({ source: "weekly-rule", due_date: "2027-02-07", title: "HW", note: mismatchNote }),
    ];
    const result = flagWeekMismatch(items);
    const count = (result[0].note?.match(/doesn't match your course dates/g) ?? []).length;
    assert.equal(count, 1);
  });

  it("existing note is preserved and mismatch note appended", () => {
    const items: CheckedDeadline[] = [
      makeItem({ source: "weekly-rule", due_date: "2027-02-07", title: "HW", note: "prior note" }),
    ];
    const result = flagWeekMismatch(items);
    assert.ok(result[0].note?.includes("prior note"), "original note preserved");
    assert.ok(result[0].note?.includes("doesn't match your course dates"), "mismatch note appended");
  });
});
