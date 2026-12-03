/**
 * Title-matching helpers shared by scripts/eval.ts and its tests.
 * Pure functions — no AI, no network.
 */

import type { CheckedDeadline } from "./types.ts";

export function normaliseTitle(t: string): string {
  return t
    .toLowerCase()
    // Remove "(day N)" annotations so "Group presentation (day 1)" matches "Group presentations"
    .replace(/\(\s*day\s*\d+\s*\)/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Split a title into word tokens, treating numbers as atomic tokens.
 * Strips a trailing "s" from each alphabetic token to unify plurals with singulars.
 * "Module 11" → ["module", "11"]
 * "Module 1" → ["module", "1"]
 * "presentations" → "presentation"
 */
export function titleWords(t: string): string[] {
  const tokens = normaliseTitle(t).match(/\d+|[a-z]+/g) ?? [];
  // Strip trailing "s" from alphabetic tokens (singular normalisation).
  // Guard: only strip if the remaining stem has at least 3 characters so
  // "as" does not become "a", etc.
  return tokens.map((tok) =>
    /^[a-z]+$/.test(tok) && tok.endsWith("s") && tok.length > 3
      ? tok.slice(0, -1)
      : tok
  );
}

/**
 * Returns true when the two titles share "most" words using whole-word matching.
 * Uses Jaccard similarity: |intersection| / |union| > 0.5 (strict majority).
 * Numbers must match exactly (so "Module 1" does NOT match "Module 11").
 */
export function titlesOverlap(a: string, b: string): boolean {
  const wa = titleWords(a);
  const wb = titleWords(b);
  if (wa.length === 0 || wb.length === 0) return false;
  const setA = new Set(wa);
  const setB = new Set(wb);
  const intersection = [...setA].filter((w) => setB.has(w)).length;
  const union = new Set([...wa, ...wb]).size;
  return intersection / union > 0.5;
}

/** Minimal shape needed for matching: title and optional due_date. */
export interface MatchableExpected {
  title: string;
  due_date?: string | null;
}

/**
 * Match expected items to actual items one-to-one.
 * Priority: exact due_date match first, then majority-word-overlap title match.
 * Each actual item is consumed at most once.
 */
export function matchOneToOne<T extends MatchableExpected>(
  expected: T[],
  actual: CheckedDeadline[]
): Map<T, CheckedDeadline> {
  const remaining = new Set(actual);
  const result = new Map<T, CheckedDeadline>();

  // Pass 1: match by due_date (when both expected and actual have a date)
  for (const exp of expected) {
    if (!exp.due_date) continue;
    for (const act of remaining) {
      if (act.due_date === exp.due_date) {
        result.set(exp, act);
        remaining.delete(act);
        break;
      }
    }
  }

  // Pass 2: match unmatched expected items by majority-word-overlap
  for (const exp of expected) {
    if (result.has(exp)) continue;
    for (const act of remaining) {
      if (titlesOverlap(exp.title, act.title)) {
        result.set(exp, act);
        remaining.delete(act);
        break;
      }
    }
  }

  // Pass 3: every word of the expected title appears in the actual title
  // (subset match — handles "Wireshark lab" ⊆ "Wireshark lab: capture HTTP traffic")
  for (const exp of expected) {
    if (result.has(exp)) continue;
    const expWords = titleWords(exp.title);
    if (expWords.length === 0) continue;
    for (const act of remaining) {
      const actWords = new Set(titleWords(act.title));
      if (expWords.every((w) => actWords.has(w))) {
        result.set(exp, act);
        remaining.delete(act);
        break;
      }
    }
  }

  return result;
}
