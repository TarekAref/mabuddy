import type { CourseState, Course } from "./types.ts";

export interface CourseSummary {
  course: Course;
  deadlineCount: number;
  next: { title: string; date: string } | null;
  undated: number;
}

export interface UndatedBanner {
  courseId: string;
  name: string;
  count: number;
}

/** Courses with deadlines that have no date, for the banner on Today. */
export function undatedBanners(state: CourseState): UndatedBanner[] {
  // `today` does not affect the undated count, so any date works here.
  return courseSummaries(state, "0000-01-01")
    .filter((s) => s.undated > 0)
    .map((s) => ({ courseId: s.course.id, name: s.course.name, count: s.undated }));
}

/** One line of facts per course for the Courses page. `today` is YYYY-MM-DD. */
export function courseSummaries(state: CourseState, today: string): CourseSummary[] {
  return state.courses.map((course) => {
    const mine = state.deadlines.filter((d) => d.courseId === course.id);
    const upcoming = mine
      .filter((d) => d.due_date !== null && d.due_date >= today)
      .sort((a, b) => (a.due_date! < b.due_date! ? -1 : a.due_date! > b.due_date! ? 1 : 0));
    return {
      course,
      deadlineCount: mine.length,
      next: upcoming.length > 0 ? { title: upcoming[0].title, date: upcoming[0].due_date! } : null,
      undated: mine.filter((d) => d.due_date === null).length,
    };
  });
}
