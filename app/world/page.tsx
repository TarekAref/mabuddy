"use client";

import { useEffect, useRef, useState } from "react";
import { loadProgress, loadQuests } from "@/lib/store";
import type { Progress, Quest } from "@/lib/quests/types";
import PhaserCanvasLoader from "@/app/components/PhaserCanvasLoader";

type PageState =
  | { status: "loading" }
  | { status: "ready"; progress: Progress; nextBoss: string | null };

function findNextBoss(quests: Quest[]): string | null {
  const bosses = quests
    .filter((q) => q.is_boss && !q.done && q.due_date !== null)
    .sort((a, b) => (a.due_date! < b.due_date! ? -1 : 1));
  return bosses[0]?.title ?? null;
}

export default function WorldPage() {
  const [state, setState] = useState<PageState>({ status: "loading" });
  const initRef = useRef(false);

  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;
    const progress = loadProgress();
    const quests = loadQuests();
    setState({ status: "ready", progress, nextBoss: findNextBoss(quests) });
  }, []);

  if (state.status === "loading") return null;

  const { progress, nextBoss } = state;

  return (
    <main className="max-w-3xl mx-auto p-8">
      <h1 className="text-2xl font-semibold mb-6">Your world</h1>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm text-gray-700 mb-8">
        <dt className="font-medium">Blocks earned</dt>
        <dd>{progress.blocks}</dd>
        <dt className="font-medium">Quests completed</dt>
        <dd>{progress.quests_completed}</dd>
        <dt className="font-medium">Bosses defeated</dt>
        <dd>{progress.bosses_defeated}</dd>
        <dt className="font-medium">Next boss quest</dt>
        <dd>{nextBoss ?? "None — all bosses defeated!"}</dd>
      </dl>

      <PhaserCanvasLoader />
    </main>
  );
}
