"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { CheckedDeadline } from "@/lib/syllabus/types";
import { loadState, saveState } from "@/lib/store";
import { keepStudentDeadlines, saveCourseItems } from "@/lib/courses/merge";
import { splitNote } from "@/lib/syllabus/notes";
import { findCourseByName, makeCourseId } from "@/lib/courses/ids";
import type { Course } from "@/lib/courses/types";
import Steps from "@/app/components/Steps";

interface Result {
  deadlines: CheckedDeadline[];
  warnings: string[];
  /** Course details typed on Upload. Missing in results saved before courses existed. */
  course?: {
    name: string;
    startDate: string;
    endDate: string;
    dueWeekday: number;
    dueTime: string;
  };
}

type PageState =
  | { status: "loading" }
  | {
      status: "ready";
      result: Result | null;
      dates: Record<string, string>;
      included: Record<string, boolean>;
      /** Existing course this syllabus replaces, and how many added deadlines stay. */
      replacing: { name: string; kept: number } | null;
    };

function buildDateMap(deadlines: CheckedDeadline[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const d of deadlines) map[d.id] = d.due_date ?? "";
  return map;
}

function buildIncludedMap(deadlines: CheckedDeadline[]): Record<string, boolean> {
  const map: Record<string, boolean> = {};
  for (const d of deadlines) map[d.id] = true;
  return map;
}


/** Map deadline type to a Tailwind color name. */
const TYPE_COLOR: Record<string, string> = {
  exam: "rose",
  quiz: "sky",
  assignment: "indigo",
  lab: "teal",
  paper: "violet",
  project: "amber",
  presentation: "amber",
  other: "slate",
};

function TypeChip({ type }: { type: string }) {
  const color = TYPE_COLOR[type] ?? "slate";
  // Tailwind safelist: bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200
  //                    bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200
  //                    bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200
  //                    bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-200
  //                    bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200
  //                    bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200
  //                    bg-slate-100 text-slate-800 dark:bg-slate-950 dark:text-slate-200
  return (
    <span
      className={`text-xs font-semibold px-2 py-0.5 rounded-full bg-${color}-100 text-${color}-800 dark:bg-${color}-950 dark:text-${color}-200 capitalize`}
    >
      {type}
    </span>
  );
}

export default function ConfirmPage() {
  const router = useRouter();
  const [state, setState] = useState<PageState>({ status: "loading" });
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const initRef = useRef(false);

  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;

    let result: Result | null = null;
    try {
      const raw = sessionStorage.getItem("mabuddy_result");
      if (raw) result = JSON.parse(raw) as Result;
    } catch {
      // ignore parse / access errors
    }

    const deadlines: CheckedDeadline[] = result ? result.deadlines : [];
    const current = loadState();
    const existing = result?.course?.name ? findCourseByName(result.course.name, current.courses) : undefined;
    const replacing = existing
      ? { name: existing.name, kept: keepStudentDeadlines(current, existing.id, []).count }
      : null;

    setState({
      status: "ready",
      result,
      dates: buildDateMap(deadlines),
      included: buildIncludedMap(deadlines),
      replacing,
    });
  }, []);

  if (state.status === "loading") return null;

  const { result, dates, included, replacing } = state;

  if (result === null) {
    return (
      <main className="min-h-screen bg-gradient-to-b from-indigo-50 to-slate-50 dark:from-slate-950 dark:to-slate-950 dark:bg-slate-950">
        <div className="max-w-3xl mx-auto px-4 py-10">
          <Steps current={2} />
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-4">
            Check your deadlines
          </h1>
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 p-6">
            <p role="status" className="text-slate-700 dark:text-slate-300 mb-4">
              Nothing to check right now. Add a syllabus first.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/upload"
                className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-5 py-2.5 font-semibold text-sm focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
              >
                Add a syllabus
              </Link>
              <Link
                href="/courses"
                className="rounded-xl px-5 py-2.5 text-sm font-semibold ring-1 ring-slate-300 dark:ring-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
              >
                See your courses
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const deadlines: CheckedDeadline[] = result.deadlines;
  const warnings: string[] = result.warnings ?? [];
  const courseName = result.course?.name?.trim() || "My course";

  // Summary counts
  const totalCount = deadlines.length;
  const needsCheckCount = deadlines.filter(
    (d) => included[d.id] && d.needs_review
  ).length;

  function setDate(id: string, value: string) {
    setState((prev) => {
      if (prev.status !== "ready") return prev;
      return { ...prev, dates: { ...prev.dates, [id]: value } };
    });
  }

  function setIncluded(id: string, value: boolean) {
    setState((prev) => {
      if (prev.status !== "ready") return prev;
      return { ...prev, included: { ...prev.included, [id]: value } };
    });
  }

  function handleSave() {
    const updated: CheckedDeadline[] = deadlines
      .filter((d) => included[d.id])
      .map((d) => ({ ...d, due_date: dates[d.id] || null }));

    try {
      const current = loadState();
      const existing = findCourseByName(courseName, current.courses);
      const course: Course = {
        id: existing?.id ?? makeCourseId(courseName, current.courses.map((c) => c.id)),
        name: courseName,
        startDate: result?.course?.startDate ?? existing?.startDate ?? "",
        endDate: result?.course?.endDate ?? existing?.endDate ?? "",
        dueWeekday: result?.course?.dueWeekday ?? existing?.dueWeekday ?? 0,
        dueTime: result?.course?.dueTime ?? existing?.dueTime ?? "23:59",
        createdAt: existing?.createdAt ?? new Date().toISOString(),
      };
      // The student's own added deadlines survive a new syllabus for the same course.
      const { deadlines: toSave } = keepStudentDeadlines(current, course.id, updated);
      saveState(saveCourseItems(current, course, toSave));
      router.push("/today");
    } catch {
      setSaveMsg("Could not save — please try again.");
    }
  }

  const inputDateClass =
    "text-sm border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 outline-none";

  return (
    <main className="min-h-screen bg-gradient-to-b from-indigo-50 to-slate-50 dark:from-slate-950 dark:to-slate-950 dark:bg-slate-950 pb-24">
      <div className="max-w-3xl mx-auto px-4 py-10">
        <Steps current={2} />

        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-1">
          Check your deadlines
        </h1>
        <p className="text-lg font-semibold text-indigo-700 dark:text-indigo-300 mb-2">{courseName}</p>

        {/* Summary line */}
        <p className="text-slate-700 dark:text-slate-300 mb-4">
          Found <span className="font-semibold">{totalCount}</span> deadline{totalCount !== 1 ? "s" : ""}
          {needsCheckCount > 0 && (
            <> · <span className="font-semibold">{needsCheckCount}</span> need{needsCheckCount !== 1 ? "" : "s"} your check</>
          )}
        </p>


        {replacing && replacing.kept > 0 && (
          <p className="mb-4 text-sm text-indigo-900 dark:text-indigo-100 bg-indigo-50 dark:bg-indigo-950 ring-1 ring-indigo-200 dark:ring-indigo-800 rounded-xl px-4 py-3">
            This replaces {replacing.name}&apos;s syllabus deadlines. Your {replacing.kept} added deadline
            {replacing.kept === 1 ? "" : "s"} stay{replacing.kept === 1 ? "s" : ""}.
          </p>
        )}

        {warnings.length > 0 && (
          <section aria-label="Warnings" className="mb-6 flex flex-col gap-2">
            {warnings.map((w, i) => (
              <div
                key={i}
                role="alert"
                className="text-sm text-amber-900 dark:text-amber-100 bg-amber-50 dark:bg-amber-950 ring-1 ring-amber-300 dark:ring-amber-700 rounded-xl px-4 py-3"
              >
                ⚠ {w}
              </div>
            ))}
          </section>
        )}

        <ul className="flex flex-col gap-4">
          {deadlines.map((d) => {
            const dateVal = dates[d.id] ?? "";
            const note = splitNote(d.note);
            const reviewBadge = d.needs_review
              ? dateVal === ""
                ? "Needs a date"
                : "Please check this date"
              : null;

            return (
              <li
                key={d.id}
                className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 p-6"
              >
                <div className="flex flex-wrap items-start gap-3 mb-3">
                  <label className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                    <input
                      type="checkbox"
                      checked={included[d.id] ?? true}
                      onChange={(e) => setIncluded(d.id, e.target.checked)}
                      aria-label={`Include "${d.title}"`}
                      className="rounded"
                    />
                    <span className="font-semibold">{d.title}</span>
                  </label>

                  <TypeChip type={d.type} />

                  {d.week != null && (
                    <span className="text-xs text-slate-500 dark:text-slate-400 self-center">
                      Week {d.week}
                    </span>
                  )}

                  {d.source === "weekly-rule" && (
                    <span className="inline-block px-2 py-0.5 text-xs font-semibold rounded-full bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200">
                      Date from your weekly rule
                    </span>
                  )}
                </div>

                <div className="mt-2">
                  <label
                    htmlFor={`date-${d.id}`}
                    className="block text-xs text-slate-600 dark:text-slate-400 mb-1"
                  >
                    Due date
                  </label>
                  <input
                    id={`date-${d.id}`}
                    type="date"
                    value={dateVal}
                    onChange={(e) => setDate(d.id, e.target.value)}
                    aria-label={`Due date for ${d.title}`}
                    className={inputDateClass}
                  />
                </div>

                {(reviewBadge !== null || note.description || note.warnings.length > 0) && (
                  <div className="mt-3 flex flex-col gap-1 items-start">
                    {note.description && (
                      <p className="text-sm text-slate-600 dark:text-slate-400">{note.description}</p>
                    )}
                    {note.warnings.map((w, i) => (
                      <p key={i} className="text-sm text-amber-800 dark:text-amber-300">⚠ {w}</p>
                    ))}
                    {reviewBadge !== null && (
                      <span className="inline-block px-2 py-0.5 text-xs font-semibold rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                        {reviewBadge}
                      </span>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      {/* Sticky save bar */}
      <div className="sticky bottom-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur border-t border-slate-200 dark:border-slate-800 px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center gap-4">
          <button
            type="button"
            onClick={handleSave}
            className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-5 py-2.5 font-semibold text-sm transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
          >
            Save my deadlines
          </button>
          <p role="status" aria-live="polite" className="text-sm text-slate-700 dark:text-slate-300 min-h-[1.25rem]">
            {saveMsg ?? ""}
          </p>
        </div>
      </div>
    </main>
  );
}
