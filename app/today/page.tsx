"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { loadState, saveQuests, loadProgress, saveProgress } from "@/lib/store";
import { chooseNextStep, type NextStepResult } from "@/lib/quests/next-step";
import { completeStep } from "@/lib/quests/rewards";
import { notNow, roughDay } from "@/lib/quests/rough-day";
import type { Quest, Progress } from "@/lib/quests/types";
import Steps from "@/app/components/Steps";
import { undatedBanners, type UndatedBanner } from "@/lib/courses/summary";

/** "NOS 130 has 8 deadlines without a date. Add dates →", one line per course. */
function UndatedBannerList({ banners }: { banners: UndatedBanner[] }) {
  if (banners.length === 0) return null;
  return (
    <section
      aria-label="Deadlines without a date"
      className="bg-amber-50 dark:bg-amber-950 ring-1 ring-amber-300 dark:ring-amber-700 rounded-2xl p-4 mb-4"
    >
      <ul className="flex flex-col gap-1">
        {banners.map((b) => (
          <li key={b.courseId} className="text-sm text-amber-900 dark:text-amber-100">
            {b.name} has {b.count} deadline{b.count === 1 ? "" : "s"} without a date.{" "}
            <Link
              href={`/course?id=${encodeURIComponent(b.courseId)}`}
              className="font-semibold underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Add dates →
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

type PageState =
  | { status: "loading" }
  | {
      status: "ready";
      quests: Quest[];
      progress: Progress;
      msg: string | null;
      /** If the last Done earned blocks, how many. Used to show "See your world". */
      blocksEarned: number | null;
      /** Step pinned by roughDay until Done or Not now clears it. */
      pinnedStepId: string | null;
      /** Course id → course name, for the course chip. */
      courseNames: Record<string, string>;
      /** Courses with undated deadlines, for the banner. */
      banners: UndatedBanner[];
    };

export default function TodayPage() {
  const [state, setState] = useState<PageState>({ status: "loading" });
  const initRef = useRef(false);

  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;
    const loaded = loadState();
    setState({
      status: "ready",
      quests: loaded.quests,
      progress: loadProgress(),
      msg: null,
      blocksEarned: null,
      pinnedStepId: null,
      courseNames: Object.fromEntries(loaded.courses.map((c) => [c.id, c.name])),
      banners: undatedBanners(loaded),
    });
  }, []);

  if (state.status === "loading") return null;

  const { quests, progress, msg, blocksEarned, pinnedStepId, courseNames, banners } = state;
  const now = new Date();

  // Resolve what to show: pinned step (from roughDay) or the normal next step.
  let next: NextStepResult | null = chooseNextStep(quests, now);

  if (pinnedStepId !== null) {
    // Find the pinned step in current quests (may be snoozed but we still show it).
    for (const quest of quests) {
      const step = quest.steps.find((s) => s.id === pinnedStepId && !s.done);
      if (step) {
        next = {
          step,
          quest,
          minutes: step.minutes,
          dueLabel: quest.due_date
            ? chooseNextStep([quest], now)?.dueLabel ?? "needs a date"
            : "needs a date",
        };
        break;
      }
    }
  }

  // Determine empty-state kind.
  const allQuestsDone = quests.every((q) => q.done);

  function handleDone() {
    if (!next) return;
    const { quests: newQuests, progress: newProgress } = completeStep(
      quests,
      progress,
      next.step.id,
      new Date()
    );
    const earned = newProgress.blocks - progress.blocks;
    saveQuests(newQuests);
    saveProgress(newProgress);
    setState({
      status: "ready",
      quests: newQuests,
      progress: newProgress,
      msg: `+${earned} block${earned !== 1 ? "s" : ""}`,
      blocksEarned: earned,
      pinnedStepId: null,
      courseNames,
      banners,
    });
  }

  function handleNotNow() {
    if (!next) return;
    const newQuests = notNow(quests, next.step.id, new Date());
    saveQuests(newQuests);
    setState({ status: "ready", quests: newQuests, progress, msg: null, blocksEarned: null, pinnedStepId: null, courseNames, banners });
  }

  function handleRoughDay() {
    const result = roughDay(quests, new Date());
    saveQuests(result.quests);
    setState({
      status: "ready",
      quests: result.quests,
      progress,
      msg: result.message,
      blocksEarned: null,
      pinnedStepId: result.step?.id ?? null,
      courseNames,
      banners,
    });
  }

  const secondaryBtn =
    "px-4 py-2.5 rounded-xl ring-1 ring-slate-300 dark:ring-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2";

  // Empty-state: nothing to show right now.
  if (!next) {
    const emptyMsg = quests.length === 0
      ? "No courses yet. Add a syllabus and your first step shows up here."
      : allQuestsDone
      ? "All done for now — great work!"
      : "Nothing right now — snoozed tasks come back later.";
    return (
      <main className="min-h-screen bg-gradient-to-b from-indigo-50 to-slate-50 dark:from-slate-950 dark:to-slate-950 dark:bg-slate-950">
        <div className="max-w-2xl mx-auto px-4 py-10">
          <Steps current={3} />
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-1">
            Today
          </h1>
          <p className="text-slate-700 dark:text-slate-300 mb-8">One small step. That&apos;s all.</p>
          <UndatedBannerList banners={banners} />
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 p-6">
            <p role="status" className="text-slate-700 dark:text-slate-300">
              {msg ?? emptyMsg}
            </p>
            {quests.length === 0 && (
              <Link
                href="/upload"
                className="inline-block mt-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-5 py-2.5 font-semibold text-sm focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
              >
                Add a syllabus
              </Link>
            )}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-indigo-50 to-slate-50 dark:from-slate-950 dark:to-slate-950 dark:bg-slate-950">
      <div className="max-w-2xl mx-auto px-4 py-10">
        <Steps current={3} />

        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-1">
          Today
        </h1>
        <p className="text-slate-700 dark:text-slate-300 mb-8">One small step. That&apos;s all.</p>
        <UndatedBannerList banners={banners} />

        {/* Step card — the main focus */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 p-6 flex flex-col gap-4">
          <p className="text-2xl font-bold text-slate-900 dark:text-white leading-snug">
            {next.step.title}
          </p>

          <p className="text-slate-700 dark:text-slate-300">
            For: <span className="font-semibold">{next.quest.title}</span>
          </p>

          {/* Chips: course, due label, time */}
          <div className="flex flex-wrap gap-2">
            {next.quest.courseId && courseNames[next.quest.courseId] && (
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200">
                {courseNames[next.quest.courseId]}
              </span>
            )}
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200">
              {next.dueLabel}
            </span>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200">
              ⏱ {next.minutes} min
            </span>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap gap-3 mt-2" role="group" aria-label="Step actions">
            <button
              type="button"
              className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
              onClick={handleDone}
            >
              Done
            </button>
            <button
              type="button"
              className={secondaryBtn}
              onClick={handleNotNow}
            >
              Not now
            </button>
            <button
              type="button"
              className={secondaryBtn}
              onClick={handleRoughDay}
            >
              Rough day
            </button>
          </div>

          {/* Status: blocks earned + world link */}
          <p role="status" aria-live="polite" className="text-sm font-medium text-slate-800 dark:text-slate-200 mt-1 min-h-[1.5rem] flex items-center gap-2 flex-wrap">
            {msg && blocksEarned !== null && blocksEarned > 0 && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200 text-xs font-semibold">
                {msg}
              </span>
            )}
            {msg && (blocksEarned === null || blocksEarned === 0) && (
              <span>{msg}</span>
            )}
            {blocksEarned !== null && blocksEarned > 0 && (
              <Link
                href="/world"
                className="underline text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-indigo-200 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 rounded"
              >
                See your world
              </Link>
            )}
          </p>
        </div>
      </div>
    </main>
  );
}
