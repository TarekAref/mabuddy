import type { DeadlineType } from "../syllabus/types.ts";

export type { DeadlineType };

export interface Step {
  id: string;
  title: string;
  minutes: number;
  done: boolean;
  skipped_until: string | null; // ISO timestamp or null
}

export interface Quest {
  id: string;
  deadlineId: string;
  title: string;
  type: DeadlineType;
  due_date: string | null; // YYYY-MM-DD or null
  is_boss: boolean;
  steps: Step[];
  done: boolean;
  /** Course this quest belongs to (see lib/courses). */
  courseId?: string;
}

export interface Progress {
  blocks: number;
  quests_completed: number;
  bosses_defeated: number;
  history: Array<{
    stepId: string;
    questId: string;
    completedAt: string; // ISO timestamp
    blocksEarned: number;
  }>;
}

/** Types that make a quest a "boss" quest */
export const BOSS_TYPES: ReadonlySet<DeadlineType> = new Set([
  "exam",
  "paper",
  "project",
  "presentation",
]);
