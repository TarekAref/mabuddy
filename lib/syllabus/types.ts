export type DeadlineType =
  | "quiz"
  | "exam"
  | "assignment"
  | "lab"
  | "paper"
  | "project"
  | "presentation"
  | "other";

export interface ExtractedDeadline {
  title: string;
  type: DeadlineType;
  due_date: string | null; // YYYY-MM-DD or null
  week: number | null;
  weight_percent: number | null;
  note: string | null;
}

export interface CheckedDeadline extends ExtractedDeadline {
  id: string;
  needs_review: boolean;
  source: "syllabus" | "weekly-rule" | "student";
  /** Set when the deadline is saved into a course (see lib/courses). */
  courseId?: string;
}
