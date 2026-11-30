import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { roughDay, notNow } from "./rough-day.ts";
import { chooseNextStep } from "./next-step.ts";
import { getTemplateSteps } from "./templates.ts";
import { questsFromDeadlines } from "./from-deadlines.ts";
import type { Quest, Step } from "./types.ts";
import type { CheckedDeadline } from "../syllabus/types.ts";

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

// Fixed "now" for all tests
const NOW = new Date("2027-04-01T10:00:00");
// 48 hours later
const DUE_SOON = "2027-04-02"; // within 48 hours of NOW
const DUE_FAR = "2027-04-10"; // beyond 48 hours

describe("roughDay", () => {
  it("snoozes steps not due within 48 hours", () => {
    const quests = [
      makeQuest({ id: "q1", due_date: DUE_FAR, steps: [makeStep({ id: "s1" })] }),
    ];
    const { quests: newQuests } = roughDay(quests, NOW);
    assert.ok(newQuests[0].steps[0].skipped_until !== null, "should be snoozed");
  });

  it("keeps work due within 48 hours available", () => {
    const quests = [
      makeQuest({ id: "q1", due_date: DUE_SOON, steps: [makeStep({ id: "s1" })] }),
    ];
    const { quests: newQuests, step } = roughDay(quests, NOW);
    assert.equal(newQuests[0].steps[0].skipped_until, null);
    assert.ok(step !== null);
    assert.equal(step?.id, "s1");
  });

  it("returns the FIRST unfinished step, even if a later step is shorter", () => {
    // First step = 40 min, second = 10 min — must return first (40 min), not second
    const quests = [
      makeQuest({
        id: "q1",
        due_date: DUE_SOON,
        steps: [makeStep({ id: "s-first", minutes: 40 }), makeStep({ id: "s-second", minutes: 10 })],
      }),
    ];
    const { step } = roughDay(quests, NOW);
    assert.ok(step !== null);
    assert.equal(step?.id, "s-first");
  });

  it("paper due tomorrow suggests first template step (Find 3 sources), never the last", () => {
    const deadline: CheckedDeadline = {
      id: "d-paper",
      title: "Research Paper",
      type: "paper",
      due_date: DUE_SOON, // within 48 hours
      week: null,
      weight_percent: null,
      note: null,
      needs_review: false,
      source: "syllabus",
    };
    const quests = questsFromDeadlines([deadline]);
    const { step } = roughDay(quests, NOW);
    assert.ok(step !== null);
    // First template step for paper
    const firstTemplate = getTemplateSteps("paper")[0];
    assert.equal(step?.title, firstTemplate.title, `expected first paper step "${firstTemplate.title}", got "${step?.title}"`);
    // Must NOT be the last template step
    const paperSteps = getTemplateSteps("paper");
    const lastTitle = paperSteps[paperSteps.length - 1].title;
    assert.notEqual(step?.title, lastTitle, `should not suggest last step "${lastTitle}" first`);
  });

  it("when no step in the soonest quest is ≤15 min, returns its first step", () => {
    // Both steps > 15 min; should return the first one (not the shorter one)
    const quests = [
      makeQuest({
        id: "q1",
        due_date: DUE_SOON,
        steps: [makeStep({ id: "s1", minutes: 20 }), makeStep({ id: "s2", minutes: 16 })],
      }),
    ];
    const { step } = roughDay(quests, NOW);
    assert.ok(step !== null);
    assert.equal(step?.id, "s1"); // first step, even though s2 is shorter
  });

  it("prefers a ≤15-min first step of one quest over the first step of another", () => {
    // q1 due sooner but its first step is 40 min; q2 also due soon, first step 10 min
    const quests = [
      makeQuest({ id: "q1", due_date: DUE_SOON, steps: [makeStep({ id: "s1", minutes: 40 })] }),
      makeQuest({ id: "q2", due_date: DUE_SOON, steps: [makeStep({ id: "s2", minutes: 10 })] }),
    ];
    const { step } = roughDay(quests, NOW);
    assert.ok(step !== null);
    assert.equal(step?.id, "s2");
  });

  it("returns kind message", () => {
    const quests = [
      makeQuest({ id: "q1", due_date: DUE_SOON, steps: [makeStep({ id: "s1" })] }),
    ];
    const { message } = roughDay(quests, NOW);
    assert.ok(message.length > 0);
    assert.ok(message.toLowerCase().includes("tough") || message.toLowerCase().includes("rest"));
  });

  it("returns null step/quest when nothing is due soon", () => {
    const quests = [
      makeQuest({ id: "q1", due_date: DUE_FAR, steps: [makeStep({ id: "s1" })] }),
    ];
    const { step, quest } = roughDay(quests, NOW);
    assert.equal(step, null);
    assert.equal(quest, null);
  });

  it("does not snooze done quests", () => {
    const quests = [
      makeQuest({
        id: "q1",
        due_date: DUE_FAR,
        done: true,
        steps: [makeStep({ id: "s1", done: true })],
      }),
    ];
    const { quests: newQuests } = roughDay(quests, NOW);
    assert.equal(newQuests[0].steps[0].skipped_until, null);
  });
});

describe("notNow", () => {
  it("snoozes ALL unfinished steps of the owning quest for 2 hours", () => {
    const quests = [
      makeQuest({ id: "q1", steps: [makeStep({ id: "s1" }), makeStep({ id: "s2" })] }),
    ];
    const newQuests = notNow(quests, "s1", NOW);
    const expected = NOW.getTime() + 2 * 60 * 60 * 1000;
    for (const s of newQuests[0].steps) {
      assert.ok(s.skipped_until !== null, `step ${s.id} should be snoozed`);
      assert.equal(new Date(s.skipped_until!).getTime(), expected);
    }
  });

  it("does not snooze done steps in the same quest", () => {
    const quests = [
      makeQuest({ id: "q1", steps: [makeStep({ id: "s1" }), makeStep({ id: "s2", done: true })] }),
    ];
    const newQuests = notNow(quests, "s1", NOW);
    const doneStep = newQuests[0].steps.find((s) => s.id === "s2")!;
    assert.equal(doneStep.skipped_until, null);
  });

  it("does not affect other quests", () => {
    const quests = [
      makeQuest({ id: "q1", steps: [makeStep({ id: "s1" })] }),
      makeQuest({ id: "q2", steps: [makeStep({ id: "s2" })] }),
    ];
    const newQuests = notNow(quests, "s1", NOW);
    assert.equal(newQuests[1].steps[0].skipped_until, null);
  });

  it("after notNow, chooseNextStep returns a step from a different quest", () => {
    const quests = [
      makeQuest({ id: "q1", due_date: "2027-04-05", steps: [makeStep({ id: "s1" })] }),
      makeQuest({ id: "q2", due_date: "2027-04-10", steps: [makeStep({ id: "s2" })] }),
    ];
    const after = notNow(quests, "s1", NOW);
    const result = chooseNextStep(after, NOW);
    assert.ok(result !== null, "should still have a next step");
    assert.equal(result?.quest.id, "q2", `expected quest q2, got ${result?.quest.id}`);
  });
});
