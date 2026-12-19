import type { Course } from "./types.ts";

/** Short, readable slug from a course name: "NET-125 Intro" → "net-125-intro". */
export function slugify(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24)
    .replace(/-+$/g, "");
  return slug || "course";
}

/** A course id that no existing course uses: "net-125", then "net-125-2", … */
export function makeCourseId(name: string, existingIds: string[]): string {
  const base = slugify(name);
  const taken = new Set(existingIds);
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

/**
 * The course this name refers to. Saving a syllabus under the same name
 * (ignoring case and extra spaces) updates that course; a new name makes a new course.
 */
export function findCourseByName(name: string, courses: Course[]): Course | undefined {
  const key = name.trim().replace(/\s+/g, " ").toLowerCase();
  return courses.find((c) => c.name.trim().replace(/\s+/g, " ").toLowerCase() === key);
}

/** Prefix an item id with its course id so two courses never collide. */
export function namespaceId(courseId: string, id: string): string {
  const prefix = `${courseId}:`;
  return id.startsWith(prefix) ? id : `${prefix}${id}`;
}
