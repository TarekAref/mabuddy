import type { CheckedDeadline } from "../syllabus/types.ts";
import type { Quest } from "../quests/types.ts";
import { questsFromDeadlines } from "../quests/from-deadlines.ts";
import { namespaceId } from "./ids.ts";
import type { Course, CourseState } from "./types.ts";

/**
 * Copy step progress from an earlier version of the same quest. Same type:
 * the steps come from the same template, so match by step id only (a title
 * edit renames "Do: <title>" but it is the same step). Type changed: the steps
 * are different, so match only when both step id and title are the same.
 */
function keepProgress(fresh: Quest, old: Quest | undefined): Quest {
  if (!old) return fresh;
  const sameType = old.type === fresh.type;
  const steps = fresh.steps.map((s) => {
    const prev = old.steps.find((o) => o.id === s.id && (sameType || o.title === s.title));
    return prev ? { ...s, done: prev.done, skipped_until: prev.skipped_until } : s;
  });
  return { ...fresh, steps, done: steps.length > 0 && steps.every((s) => s.done) };
}

/**
 * Save the confirmed deadlines of one course. Only that course's deadlines and
 * quests are replaced; every other course stays exactly as it was. Ids are
 * prefixed with the course id. Saving the same course again keeps the progress
 * of quests whose steps did not change.
 */
export function saveCourseItems(
  state: CourseState,
  course: Course,
  confirmed: CheckedDeadline[]
): CourseState {
  const deadlines: CheckedDeadline[] = confirmed.map((d) => ({
    ...d,
    id: namespaceId(course.id, d.id),
    courseId: course.id,
  }));
  const oldQuests = new Map(
    state.quests.filter((q) => q.courseId === course.id).map((q) => [q.id, q])
  );
  const quests: Quest[] = questsFromDeadlines(deadlines).map((q) =>
    keepProgress({ ...q, courseId: course.id }, oldQuests.get(q.id))
  );

  const exists = state.courses.some((c) => c.id === course.id);
  return {
    courses: exists
      ? state.courses.map((c) => (c.id === course.id ? course : c))
      : [...state.courses, course],
    deadlines: [...state.deadlines.filter((d) => d.courseId !== course.id), ...deadlines],
    quests: [...state.quests.filter((q) => q.courseId !== course.id), ...quests],
  };
}

/**
 * Before a new syllabus replaces a course's deadlines, carry over the
 * deadlines the student added (source "student"). They keep their ids, so
 * saveCourseItems also keeps their quests' progress. `count` is how many.
 */
export function keepStudentDeadlines(
  state: CourseState,
  courseId: string,
  confirmed: CheckedDeadline[]
): { deadlines: CheckedDeadline[]; count: number } {
  const added = state.deadlines.filter((d) => d.courseId === courseId && d.source === "student");
  return { deadlines: [...confirmed, ...added], count: added.length };
}

/** Remove a course with its deadlines and quests. Blocks and history live elsewhere and stay. */
export function removeCourse(state: CourseState, courseId: string): CourseState {
  return {
    courses: state.courses.filter((c) => c.id !== courseId),
    deadlines: state.deadlines.filter((d) => d.courseId !== courseId),
    quests: state.quests.filter((q) => q.courseId !== courseId),
  };
}
