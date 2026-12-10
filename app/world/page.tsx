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

interface StatTileProps {
  value: string | number;
  label: string;
}

function StatTile({ value, label }: StatTileProps) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 p-6 flex flex-col gap-1">
      <span className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
        {value}
      </span>
      <span className="text-sm text-slate-700 dark:text-slate-300">{label}</span>
    </div>
  );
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

  const nextBossLabel =
    nextBoss !== null
      ? nextBoss
      : progress.bosses_defeated > 0
      ? "All bosses defeated!"
      : "No boss quests yet";

  return (
    <main className="min-h-screen bg-gradient-to-b from-indigo-50 to-slate-50 dark:from-slate-950 dark:to-slate-950 dark:bg-slate-950">
      <div className="max-w-3xl mx-auto px-4 py-10">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-8">
          Your world
        </h1>

        {/* Stat tiles: 2×2 on mobile, 4 across on desktop */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          <StatTile value={progress.blocks} label="Blocks earned" />
          <StatTile value={progress.quests_completed} label="Quests done" />
          <StatTile value={progress.bosses_defeated} label="Bosses defeated" />
          <StatTile value={nextBossLabel} label="Next boss quest" />
        </div>

        <PhaserCanvasLoader layout={layout} />
      </div>
    </main>
  );
}
