import type { Quest, Step } from "./types.ts";

const SHORT_STEP_MESSAGE = "Tough day. Just this one small thing, then rest.";
const LONG_STEP_MESSAGE = "Tough day. Just start this one — even 10 minutes counts.";

function roughDayMessage(step: Step | null): string {
  if (step === null || step.minutes <= 15) return SHORT_STEP_MESSAGE;
  return LONG_STEP_MESSAGE;
}

export interface RoughDayResult {
  step: Step | null;
  quest: Quest | null;
  message: string;
  quests: Quest[];
}

/**
 * "Rough day" handler.
 * - Snoozes every step that isn't due within 48 hours until tomorrow 8 AM.
 * - Returns the smallest step due soonest (prefer ≤15 min) plus a kind message.
 * - If nothing remains after snoozing, step/quest are null.
 */
export function roughDay(quests: Quest[], now: Date): RoughDayResult {
  const cutoff = new Date(now.getTime() + 48 * 60 * 60 * 1000);
  const tomorrow8am = new Date(now);
  tomorrow8am.setDate(tomorrow8am.getDate() + 1);
  tomorrow8am.setHours(8, 0, 0, 0);
  const snoozeUntil = tomorrow8am.toISOString();

  function isDueSoon(quest: Quest): boolean {
    if (quest.due_date === null) return false;
    const [y, m, d] = quest.due_date.split("-").map(Number);
    const due = new Date(y, m - 1, d, 23, 59, 0);
    return due <= cutoff;
  }

  // Snooze steps that are not due soon
  const snoozedQuests = quests.map((quest) => {
    if (quest.done) return quest;
    if (isDueSoon(quest)) return quest;

    // Snooze all unfinished, not-yet-snoozed steps
    const newSteps = quest.steps.map((s) => {
      if (s.done) return s;
      // Only snooze if not already snoozed past tomorrow
      const alreadySnoozed =
        s.skipped_until !== null && s.skipped_until >= snoozeUntil;
      if (alreadySnoozed) return s;
      return { ...s, skipped_until: snoozeUntil };
    });
    return { ...quest, steps: newSteps };
  });

  // Among due-soon quests: one candidate per quest — the FIRST unfinished, available step
  const dueSoonQuests = snoozedQuests.filter(
    (q) => !q.done && isDueSoon(q)
  );

  const candidates: Array<{ step: Step; quest: Quest }> = [];
  for (const q of dueSoonQuests) {
    const first = q.steps.find(
      (s) => !s.done && (s.skipped_until === null || new Date(s.skipped_until) <= now)
    );
    if (first !== undefined) {
      candidates.push({ step: first, quest: q });
    }
  }

  if (candidates.length === 0) {
    return {
      step: null,
      quest: null,
      message: "Nothing urgent right now. Take a real break.",
      quests: snoozedQuests,
    };
  }

  // Sort by due_date only (one entry per quest; step order within a quest is already preserved)
  candidates.sort((a, b) => {
    const aDate = a.quest.due_date ?? "9999-99-99";
    const bDate = b.quest.due_date ?? "9999-99-99";
    return aDate < bDate ? -1 : aDate > bDate ? 1 : 0;
  });

  // Prefer the first candidate (in due-date order) whose first step is ≤15 min;
  // if none qualifies, fall back to the soonest-due quest's first step.
  const short = candidates.find((c) => c.step.minutes <= 15);
  const chosen = short ?? candidates[0];

  return {
    step: chosen.step,
    quest: chosen.quest,
    message: roughDayMessage(chosen.step),
    quests: snoozedQuests,
  };
}

/**
 * Snooze all unfinished steps of the quest containing stepId for 2 hours ("Not now").
 * This ensures the next chooseNextStep suggestion comes from a different quest.
 */
export function notNow(quests: Quest[], stepId: string, now: Date): Quest[] {
  const snoozeUntil = new Date(now.getTime() + 2 * 60 * 60 * 1000).toISOString();
  return quests.map((quest) => {
    // Only affect the quest that owns this step
    const ownsStep = quest.steps.some((s) => s.id === stepId);
    if (!ownsStep) return quest;
    return {
      ...quest,
      steps: quest.steps.map((s) =>
        s.done ? s : { ...s, skipped_until: snoozeUntil }
      ),
    };
  });
}
