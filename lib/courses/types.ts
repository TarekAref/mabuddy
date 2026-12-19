import type { CheckedDeadline } from "../syllabus/types.ts";
import type { Quest } from "../quests/types.ts";

/** One class the student takes, e.g. "NET-125 Introduction to Networks". */
export interface Course {
  id: string;
  name: string;
  startDate: string; // YYYY-MM-DD, or "" when unknown (migrated data)
  endDate: string; // YYYY-MM-DD, or ""
  dueWeekday: number; // 0 = Sunday … 6 = Saturday
  dueTime: string; // "HH:MM"
  createdAt: string; // ISO timestamp
}

/** Everything MaBuddy keeps about the student's courses. */
export interface CourseState {
  courses: Course[];
  deadlines: CheckedDeadline[];
  quests: Quest[];
}

/** Version of the stored data shape. 1 = single syllabus, 2 = courses. */
export const SCHEMA_VERSION = 2;
