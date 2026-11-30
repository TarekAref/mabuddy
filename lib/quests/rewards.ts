import type { Quest, Progress } from "./types.ts";

/**
 * Mark a step as done and award blocks.
 * - Math.max(1, Math.ceil(minutes / 10)) blocks per step (25 min → 3).
 * - When all steps in a quest are done: +5 blocks, quest marked done.
 * - Boss quest completion: +15 extra blocks, bosses_defeated++.
 * - Never removes blocks.
 * - If stepId is not found or already done, returns quests and progress unchanged (no history entry).
 */
export function completeStep(
  quests: Quest[],
  progress: Progress,
  stepId: string,
  now: Date
): { quests: Quest[]; progress: Progress } {
  // Guard: find the step across all quests before mutating anything
  const ownerQuest = quests.find((q) => q.steps.some((s) => s.id === stepId));
  if (ownerQuest === undefined) return { quests, progress };
  const targetStep = ownerQuest.steps.find((s) => s.id === stepId)!;
  if (targetStep.done) return { quests, progress };

  let blocksEarned = 0;

  const newQuests = quests.map((quest) => {
    const stepIndex = quest.steps.findIndex((s) => s.id === stepId);
    if (stepIndex === -1) return quest;

    const step = quest.steps[stepIndex];

    // Award blocks for the step
    const stepBlocks = Math.max(1, Math.ceil(step.minutes / 10));
    blocksEarned += stepBlocks;

    const newSteps = quest.steps.map((s, i) =>
      i === stepIndex ? { ...s, done: true } : s
    );

    const allDone = newSteps.every((s) => s.done);

    if (allDone) {
      // Quest completion bonus
      blocksEarned += 5;
      if (quest.is_boss) {
        blocksEarned += 15;
      }
    }

    return {
      ...quest,
      steps: newSteps,
      done: allDone,
    };
  });

  const completedQuest = newQuests.find((q) => {
    const original = quests.find((oq) => oq.id === q.id);
    return q.done && original && !original.done;
  });

  const newProgress: Progress = {
    blocks: progress.blocks + blocksEarned,
    quests_completed:
      progress.quests_completed + (completedQuest ? 1 : 0),
    bosses_defeated:
      progress.bosses_defeated +
      (completedQuest && completedQuest.is_boss ? 1 : 0),
    history: [
      ...progress.history,
      {
        stepId,
        questId: ownerQuest.id,
        completedAt: now.toISOString(),
        blocksEarned,
      },
    ],
  };

  return { quests: newQuests, progress: newProgress };
}
