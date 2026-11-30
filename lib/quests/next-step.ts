import type { Quest, Step } from "./types.ts";

export interface NextStepResult {
  step: Step;
  quest: Quest;
  minutes: number;
  dueLabel: string;
}

/** Format a due date label relative to `now`. */
function dueLabel(dueDate: string, now: Date): string {
  // Parse as local midnight
  const [y, m, d] = dueDate.split("-").map(Number);
  const due = new Date(y, m - 1, d, 23, 59, 0);

  // Compare calendar dates (not elapsed ms) to avoid time-of-day issues
  const nowDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dueDate0 = new Date(y, m - 1, d);
  const diffDays = Math.round(
    (dueDate0.getTime() - nowDate.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays < 0) {
    const days = Math.abs(diffDays);
    return `overdue by ${days} day${days !== 1 ? "s" : ""}`;
  }

  if (diffDays === 0) return "due today";

  if (diffDays === 1) return "due tomorrow";

  if (diffDays <= 7) {
    const dayName = due.toLocaleDateString("en-US", { weekday: "long" });
    const time = due.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
    return `due ${dayName}, ${time}`;
  }

  return `due in ${diffDays} days`;
}

function isStepAvailable(step: Step, now: Date): boolean {
  if (step.done) return false;
  if (step.skipped_until === null) return true;
  return new Date(step.skipped_until) <= now;
}

/**
 * Choose the next step to work on.
 * - Picks the first unfinished, not-snoozed step of the quest with the earliest due date.
 * - Ties on due date → prefer the shorter step.
 * - Overdue work is still offered (never filtered out).
 * - Returns null when everything is done.
 */
export function chooseNextStep(quests: Quest[], now: Date): NextStepResult | null {
  // Only active (not fully done) quests
  const active = quests.filter((q) => !q.done);

  if (active.length === 0) return null;

  // Sort by due_date ascending (null = last)
  const sorted = [...active].sort((a, b) => {
    if (a.due_date === null && b.due_date === null) return 0;
    if (a.due_date === null) return 1;
    if (b.due_date === null) return -1;
    return a.due_date < b.due_date ? -1 : a.due_date > b.due_date ? 1 : 0;
  });

  // Among quests with the same earliest due date, pick the one with the
  // shortest available step as the tiebreaker.
  for (let i = 0; i < sorted.length; i++) {
    const quest = sorted[i];
    const step = quest.steps.find((s) => isStepAvailable(s, now));
    if (step === undefined) continue;

    // Check if any other quest shares the same due_date and has a shorter step
    const sameDue = sorted.filter(
      (q) => q.due_date === quest.due_date && !q.done
    );

    let bestQuest = quest;
    let bestStep = step;

    for (const q of sameDue) {
      const s = q.steps.find((st) => isStepAvailable(st, now));
      if (s === undefined) continue;
      if (s.minutes < bestStep.minutes) {
        bestQuest = q;
        bestStep = s;
      }
    }

    return {
      step: bestStep,
      quest: bestQuest,
      minutes: bestStep.minutes,
      dueLabel: bestQuest.due_date
        ? dueLabel(bestQuest.due_date, now)
        : "needs a date",
    };
  }

  return null;
}
