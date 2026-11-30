import type { CheckedDeadline } from "../syllabus/types.ts";
import type { Quest, Step } from "./types.ts";
import { BOSS_TYPES } from "./types.ts";
import { getTemplateSteps } from "./templates.ts";

function makeStepId(questId: string, index: number): string {
  return `${questId}-step-${index}`;
}

/**
 * Convert confirmed deadlines into Quests.
 * - One quest per deadline.
 * - Boss quests (exam, paper, project, presentation) get fallback template steps.
 * - Normal quests get a single step: "Do: <title>", 30 min.
 * - Items without a due_date are kept, sorted last, and labelled "needs a date".
 */
export function questsFromDeadlines(deadlines: CheckedDeadline[]): Quest[] {
  const withDate = deadlines.filter((d) => d.due_date !== null);
  const noDate = deadlines.filter((d) => d.due_date === null);

  const toQuest = (d: CheckedDeadline): Quest => {
    const questId = `quest-${d.id}`;
    const isBoss = BOSS_TYPES.has(d.type);

    const stepTemplates = isBoss
      ? getTemplateSteps(d.type)
      : [{ title: `Do: ${d.title}`, minutes: 30 }];

    const steps: Step[] = stepTemplates.map((s, i) => ({
      id: makeStepId(questId, i),
      title: s.title,
      minutes: s.minutes,
      done: false,
      skipped_until: null,
    }));

    return {
      id: questId,
      deadlineId: d.id,
      title: d.due_date === null ? `${d.title} (needs a date)` : d.title,
      type: d.type,
      due_date: d.due_date,
      is_boss: isBoss,
      steps,
      done: false,
    };
  };

  return [...withDate.map(toQuest), ...noDate.map(toQuest)];
}
