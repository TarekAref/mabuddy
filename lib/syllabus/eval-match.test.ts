import { describe, it } from "node:test";
import assert from "node:assert/strict";

// Tests for the eval script's title matching helpers.
// We re-implement the helpers here identically so the tests run without
// hitting the network (processSyllabus calls Granite).

function normaliseTitle(t: string): string {
  return t.toLowerCase().replace(/\s+/g, " ").trim();
}

function titleWords(t: string): string[] {
  return normaliseTitle(t).match(/\d+|[a-z]+/g) ?? [];
}

function titlesOverlap(a: string, b: string): boolean {
  const wa = titleWords(a);
  const wb = titleWords(b);
  if (wa.length === 0 || wb.length === 0) return false;
  const setA = new Set(wa);
  const setB = new Set(wb);
  const intersection = [...setA].filter((w) => setB.has(w)).length;
  const union = new Set([...wa, ...wb]).size;
  return intersection / union > 0.5;
}

describe("titlesOverlap (eval title matching)", () => {
  it('"Module 1" does NOT match "Module 11"', () => {
    assert.equal(titlesOverlap("Module 1", "Module 11"), false);
  });

  it('"Module 11" does NOT match "Module 1"', () => {
    assert.equal(titlesOverlap("Module 11", "Module 1"), false);
  });

  it('"Module 1" matches "NetAcad Module 1"', () => {
    assert.ok(titlesOverlap("Module 1", "NetAcad Module 1"));
  });

  it('"NetAcad Modules 8 to 10" matches "NetAcad Modules 8 to 10"', () => {
    assert.ok(titlesOverlap("NetAcad Modules 8 to 10", "NetAcad Modules 8 to 10"));
  });

  it('"Reading Quiz 1" does NOT match "Reading Quiz 11"', () => {
    assert.equal(titlesOverlap("Reading Quiz 1", "Reading Quiz 11"), false);
  });

  it('"Reading Quiz 2" matches "Reading Quiz 2"', () => {
    assert.ok(titlesOverlap("Reading Quiz 2", "Reading Quiz 2"));
  });

  it('"Final Exam" matches "NetAcad Final Exam"', () => {
    assert.ok(titlesOverlap("Final Exam", "NetAcad Final Exam"));
  });

  it("empty string returns false", () => {
    assert.equal(titlesOverlap("", "Module 1"), false);
  });

  it('"Midterm exam" matches "MIDTERM EXAM" (case-insensitive)', () => {
    assert.ok(titlesOverlap("Midterm exam", "MIDTERM EXAM"));
  });
});
