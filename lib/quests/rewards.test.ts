import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { completeStep } from "./rewards.ts";
import type { Quest, Step, Progress } from "./types.ts";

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

function emptyProgress(): Progress {
  return {
    blocks: 0,
    quests_completed: 0,
    bosses_defeated: 0,
    history: [],
  };
}

const NOW = new Date("2027-04-01T10:00:00");

describe("completeStep: blocks math", () => {
  it("10 min step → 1 block (quest not complete yet)", () => {
    // Two steps so completing s1 does not trigger the quest-complete bonus
    const quests = [makeQuest({ id: "q1", steps: [makeStep({ id: "s1", minutes: 10 }), makeStep({ id: "s2" })] })];
    const { progress } = completeStep(quests, emptyProgress(), "s1", NOW);
    assert.equal(progress.blocks, 1); // ceil(10/10)=1
  });

  it("25 min step → 3 blocks (ceil)", () => {
    // ceil(25/10) = 3
    const quests = [makeQuest({ id: "q1", steps: [makeStep({ id: "s1", minutes: 25 }), makeStep({ id: "s2" })] })];
    const { progress } = completeStep(quests, emptyProgress(), "s1", NOW);
    assert.equal(progress.blocks, 3);
  });

  it("5 min step (< 10 min) → minimum 1 block", () => {
    // Single-step quest: 1 step block + 5 quest-complete bonus
    const quests = [makeQuest({ id: "q1", steps: [makeStep({ id: "s1", minutes: 5 })] })];
    const { progress } = completeStep(quests, emptyProgress(), "s1", NOW);
    assert.equal(progress.blocks, 1 + 5); // max(1, ceil(5/10))=1 + 5 quest bonus
  });

  it("30 min step → 3 blocks (quest not complete)", () => {
    // ceil(30/10) = 3
    const quests = [makeQuest({ id: "q1", steps: [makeStep({ id: "s1", minutes: 30 }), makeStep({ id: "s2" })] })];
    const { progress } = completeStep(quests, emptyProgress(), "s1", NOW);
    assert.equal(progress.blocks, 3);
  });

  it("completing the last step adds +5 quest bonus", () => {
    const quests = [makeQuest({ id: "q1", steps: [makeStep({ id: "s1", minutes: 10 })] })];
    const { progress } = completeStep(quests, emptyProgress(), "s1", NOW);
    // ceil(10/10)=1 + 5 quest bonus = 6
    assert.equal(progress.blocks, 6);
  });

  it("completing boss quest last step adds +5 + +15 bonus", () => {
    const quests = [
      makeQuest({ id: "q1", type: "exam", is_boss: true, steps: [makeStep({ id: "s1", minutes: 10 })] }),
    ];
    const { progress } = completeStep(quests, emptyProgress(), "s1", NOW);
    // ceil(10/10)=1 + 5 quest + 15 boss = 21
    assert.equal(progress.blocks, 21);
  });

  it("never removes blocks", () => {
    const startProgress: Progress = { ...emptyProgress(), blocks: 100 };
    const quests = [makeQuest({ id: "q1", steps: [makeStep({ id: "s1" })] })];
    const { progress } = completeStep(quests, startProgress, "s1", NOW);
    assert.ok(progress.blocks > 100);
  });

  it("step not found → quests and progress returned unchanged, no history entry", () => {
    const quests = [makeQuest({ id: "q1", steps: [makeStep({ id: "s1" })] })];
    const p = emptyProgress();
    const { quests: q2, progress: p2 } = completeStep(quests, p, "no-such-step", NOW);
    assert.equal(p2.blocks, 0);
    assert.equal(p2.history.length, 0);
    assert.equal(q2, quests); // same reference
  });

  it("already-done step → quests and progress returned unchanged, no history entry", () => {
    const quests = [makeQuest({ id: "q1", steps: [makeStep({ id: "s1", done: true })] })];
    const p = emptyProgress();
    const { quests: q2, progress: p2 } = completeStep(quests, p, "s1", NOW);
    assert.equal(p2.blocks, 0);
    assert.equal(p2.history.length, 0);
    assert.equal(q2, quests); // same reference
  });
});

describe("completeStep: quest state", () => {
  it("marks step as done", () => {
    const quests = [makeQuest({ id: "q1", steps: [makeStep({ id: "s1" }), makeStep({ id: "s2" })] })];
    const { quests: newQuests } = completeStep(quests, emptyProgress(), "s1", NOW);
    assert.equal(newQuests[0].steps[0].done, true);
    assert.equal(newQuests[0].steps[1].done, false);
  });

  it("marks quest done when all steps are done", () => {
    const quests = [makeQuest({ id: "q1", steps: [makeStep({ id: "s1" })] })];
    const { quests: newQuests } = completeStep(quests, emptyProgress(), "s1", NOW);
    assert.equal(newQuests[0].done, true);
  });

  it("does not mark quest done when steps remain", () => {
    const quests = [
      makeQuest({ id: "q1", steps: [makeStep({ id: "s1" }), makeStep({ id: "s2" })] }),
    ];
    const { quests: newQuests } = completeStep(quests, emptyProgress(), "s1", NOW);
    assert.equal(newQuests[0].done, false);
  });

  it("increments quests_completed when quest becomes done", () => {
    const quests = [makeQuest({ id: "q1", steps: [makeStep({ id: "s1" })] })];
    const { progress } = completeStep(quests, emptyProgress(), "s1", NOW);
    assert.equal(progress.quests_completed, 1);
  });

  it("increments bosses_defeated for boss quest completion", () => {
    const quests = [
      makeQuest({ id: "q1", type: "exam", is_boss: true, steps: [makeStep({ id: "s1" })] }),
    ];
    const { progress } = completeStep(quests, emptyProgress(), "s1", NOW);
    assert.equal(progress.bosses_defeated, 1);
  });

  it("does not increment bosses_defeated for normal quest", () => {
    const quests = [makeQuest({ id: "q1", steps: [makeStep({ id: "s1" })] })];
    const { progress } = completeStep(quests, emptyProgress(), "s1", NOW);
    assert.equal(progress.bosses_defeated, 0);
  });

  it("step already done is a no-op", () => {
    const quests = [makeQuest({ id: "q1", steps: [makeStep({ id: "s1", done: true })] })];
    const { progress } = completeStep(quests, emptyProgress(), "s1", NOW);
    assert.equal(progress.blocks, 0);
  });
});
