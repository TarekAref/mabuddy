import type { CheckedDeadline, DeadlineType } from "../syllabus/types.ts";
import { splitNote } from "../syllabus/notes.ts";
import { findCourseByName } from "./ids.ts";
import { saveCourseItems } from "./merge.ts";
import type { CourseState } from "./types.ts";

/**
 * Edits on one course's deadlines. Each edit rebuilds that course's deadline
 * list and saves it through saveCourseItems, the one path that keeps step
 * progress, so quests are never written by hand here.
 */

export type EditResult = { ok: true; state: CourseState; id?: string } | { ok: false; error: string };

export interface DeadlinePatch {
  title?: string;
  type?: DeadlineType;
  due_date?: string | null;
}

export interface DeadlineInput {
  title: string;
  type: DeadlineType;
  due_date: string | null;
}

function courseItems(state: CourseState, courseId: string) {
  const course = state.courses.find((c) => c.id === courseId);
  const deadlines = state.deadlines.filter((d) => d.courseId === courseId);
  return { course, deadlines };
}

function cleanName(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}

/** Keep only the syllabus description once the student has set the date. */
function dated(d: CheckedDeadline): CheckedDeadline {
  return { ...d, needs_review: false, note: splitNote(d.note).description };
}

/**
 * Change a deadline's title, type or date. Setting a date clears "needs review"
 * and the guardrail warnings; clearing the date marks it for review.
 */
export function updateDeadline(
  state: CourseState,
  courseId: string,
  id: string,
  patch: DeadlinePatch
): CourseState {
  const { course, deadlines } = courseItems(state, courseId);
  if (!course || !deadlines.some((d) => d.id === id)) return state;
  const next = deadlines.map((d) => {
    if (d.id !== id) return d;
    const title = patch.title !== undefined ? cleanName(patch.title) || d.title : d.title;
    const changed: CheckedDeadline = {
      ...d,
      title,
      type: patch.type ?? d.type,
      due_date: patch.due_date !== undefined ? patch.due_date : d.due_date,
    };
    if (patch.due_date === undefined || patch.due_date === d.due_date) return changed;
    return patch.due_date === null ? { ...changed, needs_review: true } : dated(changed);
  });
  return saveCourseItems(state, course, next);
}

/** Delete one deadline and its quest. Other quests keep their progress. */
export function deleteDeadline(state: CourseState, courseId: string, id: string): CourseState {
  const { course, deadlines } = courseItems(state, courseId);
  if (!course || !deadlines.some((d) => d.id === id)) return state;
  return saveCourseItems(state, course, deadlines.filter((d) => d.id !== id));
}

/**
 * Id for a deadline the student adds: "<courseId>:student-<ms in base 36>".
 * Time-based, so an id is never reused after a delete (Session 18 uses ids as
 * calendar UIDs). Two adds in the same millisecond get -2, -3, …
 */
export function studentDeadlineId(courseId: string, existingIds: string[], now: Date): string {
  const base = `${courseId}:student-${now.getTime().toString(36)}`;
  const taken = new Set(existingIds);
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

/** Add a deadline the student typed (source "student"). */
export function addDeadline(
  state: CourseState,
  courseId: string,
  input: DeadlineInput,
  now: Date
): EditResult {
  const { course, deadlines } = courseItems(state, courseId);
  if (!course) return { ok: false, error: "This course no longer exists." };
  const title = cleanName(input.title);
  if (!title) return { ok: false, error: "Type a title for the deadline." };
  const id = studentDeadlineId(courseId, state.deadlines.map((d) => d.id), now);
  const added: CheckedDeadline = {
    id,
    title,
    type: input.type,
    due_date: input.due_date,
    week: null,
    weight_percent: null,
    note: null,
    needs_review: input.due_date === null,
    source: "student",
    courseId,
  };
  return { ok: true, state: saveCourseItems(state, course, [...deadlines, added]), id };
}

/**
 * Rename a course. A blank name or a name another course uses is rejected;
 * the course's own name in other casing ("nos 130" → "NOS 130") is allowed.
 */
export function renameCourse(state: CourseState, courseId: string, name: string): EditResult {
  const { course, deadlines } = courseItems(state, courseId);
  if (!course) return { ok: false, error: "This course no longer exists." };
  const clean = cleanName(name);
  if (!clean) return { ok: false, error: "Type a course name." };
  const others = state.courses.filter((c) => c.id !== courseId);
  if (findCourseByName(clean, others)) {
    return { ok: false, error: `Another course is already called "${clean}".` };
  }
  return { ok: true, state: saveCourseItems(state, { ...course, name: clean }, deadlines) };
}
