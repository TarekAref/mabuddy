import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { dateAppearsInText, applyDateCheck } from "./date-check.ts";
import type { ExtractedDeadline } from "./types.ts";

describe("dateAppearsInText", () => {
  it('finds ISO form "2026-09-10"', () => {
    assert.ok(dateAppearsInText("2026-09-10", "Due: 2026-09-10 by midnight."));
  });

  it('finds "Feb 5"', () => {
    assert.ok(dateAppearsInText("2027-02-05", "Assignment due Feb 5 at 11:59 PM."));
  });

  it('finds "February 5th"', () => {
    assert.ok(dateAppearsInText("2027-02-05", "Exam on February 5th, please study."));
  });

  it('finds "2/5"', () => {
    assert.ok(dateAppearsInText("2027-02-05", "submit by 2/5"));
  });

  it('finds "02/05/2027"', () => {
    assert.ok(dateAppearsInText("2027-02-05", "Due 02/05/2027"));
  });

  it("is case-insensitive for month names", () => {
    assert.ok(dateAppearsInText("2026-09-10", "SEPTEMBER 10 deadline"));
  });

  it("returns false when date is not in text", () => {
    assert.equal(
      dateAppearsInText("2026-09-10", "Homework due on a future date."),
      false
    );
  });

  it("invented date 2026-09-10 not found in simple syllabus text", () => {
    const syllabusText = "Week 1: Intro. Week 2: Chapter 2. Week 3: Quiz on chapter 3.";
    assert.equal(dateAppearsInText("2026-09-10", syllabusText), false);
  });

  // No partial-number matches
  it('Feb 1 does NOT match "Feb 11"', () => {
    assert.equal(dateAppearsInText("2027-02-01", "Assignment due Feb 11."), false);
  });

  it('Feb 1 does NOT match "February 15th"', () => {
    assert.equal(dateAppearsInText("2027-02-01", "Exam on February 15th."), false);
  });

  it('2/5 does NOT match "12/5"', () => {
    assert.equal(dateAppearsInText("2027-02-05", "submit by 12/5"), false);
  });

  it('accepts "Sept" as September', () => {
    assert.ok(dateAppearsInText("2026-09-06", "Quiz due Sept 6 by midnight."));
  });

  it('accepts "Feb." with a period after the abbreviation', () => {
    assert.ok(dateAppearsInText("2027-02-05", "Assignment due Feb. 5 at noon."));
  });
});

describe("applyDateCheck", () => {
  it("clears an AI-invented date not found in syllabus text", () => {
    const items: ExtractedDeadline[] = [
      { title: "Quiz 1", type: "quiz", due_date: "2026-09-10", week: 3, weight_percent: 5, note: null },
    ];
    const text = "Week 3: Quiz on chapter 3.";
    const result = applyDateCheck(items, text);
    assert.equal(result[0].due_date, null);
    assert.equal(result[0].needs_review, true);
    assert.ok(result[0].note?.includes("2026-09-10"));
    assert.ok(result[0].note?.includes("not in the syllabus"));
  });

  it("keeps a date that IS found in syllabus text", () => {
    const items: ExtractedDeadline[] = [
      { title: "Midterm", type: "exam", due_date: "2026-10-05", week: null, weight_percent: 25, note: null },
    ];
    const text = "Midterm exam on 2026-10-05.";
    const result = applyDateCheck(items, text);
    assert.equal(result[0].due_date, "2026-10-05");
    assert.equal(result[0].needs_review, false);
  });

  it("assigns unique ids to each item", () => {
    const items: ExtractedDeadline[] = [
      { title: "A", type: "quiz", due_date: null, week: 1, weight_percent: null, note: null },
      { title: "B", type: "exam", due_date: null, week: 2, weight_percent: null, note: null },
    ];
    const result = applyDateCheck(items, "");
    assert.notEqual(result[0].id, result[1].id);
  });

  it("sets source to 'syllabus' by default", () => {
    const items: ExtractedDeadline[] = [
      { title: "Lab", type: "lab", due_date: null, week: 1, weight_percent: null, note: null },
    ];
    const result = applyDateCheck(items, "");
    assert.equal(result[0].source, "syllabus");
  });
});
