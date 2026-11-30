import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { chooseNextStep } from "./next-step.ts";
import type { Quest, Step } from "./types.ts";

function makeStep(overrides: Partial<Step> & { id: string }): Step {
  return {
    title: "Do something",
    minutes: 30,
    done: false,
    skipped_until: null,
    ...overrides,
  };
}

function makeQuest(overrides: Partial<Quest> & { id: string; steps: Step[] }): Quest {
  return {
    deadlineId: `dl-${overrides.id}`,
    title: "Test Quest",
    type: "assignment",
    due_date: "2027-04-15",
    is_boss: false,
    done: false,
    ...overrides,
  };
}

const NOW = new Date("2027-04-01T10:00:00");

describe("chooseNextStep", () => {
  it("returns null when no quests", () => {
    assert.equal(chooseNextStep([], NOW), null);
  });

  it("returns null when all quests are done", () => {
    const quests = [
      makeQuest({ id: "q1", steps: [makeStep({ id: "s1", done: true })], done: true }),
    ];
    assert.equal(chooseNextStep(quests, NOW), null);
  });

  it("returns null when all steps are done and quest is done", () => {
    const quests = [
      makeQuest({
        id: "q1",
        done: true,
        steps: [makeStep({ id: "s1", done: true })],
      }),
    ];
    assert.equal(chooseNextStep(quests, NOW), null);
  });

  it("picks the first available step of the earliest due quest", () => {
    const quests = [
      makeQuest({
        id: "q1",
        due_date: "2027-04-10",
        steps: [makeStep({ id: "s1" })],
      }),
      makeQuest({
        id: "q2",
        due_date: "2027-04-05",
        steps: [makeStep({ id: "s2" })],
      }),
    ];
    const result = chooseNextStep(quests, NOW);
    assert.ok(result !== null);
    assert.equal(result.step.id, "s2");
    assert.equal(result.quest.id, "q2");
  });

  it("ties on due date → picks the shorter step", () => {
    const quests = [
      makeQuest({
        id: "q1",
        due_date: "2027-04-10",
        steps: [makeStep({ id: "s1", minutes: 40 })],
      }),
      makeQuest({
        id: "q2",
        due_date: "2027-04-10",
        steps: [makeStep({ id: "s2", minutes: 15 })],
      }),
    ];
    const result = chooseNextStep(quests, NOW);
    assert.ok(result !== null);
    assert.equal(result.step.id, "s2");
    assert.equal(result.minutes, 15);
  });

  it("skips snoozed steps", () => {
    const snoozeUntil = new Date(NOW.getTime() + 3 * 60 * 60 * 1000).toISOString();
    const quests = [
      makeQuest({
        id: "q1",
        due_date: "2027-04-05",
        steps: [
          makeStep({ id: "s1", skipped_until: snoozeUntil }),
          makeStep({ id: "s2", minutes: 20 }),
        ],
      }),
    ];
    const result = chooseNextStep(quests, NOW);
    assert.ok(result !== null);
    assert.equal(result.step.id, "s2");
  });

  it("includes overdue steps (never filtered out)", () => {
    const quests = [
      makeQuest({
        id: "q1",
        due_date: "2027-03-01", // past
        steps: [makeStep({ id: "s1" })],
      }),
    ];
    const result = chooseNextStep(quests, NOW);
    assert.ok(result !== null);
    assert.equal(result.step.id, "s1");
    assert.ok(
      result.dueLabel.includes("from earlier"),
      `expected past-date label, got "${result.dueLabel}"`
    );
  });

  it("'needs a date' quests come last", () => {
    const quests = [
      makeQuest({
        id: "q1",
        due_date: null,
        steps: [makeStep({ id: "s1" })],
      }),
      makeQuest({
        id: "q2",
        due_date: "2027-04-20",
        steps: [makeStep({ id: "s2" })],
      }),
    ];
    const result = chooseNextStep(quests, NOW);
    assert.ok(result !== null);
    assert.equal(result.step.id, "s2");
  });

  it("everything done returns null", () => {
    const quests = [
      makeQuest({
        id: "q1",
        done: true,
        steps: [makeStep({ id: "s1", done: true })],
      }),
      makeQuest({
        id: "q2",
        done: true,
        steps: [makeStep({ id: "s2", done: true })],
      }),
    ];
    assert.equal(chooseNextStep(quests, NOW), null);
  });

  it("dueLabel says 'due tomorrow' for next day", () => {
    const tomorrow = new Date(NOW);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().slice(0, 10);
    const quests = [
      makeQuest({
        id: "q1",
        due_date: tomorrowStr,
        steps: [makeStep({ id: "s1" })],
      }),
    ];
    const result = chooseNextStep(quests, NOW);
    assert.ok(result !== null);
    assert.equal(result.dueLabel, "due tomorrow");
  });

  it("dueLabel says 'due in N days' for further dates", () => {
    const quests = [
      makeQuest({
        id: "q1",
        due_date: "2027-04-20", // 19 days from NOW 2027-04-01
        steps: [makeStep({ id: "s1" })],
      }),
    ];
    const result = chooseNextStep(quests, NOW);
    assert.ok(result !== null);
    assert.ok(result.dueLabel.startsWith("due in"), `expected "due in N days", got "${result.dueLabel}"`);
  });
});
