import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { questsFromDeadlines } from "./from-deadlines.ts";
import type { CheckedDeadline } from "../syllabus/types.ts";

function makeDeadline(overrides: Partial<CheckedDeadline> & { id: string }): CheckedDeadline {
  return {
    title: "Test Deadline",
    type: "assignment",
    due_date: "2027-04-15",
    week: null,
    weight_percent: null,
    note: null,
    needs_review: false,
    source: "syllabus",
    ...overrides,
  };
}

describe("questsFromDeadlines", () => {
  it("creates one quest per deadline", () => {
    const deadlines = [
      makeDeadline({ id: "d1", title: "Quiz 1" }),
      makeDeadline({ id: "d2", title: "Quiz 2", due_date: "2027-04-20" }),
    ];
    const quests = questsFromDeadlines(deadlines);
    assert.equal(quests.length, 2);
  });

  it("normal (non-boss) quest gets a single step 'Do: <title>'", () => {
    const deadlines = [makeDeadline({ id: "d1", title: "Lab Report", type: "assignment" })];
    const quests = questsFromDeadlines(deadlines);
    assert.equal(quests[0].steps.length, 1);
    assert.equal(quests[0].steps[0].title, "Do: Lab Report");
    assert.equal(quests[0].steps[0].minutes, 30);
    assert.equal(quests[0].is_boss, false);
  });

  it("boss quest (exam) gets multiple template steps", () => {
    const deadlines = [makeDeadline({ id: "d1", title: "Midterm Exam", type: "exam" })];
    const quests = questsFromDeadlines(deadlines);
    assert.ok(quests[0].is_boss);
    assert.ok(quests[0].steps.length >= 2);
  });

  it("boss quest (paper) gets multiple template steps", () => {
    const deadlines = [makeDeadline({ id: "d1", title: "Research Paper", type: "paper" })];
    const quests = questsFromDeadlines(deadlines);
    assert.ok(quests[0].is_boss);
    assert.ok(quests[0].steps.length >= 3);
  });

  it("items without due_date come last and title says 'needs a date'", () => {
    const deadlines = [
      makeDeadline({ id: "d1", title: "No Date Item", due_date: null }),
      makeDeadline({ id: "d2", title: "Has Date Item", due_date: "2027-03-01" }),
    ];
    const quests = questsFromDeadlines(deadlines);
    assert.equal(quests.length, 2);
    // Has-date item should come first
    assert.equal(quests[0].title, "Has Date Item");
    // No-date item should come last and have label
    assert.ok(quests[1].title.includes("needs a date"), `expected "needs a date" in title, got "${quests[1].title}"`);
    assert.equal(quests[1].due_date, null);
  });

  it("all steps start undone with no snooze", () => {
    const deadlines = [makeDeadline({ id: "d1", type: "paper" })];
    const quests = questsFromDeadlines(deadlines);
    for (const s of quests[0].steps) {
      assert.equal(s.done, false);
      assert.equal(s.skipped_until, null);
    }
  });

  it("quest id references the deadline id", () => {
    const deadlines = [makeDeadline({ id: "dl-42", title: "Assignment" })];
    const quests = questsFromDeadlines(deadlines);
    assert.ok(quests[0].id.includes("dl-42"));
    assert.equal(quests[0].deadlineId, "dl-42");
  });
});
