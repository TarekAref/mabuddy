"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { deadlines as sampleDeadlines } from "@/lib/sample-data";
import type { CheckedDeadline } from "@/lib/syllabus/types";
import { loadDeadlines, saveDeadlines, saveQuests } from "@/lib/store";
import { questsFromDeadlines } from "@/lib/quests/from-deadlines";

interface Result {
  deadlines: CheckedDeadline[];
  warnings: string[];
}

type PageState =
  | { status: "loading" }
  | {
      status: "ready";
      result: Result | null;
      dates: Record<string, string>;
      included: Record<string, boolean>;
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

function toChecked(d: (typeof sampleDeadlines)[number]): CheckedDeadline {
  return {
    id: d.id,
    title: d.title,
    type: d.type as CheckedDeadline["type"],
    due_date: d.due_date,
    week: d.week,
    weight_percent: d.weight_percent,
    note: d.note,
    needs_review: d.needs_review,
    source: "syllabus" as const,
  };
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

    // If we have a sessionStorage result use that; otherwise load from store / sample
    const deadlines: CheckedDeadline[] = result
      ? result.deadlines
      : loadDeadlines();

    setState({
      status: "ready",
      result,
      dates: buildDateMap(deadlines),
      included: buildIncludedMap(deadlines),
    });
  }, []);

  if (state.status === "loading") return null;

  const { result, dates, included } = state;
  const deadlines: CheckedDeadline[] = result
    ? result.deadlines
    : sampleDeadlines.map(toChecked);
  const warnings: string[] = result?.warnings ?? [];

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

    const quests = questsFromDeadlines(updated);

    try {
      saveDeadlines(updated);
      saveQuests(quests);
      router.push("/today");
    } catch {
      setSaveMsg("Could not save — please try again.");
    }
  }

  return (
    <main className="max-w-3xl mx-auto p-8">
      <h1 className="text-2xl font-semibold mb-2">Confirm deadlines</h1>
      {!result && (
        <p className="text-sm text-gray-500 dark:text-gray-300 mb-4">
          No syllabus result found — showing sample data.
        </p>
      )}

      {warnings.length > 0 && (
        <section aria-label="Warnings" className="mb-6 flex flex-col gap-2">
          {warnings.map((w, i) => (
            <div
              key={i}
              role="alert"
              className="text-sm text-yellow-900 dark:text-yellow-100 border border-yellow-400 dark:border-yellow-600 bg-yellow-50 dark:bg-yellow-950 rounded px-4 py-3"
            >
              {w}
            </div>
          ))}
        </section>
      )}

      <ul className="flex flex-col gap-4">
        {deadlines.map((d) => {
          const dateVal = dates[d.id] ?? "";
          const reviewBadge = d.needs_review
            ? dateVal === ""
              ? "Needs a date"
              : "Please check this date"
            : null;

          return (
            <li key={d.id} className="border border-gray-200 dark:border-gray-700 rounded p-4">
              <div className="flex flex-wrap items-start gap-3">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={included[d.id] ?? true}
                    onChange={(e) => setIncluded(d.id, e.target.checked)}
                    aria-label={`Include "${d.title}"`}
                  />
                  <span>{d.title}</span>
                </label>

                <span className="text-xs text-gray-500 dark:text-gray-300 self-center capitalize">{d.type}</span>

                {d.week != null && (
                  <span className="text-xs text-gray-500 dark:text-gray-300 self-center">Week {d.week}</span>
                )}

                {d.source === "weekly-rule" && (
                  <span className="inline-block px-2 py-0.5 text-xs font-semibold border border-blue-400 text-blue-800 dark:text-blue-300 bg-blue-50 dark:bg-blue-950 rounded">
                    Date from your weekly rule
                  </span>
                )}
              </div>

              <div className="mt-2">
                <label
                  htmlFor={`date-${d.id}`}
                  className="block text-xs text-gray-600 dark:text-gray-300 mb-1"
                >
                  Due date
                </label>
                <input
                  id={`date-${d.id}`}
                  type="date"
                  value={dateVal}
                  onChange={(e) => setDate(d.id, e.target.value)}
                  aria-label={`Due date for ${d.title}`}
                  className="text-sm border border-gray-300 dark:border-gray-700 rounded p-1 dark:bg-gray-900 dark:text-gray-100"
                />
              </div>

              {reviewBadge !== null && (
                <div className="mt-2">
                  {d.note && (
                    <p className="text-sm text-gray-700 dark:text-gray-300">{d.note}</p>
                  )}
                  <span className="inline-block mt-1 px-2 py-0.5 text-xs font-semibold border border-yellow-500 dark:border-yellow-600 text-yellow-800 dark:text-yellow-100 bg-yellow-50 dark:bg-yellow-950 rounded">
                    {reviewBadge}
                  </span>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <div className="mt-8 flex items-center gap-4">
        <button
          type="button"
          onClick={handleSave}
          className="px-5 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded"
        >
          Save my deadlines
        </button>
        <p role="status" aria-live="polite" className="text-sm text-gray-700 dark:text-gray-300 min-h-[1.25rem]">
          {saveMsg ?? ""}
        </p>
      </div>
    </main>
  );
}
