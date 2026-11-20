import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseModelOutput } from "./validate.ts";

describe("parseModelOutput", () => {
  it("extracts items from clean JSON array", () => {
    const input = JSON.stringify([
      { title: "Quiz 1", type: "quiz", due_date: "2026-09-01", week: null, weight_percent: 5, note: null },
    ]);
    const result = parseModelOutput(input);
    assert.equal(result.length, 1);
    assert.equal(result[0].title, "Quiz 1");
    assert.equal(result[0].type, "quiz");
    assert.equal(result[0].due_date, "2026-09-01");
  });

  it("strips extra words around the JSON array", () => {
    const input = `Here are the deadlines:\n[\n  {"title":"Exam 1","type":"exam","due_date":null,"week":3,"weight_percent":20,"note":null}\n]\nLet me know if you need more.`;
    const result = parseModelOutput(input);
    assert.equal(result.length, 1);
    assert.equal(result[0].title, "Exam 1");
    assert.equal(result[0].week, 3);
  });

  it("drops items without a title", () => {
    const input = JSON.stringify([
      { title: "", type: "quiz", due_date: null, week: 1, weight_percent: null, note: null },
      { type: "quiz", due_date: null, week: 2, weight_percent: null, note: null },
      { title: "Real Item", type: "assignment", due_date: null, week: 3, weight_percent: null, note: null },
    ]);
    const result = parseModelOutput(input);
    assert.equal(result.length, 1);
    assert.equal(result[0].title, "Real Item");
  });

  it("fixes unknown type to 'other'", () => {
    const input = JSON.stringify([
      { title: "Mystery Task", type: "unknown_type", due_date: null, week: null, weight_percent: null, note: null },
    ]);
    const result = parseModelOutput(input);
    assert.equal(result[0].type, "other");
  });

  it("rejects dates that are not real YYYY-MM-DD dates", () => {
    const input = JSON.stringify([
      { title: "Fake Date", type: "assignment", due_date: "not-a-date", week: null, weight_percent: null, note: null },
      { title: "Bad Month", type: "assignment", due_date: "2026-13-01", week: null, weight_percent: null, note: null },
      { title: "Good Date", type: "assignment", due_date: "2026-09-15", week: null, weight_percent: null, note: null },
    ]);
    const result = parseModelOutput(input);
    assert.equal(result[0].due_date, null);
    assert.equal(result[1].due_date, null);
    assert.equal(result[2].due_date, "2026-09-15");
  });

  it("rejects impossible dates like 2027-02-30", () => {
    const input = JSON.stringify([
      { title: "Impossible", type: "assignment", due_date: "2027-02-30", week: null, weight_percent: null, note: null },
      { title: "Also Impossible", type: "assignment", due_date: "2026-04-31", week: null, weight_percent: null, note: null },
    ]);
    const result = parseModelOutput(input);
    assert.equal(result[0].due_date, null);
    assert.equal(result[1].due_date, null);
  });

  it('accepts week as a numeric string "3"', () => {
    const input = JSON.stringify([
      { title: "Quiz", type: "quiz", due_date: null, week: "3", weight_percent: null, note: null },
    ]);
    const result = parseModelOutput(input);
    assert.equal(result[0].week, 3);
  });

  it("rejects week 0, negative, float, non-numeric string", () => {
    const input = JSON.stringify([
      { title: "Zero Week", type: "quiz", due_date: null, week: 0, weight_percent: null, note: null },
      { title: "Neg Week", type: "quiz", due_date: null, week: -1, weight_percent: null, note: null },
      { title: "Float Week", type: "quiz", due_date: null, week: 2.5, weight_percent: null, note: null },
      { title: "String Week", type: "quiz", due_date: null, week: "week3", weight_percent: null, note: null },
    ]);
    const result = parseModelOutput(input);
    assert.equal(result[0].week, null);
    assert.equal(result[1].week, null);
    assert.equal(result[2].week, null);
    assert.equal(result[3].week, null);
  });

  it("turns missing optional fields into null", () => {
    const input = JSON.stringify([{ title: "Minimal Item" }]);
    const result = parseModelOutput(input);
    assert.equal(result.length, 1);
    assert.equal(result[0].due_date, null);
    assert.equal(result[0].week, null);
    assert.equal(result[0].weight_percent, null);
    assert.equal(result[0].note, null);
  });

  it("returns empty array for invalid JSON", () => {
    assert.deepEqual(parseModelOutput("not json at all"), []);
    assert.deepEqual(parseModelOutput(""), []);
  });

  it('normalises "Exam" (capitalised) to type "exam"', () => {
    const input = JSON.stringify([
      { title: "Midterm", type: "Exam", due_date: null, week: 5, weight_percent: null, note: null },
    ]);
    const result = parseModelOutput(input);
    assert.equal(result[0].type, "exam");
  });
});
