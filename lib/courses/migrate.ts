import type { CheckedDeadline } from "../syllabus/types.ts";
import type { Quest } from "../quests/types.ts";
import { SCHEMA_VERSION, type Course, type CourseState } from "./types.ts";

export const FIRST_COURSE_ID = "my-first-course";

export interface StoredData {
  schema: number | null;
  courses: Course[] | null;
  deadlines: CheckedDeadline[] | null;
  quests: Quest[] | null;
}

/**
 * Bring stored data up to the current shape.
 * - Version 2 data is returned unchanged (changed = false).
 * - Version 1 data (one syllabus, no courses) becomes one course,
 *   "My first course", and every deadline and quest is stamped with its id.
 *   Item ids are NOT renamed, so progress history still points at them.
 * - No data at all becomes an empty state.
 */
export function migrate(data: StoredData, now: string): { state: CourseState; changed: boolean } {
  const deadlines = Array.isArray(data.deadlines) ? data.deadlines : [];
  const quests = Array.isArray(data.quests) ? data.quests : [];

  if (data.schema === SCHEMA_VERSION) {
    return {
      state: { courses: Array.isArray(data.courses) ? data.courses : [], deadlines, quests },
      changed: false,
    };
  }

  if (deadlines.length === 0 && quests.length === 0) {
    return { state: { courses: [], deadlines: [], quests: [] }, changed: true };
  }

  const course: Course = {
    id: FIRST_COURSE_ID,
    name: "My first course",
    startDate: "",
    endDate: "",
    dueWeekday: 0,
    dueTime: "23:59",
    createdAt: now,
  };
  return {
    state: {
      courses: [course],
      deadlines: deadlines.map((d) => ({ ...d, courseId: d.courseId ?? course.id })),
      quests: quests.map((q) => ({ ...q, courseId: q.courseId ?? course.id })),
    },
    changed: true,
  };
}
