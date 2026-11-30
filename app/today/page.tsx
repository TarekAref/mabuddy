"use client";

import { useEffect, useRef, useState } from "react";
import { loadQuests, saveQuests, loadProgress, saveProgress } from "@/lib/store";
import { chooseNextStep } from "@/lib/quests/next-step";
import { completeStep } from "@/lib/quests/rewards";
import { notNow, roughDay } from "@/lib/quests/rough-day";
import type { Quest } from "@/lib/quests/types";
import type { Progress } from "@/lib/quests/types";

type PageState =
  | { status: "loading" }
  | { status: "ready"; quests: Quest[]; progress: Progress; msg: string | null };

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
    });
  }, []);

  if (state.status === "loading") return null;

  const { quests, progress, msg } = state;
  const now = new Date();
  const next = chooseNextStep(quests, now);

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
    setState({ status: "ready", quests: newQuests, progress: newProgress, msg: `+${earned} block${earned !== 1 ? "s" : ""}` });
  }

  function handleNotNow() {
    if (!next) return;
    const newQuests = notNow(quests, next.step.id, new Date());
    saveQuests(newQuests);
    setState({ status: "ready", quests: newQuests, progress, msg: null });
  }

  function handleRoughDay() {
    const result = roughDay(quests, new Date());
    saveQuests(result.quests);
    setState({ status: "ready", quests: result.quests, progress, msg: result.message });
  }

  if (!next) {
    return (
      <main className="max-w-2xl mx-auto p-8">
        <h1 className="text-2xl font-semibold mb-6">Today</h1>
        <p className="text-gray-700" role="status">
          All done for now — great work! Check back tomorrow.
        </p>
      </main>
    );
  }

  return (
    <main className="max-w-2xl mx-auto p-8">
      <h1 className="text-2xl font-semibold mb-6">Today</h1>

      <div className="border border-gray-200 rounded p-6 flex flex-col gap-4">
        <p className="text-lg font-medium">{next.step.title}</p>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm text-gray-700">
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
            className="px-4 py-2 rounded border border-gray-300 text-sm font-medium hover:bg-gray-100"
            onClick={handleNotNow}
          >
            Not now
          </button>
          <button
            type="button"
            className="px-4 py-2 rounded border border-gray-300 text-sm font-medium hover:bg-gray-100"
            onClick={handleRoughDay}
          >
            Rough day
          </button>
        </div>

        {msg && (
          <p role="status" className="text-sm font-medium text-gray-800 mt-1">
            {msg}
          </p>
        )}
      </div>
    </main>
  );
}
