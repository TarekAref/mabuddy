import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  courseWeeks,
  weekToDueDate,
  applyWeeklyRule,
  checkWeekMismatch,
  type WeeklyRule,
} from "./weeks.ts";
import type { CheckedDeadline } from "./types.ts";

// NET-125 course: start 2026-08-17 (Monday), end 2026-12-16, Sunday due day
const NET125_START = "2026-08-17";
const NET125_END = "2026-12-16";
const SUNDAY = 0;

describe("courseWeeks", () => {
  it("NET-125: 121 days → 17 weeks", () => {
    assert.equal(courseWeeks(NET125_START, NET125_END), 17);
  });

  it("exactly 7 days → 1 week", () => {
    assert.equal(courseWeeks("2026-01-01", "2026-01-08"), 1);
  });
});

describe("weekToDueDate", () => {
  it("week 1 → 2026-08-23 (first Sunday on or after Mon 2026-08-17)", () => {
    assert.equal(weekToDueDate(1, NET125_START, SUNDAY), "2026-08-23");
  });

  it("week 2 → 2026-08-30", () => {
    assert.equal(weekToDueDate(2, NET125_START, SUNDAY), "2026-08-30");
  });

  it("week 3 → 2026-09-06", () => {
    assert.equal(weekToDueDate(3, NET125_START, SUNDAY), "2026-09-06");
  });

  it("week 1 when start is already on the due weekday", () => {
    // 2026-08-23 is a Sunday (weekday 0); week 1 due Sunday should be 2026-08-23
    assert.equal(weekToDueDate(1, "2026-08-23", SUNDAY), "2026-08-23");
  });
});

describe("applyWeeklyRule", () => {
  const rule: WeeklyRule = {
    startDate: NET125_START,
    endDate: NET125_END,
    dueWeekday: SUNDAY,
    dueTime: "23:59",
  };

  it("fills due_date for items with week but no date", () => {
    const items: CheckedDeadline[] = [
      {
        id: "0",
        title: "Quiz 1",
        type: "quiz",
        due_date: null,
        week: 1,
        weight_percent: 5,
        note: null,
        needs_review: false,
        source: "syllabus",
      },
    ];
    const result = applyWeeklyRule(items, rule);
    assert.equal(result[0].due_date, "2026-08-23");
    assert.equal(result[0].source, "weekly-rule");
  });

  it("does not overwrite an existing due_date", () => {
    const items: CheckedDeadline[] = [
      {
        id: "1",
        title: "Exam",
        type: "exam",
        due_date: "2026-10-01",
        week: 7,
        weight_percent: 20,
        note: null,
        needs_review: false,
        source: "syllabus",
      },
    ];
    const result = applyWeeklyRule(items, rule);
    assert.equal(result[0].due_date, "2026-10-01");
    assert.equal(result[0].source, "syllabus");
  });

  it("skips items with no week", () => {
    const items: CheckedDeadline[] = [
      {
        id: "2",
        title: "Paper",
        type: "paper",
        due_date: null,
        week: null,
        weight_percent: null,
        note: null,
        needs_review: false,
        source: "syllabus",
      },
    ];
    const result = applyWeeklyRule(items, rule);
    assert.equal(result[0].due_date, null);
  });
});

describe("checkWeekMismatch", () => {
  function makeItem(week: number): CheckedDeadline {
    return {
      id: `${week}`,
      title: "X",
      type: "other",
      due_date: null,
      week,
      weight_percent: null,
      note: null,
      needs_review: false,
      source: "syllabus",
    };
  }

  it("NET-125: highest week 8, course 17 → warning (8 vs 17, diff > 2)", () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8].map(makeItem);
    const warning = checkWeekMismatch(items, NET125_START, NET125_END);
    assert.ok(warning !== null);
    assert.ok(warning?.includes("8") && warning?.includes("17"));
  });

  it("no warning when highest week equals courseWeeks", () => {
    const items = Array.from({ length: 17 }, (_, i) => makeItem(i + 1));
    assert.equal(checkWeekMismatch(items, NET125_START, NET125_END), null);
  });

  it("no warning when diff is within tolerance (highest 15, total 17)", () => {
    const items = Array.from({ length: 15 }, (_, i) => makeItem(i + 1));
    assert.equal(checkWeekMismatch(items, NET125_START, NET125_END), null);
  });

  it("warning when highest week is 1 above courseWeeks", () => {
    const items = Array.from({ length: 18 }, (_, i) => makeItem(i + 1));
    const warning = checkWeekMismatch(items, NET125_START, NET125_END);
    assert.ok(warning !== null);
  });

  it("returns null when no items have a week", () => {
    const items: CheckedDeadline[] = [
      {
        id: "0",
        title: "Paper",
        type: "paper",
        due_date: "2026-10-01",
        week: null,
        weight_percent: null,
        note: null,
        needs_review: false,
        source: "syllabus",
      },
    ];
    assert.equal(checkWeekMismatch(items, NET125_START, NET125_END), null);
  });
});
