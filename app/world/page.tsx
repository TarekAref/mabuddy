"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { loadProgress, loadQuests } from "@/lib/store";
import type { Progress, Quest } from "@/lib/quests/types";
import { worldLayout } from "@/lib/world/layout";
import PhaserCanvasLoader from "@/app/components/PhaserCanvasLoader";

type PageState =
  | { status: "loading" }
  | { status: "ready"; progress: Progress; nextBoss: string | null };

function findNextBoss(quests: Quest[]): string | null {
  // Dated boss quests first (sorted by date), then undated boss quests.
  const dated = quests
    .filter((q) => q.is_boss && !q.done && q.due_date !== null)
    .sort((a, b) => (a.due_date! < b.due_date! ? -1 : 1));
  if (dated.length > 0) return dated[0].title;

  const undated = quests.find((q) => q.is_boss && !q.done && q.due_date === null);
  return undated?.title ?? null;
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

  // Memoize so the Phaser game is not recreated on unrelated re-renders.
  // Must run before the early return to satisfy Rules of Hooks.
  const blocks = state.status === "ready" ? state.progress.blocks : undefined;
  const bossesDefeated =
    state.status === "ready" ? state.progress.bosses_defeated : undefined;
  const layout = useMemo(
    () =>
      blocks === undefined || bossesDefeated === undefined
        ? null
        : worldLayout(blocks, bossesDefeated),
    [blocks, bossesDefeated],
  );

  if (state.status === "loading" || layout === null) return null;

  const { progress, nextBoss } = state;

  return (
    <main className="max-w-3xl mx-auto p-8">
      <h1 className="text-2xl font-semibold mb-6">Your world</h1>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm text-gray-700 dark:text-gray-300 mb-8">
        <dt className="font-medium">Blocks earned</dt>
        <dd>{progress.blocks}</dd>
        <dt className="font-medium">Quests completed</dt>
        <dd>{progress.quests_completed}</dd>
        <dt className="font-medium">Bosses defeated</dt>
        <dd>{progress.bosses_defeated}</dd>
        <dt className="font-medium">Next boss quest</dt>
        <dd>
          {nextBoss !== null
            ? nextBoss
            : progress.bosses_defeated > 0
            ? "All bosses defeated!"
            : "No boss quests yet"}
        </dd>
      </dl>

      <PhaserCanvasLoader layout={layout} />
    </main>
  );
}
