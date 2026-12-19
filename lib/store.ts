"use client";

import type { CheckedDeadline } from "@/lib/syllabus/types";
import type { Quest, Progress } from "@/lib/quests/types";
import { migrate } from "@/lib/courses/migrate";
import { SCHEMA_VERSION, type Course, type CourseState } from "@/lib/courses/types";

// Storage keys
const KEY_SCHEMA = "mabuddy_schema";
const KEY_COURSES = "mabuddy_courses";
const KEY_DEADLINES = "mabuddy_deadlines";
const KEY_QUESTS = "mabuddy_quests";
const KEY_PROGRESS = "mabuddy_progress";
const KEY_LAST_SEEN_BLOCKS = "mabuddy_last_seen_blocks";

const DEFAULT_PROGRESS: Progress = {
  blocks: 0,
  quests_completed: 0,
  bosses_defeated: 0,
  history: [],
};

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? null : (JSON.parse(raw) as T);
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore — storage may be full or unavailable
  }
}

// --- Courses, deadlines and quests -------------------------------------------

/**
 * Load all courses with their deadlines and quests. Data saved before courses
 * existed is migrated once (see lib/courses/migrate.ts) and written back.
 */
export function loadState(): CourseState {
  const schema = readJson<number>(KEY_SCHEMA);
  const { state, changed } = migrate(
    {
      schema,
      courses: readJson<Course[]>(KEY_COURSES),
      deadlines: readJson<CheckedDeadline[]>(KEY_DEADLINES),
      quests: readJson<Quest[]>(KEY_QUESTS),
    },
    new Date().toISOString()
  );
  if (changed) saveState(state);
  return state;
}

export function saveState(state: CourseState): void {
  writeJson(KEY_COURSES, state.courses);
  writeJson(KEY_DEADLINES, state.deadlines);
  writeJson(KEY_QUESTS, state.quests);
  writeJson(KEY_SCHEMA, SCHEMA_VERSION);
}

export function loadCourses(): Course[] {
  return loadState().courses;
}

export function loadQuests(): Quest[] {
  return loadState().quests;
}

/** Save quests only (used by Today after Done / Not now / Rough day). */
export function saveQuests(quests: Quest[]): void {
  writeJson(KEY_QUESTS, quests);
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
