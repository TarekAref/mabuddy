"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { loadState, saveState } from "@/lib/store";
import { removeCourse } from "@/lib/courses/merge";
import { courseSummaries } from "@/lib/courses/summary";
import type { CourseState } from "@/lib/courses/types";

function todayIso(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

const primaryBtn =
  "inline-block bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-5 py-2.5 font-semibold text-sm transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2";
const secondaryBtn =
  "px-4 py-2 rounded-xl ring-1 ring-slate-300 dark:ring-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2";

export default function CoursesPage() {
  const [state, setState] = useState<CourseState | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const initRef = useRef(false);

  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;
    setState(loadState());
  }, []);

  if (state === null) return null;

  const summaries = courseSummaries(state, todayIso());

  function handleRemove(courseId: string, name: string) {
    const next = removeCourse(loadState(), courseId);
    saveState(next);
    setState(next);
    setConfirmingId(null);
    setMsg(`Removed ${name}. Your blocks are still yours.`);
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-indigo-50 to-slate-50 dark:from-slate-950 dark:to-slate-950 dark:bg-slate-950">
      <div className="max-w-3xl mx-auto px-4 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-1">
              Your courses
            </h1>
            <p className="text-slate-700 dark:text-slate-300">
              One syllabus per course. MaBuddy picks your next step across all of them.
            </p>
          </div>
          <Link href="/upload" className={primaryBtn}>
            Add a course
          </Link>
        </div>

        <p role="status" aria-live="polite" className="text-sm font-medium text-emerald-800 dark:text-emerald-300 min-h-[1.25rem] mb-2">
          {msg ?? ""}
        </p>

        {summaries.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 p-6">
            <p className="text-slate-700 dark:text-slate-300 mb-4">
              No courses yet. Add your first syllabus.
            </p>
            <Link href="/upload" className={primaryBtn}>
              Add your first syllabus
            </Link>
          </div>
        ) : (
          <ul className="flex flex-col gap-4">
            {summaries.map(({ course, deadlineCount, next, undated }) => (
              <li
                key={course.id}
                className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 p-6"
              >
                <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                  <Link
                    href={`/course?id=${encodeURIComponent(course.id)}`}
                    className="hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  >
                    {course.name}
                  </Link>
                </h2>
                <p className="text-sm text-slate-700 dark:text-slate-300">
                  {deadlineCount} deadline{deadlineCount === 1 ? "" : "s"}
                  {undated > 0 && <> · {undated} without a date</>}
                </p>
                <p className="text-sm text-slate-700 dark:text-slate-300 mt-1">
                  {next ? (
                    <>
                      Next: <span className="font-semibold">{next.title}</span> · {formatDate(next.date)}
                    </>
                  ) : (
                    "No upcoming dates"
                  )}
                </p>

                <div className="mt-4 flex flex-wrap gap-3 items-start">
                  <Link
                    href={`/course?id=${encodeURIComponent(course.id)}`}
                    className={secondaryBtn}
                    aria-label={`Edit deadlines for ${course.name}`}
                  >
                    {undated > 0 ? "Add dates" : "Edit deadlines"}
                  </Link>
                  {confirmingId === course.id ? (
                    <div
                      role="group"
                      aria-label={`Confirm removing ${course.name}`}
                      className="bg-amber-50 dark:bg-amber-950 ring-1 ring-amber-300 dark:ring-amber-700 rounded-xl p-4"
                    >
                      <p className="text-sm text-amber-900 dark:text-amber-100 mb-3">
                        Remove {course.name}? Its deadlines and quests are deleted; your blocks stay.
                      </p>
                      <div className="flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => handleRemove(course.id, course.name)}
                          className="px-4 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white text-sm font-semibold focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                        >
                          Yes, remove
                        </button>
                        <button type="button" onClick={() => setConfirmingId(null)} className={secondaryBtn}>
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setMsg(null);
                        setConfirmingId(course.id);
                      }}
                      className={secondaryBtn}
                      aria-label={`Remove ${course.name}`}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
