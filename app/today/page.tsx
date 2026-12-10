"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { loadQuests, saveQuests, loadProgress, saveProgress } from "@/lib/store";
import { chooseNextStep, type NextStepResult } from "@/lib/quests/next-step";
import { completeStep } from "@/lib/quests/rewards";
import { notNow, roughDay } from "@/lib/quests/rough-day";
import type { Quest, Progress } from "@/lib/quests/types";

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
    };

export default function TodayPage() {
  const [state, setState] = useState<PageState>({ status: "loading" });
  const initRef = useRef(false);

  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;
    setState({
      status: "ready",
      quests: loadQuests(),
      progress: loadProgress(),
      msg: null,
      blocksEarned: null,
      pinnedStepId: null,
    });
  }, []);

  if (state.status === "loading") return null;

  const { quests, progress, msg, blocksEarned, pinnedStepId } = state;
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
  const hasUnfinishedSteps = quests.some(
    (q) => !q.done && q.steps.some((s) => !s.done)
  );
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
    });
  }

  function handleNotNow() {
    if (!next) return;
    const newQuests = notNow(quests, next.step.id, new Date());
    saveQuests(newQuests);
    setState({ status: "ready", quests: newQuests, progress, msg: null, blocksEarned: null, pinnedStepId: null });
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
    });
  }

  // Empty-state: nothing to show right now.
  if (!next) {
    const emptyMsg = allQuestsDone
      ? "All done for now — great work!"
      : "Nothing right now — snoozed tasks come back later.";
    return (
      <main className="max-w-2xl mx-auto p-8">
        <h1 className="text-2xl font-semibold mb-6">Today</h1>
        {/* roughDay with no step still shows its message */}
        <p role="status" className="text-gray-700 dark:text-gray-300">
          {msg ?? emptyMsg}
        </p>
      </main>
    );
  }

  return (
    <main className="max-w-2xl mx-auto p-8">
      <h1 className="text-2xl font-semibold mb-6">Today</h1>

      <div className="border border-gray-200 dark:border-gray-700 rounded p-6 flex flex-col gap-4">
        <p className="text-lg font-medium">{next.step.title}</p>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm text-gray-700 dark:text-gray-300">
          <dt className="font-medium">For</dt>
          <dd>{next.quest.title}</dd>
          <dt className="font-medium">Due</dt>
          <dd>{next.dueLabel}</dd>
          <dt className="font-medium">Estimated time</dt>
          <dd>{next.minutes} min</dd>
        </dl>

        <div className="flex gap-3 mt-2" role="group" aria-label="Step actions">
          <button
            type="button"
            className="px-4 py-2 rounded bg-green-600 text-white text-sm font-medium hover:bg-green-700"
            onClick={handleDone}
          >
            Done
          </button>
          <button
            type="button"
            className="px-4 py-2 rounded border border-gray-300 dark:border-gray-700 text-sm font-medium hover:bg-gray-100 dark:hover:bg-gray-800"
            onClick={handleNotNow}
          >
            Not now
          </button>
          <button
            type="button"
            className="px-4 py-2 rounded border border-gray-300 dark:border-gray-700 text-sm font-medium hover:bg-gray-100 dark:hover:bg-gray-800"
            onClick={handleRoughDay}
          >
            Rough day
          </button>
        </div>

        <p role="status" aria-live="polite" className="text-sm font-medium text-gray-800 dark:text-gray-200 mt-1 min-h-[1.25rem]">
          {msg ?? ""}
          {blocksEarned !== null && blocksEarned > 0 && (
            <>
              {" "}
              <Link href="/world" className="underline text-blue-700 dark:text-blue-300 hover:text-blue-900 dark:hover:text-blue-200">
                See your world
              </Link>
            </>
          )}
        </p>
      </div>
    </main>
  );
}
