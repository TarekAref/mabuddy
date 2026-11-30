"use client";

import { deadlines as sampleDeadlines } from "@/lib/sample-data";
import { questsFromDeadlines } from "@/lib/quests/from-deadlines";
import type { CheckedDeadline } from "@/lib/syllabus/types";
import type { Quest, Progress } from "@/lib/quests/types";

// Storage keys
const KEY_DEADLINES = "mabuddy_deadlines";
const KEY_QUESTS = "mabuddy_quests";
const KEY_PROGRESS = "mabuddy_progress";
const KEY_LAST_SEEN_BLOCKS = "mabuddy_last_seen_blocks";

// --- Fallback data ------------------------------------------------------------

function fallbackDeadlines(): CheckedDeadline[] {
  return sampleDeadlines.map((d) => ({
    id: d.id,
    title: d.title,
    type: d.type as CheckedDeadline["type"],
    due_date: d.due_date,
    week: d.week,
    weight_percent: d.weight_percent,
    note: d.note,
    needs_review: d.needs_review,
    source: "syllabus" as const,
  }));
}

function fallbackQuests(): Quest[] {
  return questsFromDeadlines(fallbackDeadlines());
}

const DEFAULT_PROGRESS: Progress = {
  blocks: 0,
  quests_completed: 0,
  bosses_defeated: 0,
  history: [],
};

// --- Deadlines ---------------------------------------------------------------

export function loadDeadlines(): CheckedDeadline[] {
  try {
    const raw = localStorage.getItem(KEY_DEADLINES);
    if (raw) return JSON.parse(raw) as CheckedDeadline[];
  } catch {
    // ignore
  }
  return fallbackDeadlines();
}

export function saveDeadlines(deadlines: CheckedDeadline[]): void {
  try {
    localStorage.setItem(KEY_DEADLINES, JSON.stringify(deadlines));
  } catch {
    // ignore — storage may be full or unavailable
  }
}

// --- Quests ------------------------------------------------------------------

export function loadQuests(): Quest[] {
  try {
    const raw = localStorage.getItem(KEY_QUESTS);
    if (raw) return JSON.parse(raw) as Quest[];
  } catch {
    // ignore
  }
  return fallbackQuests();
}

export function saveQuests(quests: Quest[]): void {
  try {
    localStorage.setItem(KEY_QUESTS, JSON.stringify(quests));
  } catch {
    // ignore
  }
}

// --- Progress ----------------------------------------------------------------

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY_PROGRESS);
    if (raw) return JSON.parse(raw) as Progress;
  } catch {
    // ignore
  }
  return { ...DEFAULT_PROGRESS };
}

export function saveProgress(progress: Progress): void {
  try {
    localStorage.setItem(KEY_PROGRESS, JSON.stringify(progress));
  } catch {
    // ignore
  }
}

// --- Last seen blocks --------------------------------------------------------

export function loadLastSeenBlocks(): number {
  try {
    const raw = localStorage.getItem(KEY_LAST_SEEN_BLOCKS);
    if (raw !== null) return parseInt(raw, 10) || 0;
  } catch {
    // ignore
  }
  return 0;
}

export function saveLastSeenBlocks(count: number): void {
  try {
    localStorage.setItem(KEY_LAST_SEEN_BLOCKS, String(count));
  } catch {
    // ignore
  }
}
