#!/usr/bin/env node
/**
 * scripts/eval.ts — accuracy report for deadline extraction.
 * Run with: npm run eval
 *
 * For each case in docs/evals/:
 *   - calls processSyllabus (the real pipeline: extract → weekly rule → mismatch check)
 *   - matches expected items one-to-one (by due_date first, then title)
 *   - prints: found / missed / AI-invented dates caught / wrong dates reaching student
 */

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { processSyllabus } from "../lib/syllabus/process.ts";
import type { CheckedDeadline } from "../lib/syllabus/types.ts";

const EVALS_DIR = join(process.cwd(), "docs", "evals");

interface ExpectedDeadline {
  title: string;
  type?: string;
  due_date?: string | null;
  week?: number | null;
  note_contains?: string;
}

interface EvalCase {
  case: string;
  start_date?: string;
  end_date?: string;
  due_weekday?: number;
  due_time?: string;
  invented_dates_allowed?: number;
  expect_week_mismatch_warning?: boolean;
  deadlines: ExpectedDeadline[];
  optional?: ExpectedDeadline[];
}

function normaliseTitle(t: string): string {
  return t.toLowerCase().replace(/\s+/g, " ").trim();
}

/**
 * Split a title into word tokens, treating numbers as atomic tokens.
 * "Module 11" → ["module", "11"]
 * "Module 1" → ["module", "1"]
 */
function titleWords(t: string): string[] {
  return normaliseTitle(t).match(/\d+|[a-z]+/g) ?? [];
}

/**
 * Returns true when the two titles share "most" words using whole-word matching.
 * Uses Jaccard similarity: |intersection| / |union| > 0.5 (strict majority).
 * Numbers must match exactly (so "Module 1" does NOT match "Module 11").
 */
function titlesOverlap(a: string, b: string): boolean {
  const wa = titleWords(a);
  const wb = titleWords(b);
  if (wa.length === 0 || wb.length === 0) return false;
  const setA = new Set(wa);
  const setB = new Set(wb);
  const intersection = [...setA].filter((w) => setB.has(w)).length;
  const union = new Set([...wa, ...wb]).size;
  return intersection / union > 0.5;
}

/**
 * Match expected items to actual items one-to-one.
 * Priority: exact due_date match first, then majority-word-overlap title match.
 * Each actual item is consumed at most once.
 */
function matchOneToOne(
  expected: ExpectedDeadline[],
  actual: CheckedDeadline[]
): Map<ExpectedDeadline, CheckedDeadline> {
  const remaining = new Set(actual);
  const result = new Map<ExpectedDeadline, CheckedDeadline>();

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

  return result;
}

async function evalCase(
  syllabusPath: string,
  expectedPath: string
): Promise<{
  caseName: string;
  found: number;
  total: number;
  caughtInvented: number;
  wrongDateReachingStudent: number;
  wrongType: number;
}> {
  const syllabusText = readFileSync(syllabusPath, "utf8");
  const expected: EvalCase = JSON.parse(readFileSync(expectedPath, "utf8"));

  console.log(`\n${"=".repeat(60)}`);
  console.log(`Case: ${expected.case}`);
  console.log("=".repeat(60));

  if (!expected.start_date || !expected.end_date) {
    throw new Error(
      `Eval case "${expected.case}" is missing start_date or end_date. Add them to the expected JSON.`
    );
  }

  const startDate = expected.start_date;
  const endDate = expected.end_date;

  const { deadlines, warnings } = await processSyllabus(syllabusText, {
    startDate,
    endDate,
    dueWeekday: expected.due_weekday ?? 0,
    dueTime: expected.due_time ?? "23:59",
  });

  if (warnings.length > 0) {
    console.log("\nWarnings from pipeline:");
    for (const w of warnings) console.log(`  ⚠  ${w}`);
  }

  const required = expected.deadlines;
  const matches = matchOneToOne(required, deadlines);

  let found = 0;
  const missed: string[] = [];
  let wrongType = 0;

  for (const exp of required) {
    const match = matches.get(exp);
    if (!match) {
      missed.push(exp.title);
      continue;
    }
    found++;

    if (exp.type && match.type !== exp.type) {
      console.log(
        `  ✗ Type mismatch for "${exp.title}": expected "${exp.type}", got "${match.type}"`
      );
      wrongType++;
    }

    if (exp.due_date !== undefined && match.due_date !== exp.due_date) {
      console.log(
        `  ✗ Date mismatch for "${exp.title}": expected "${exp.due_date}", got "${match.due_date}"`
      );
    }

    if (exp.week !== undefined && match.week !== exp.week) {
      console.log(
        `  ✗ Week mismatch for "${exp.title}": expected ${exp.week}, got ${match.week}`
      );
    }

    if (exp.note_contains && !match.note?.includes(exp.note_contains)) {
      console.log(
        `  ✗ Note missing "${exp.note_contains}" for "${exp.title}": note="${match.note}"`
      );
    }
  }

  // AI-invented dates caught by the check: cleared by applyDateCheck
  const caughtInvented = deadlines.filter(
    (d) => d.needs_review && d.note?.includes("not in the syllabus")
  ).length;

  // Wrong dates reaching the student: date differs from expected AND item is NOT needs_review
  let wrongDateReachingStudent = 0;
  for (const exp of required) {
    if (exp.due_date === undefined) continue;
    const match = matches.get(exp);
    if (
      match &&
      match.due_date !== exp.due_date &&
      !match.needs_review
    ) {
      wrongDateReachingStudent++;
      console.log(
        `  ✗ Wrong date reaching student for "${exp.title}": expected "${exp.due_date}", got "${match.due_date}"`
      );
    }
  }

  console.log(`\nResults:`);
  console.log(`  Found:    ${found} / ${required.length}`);
  if (missed.length > 0) {
    console.log(`  Missed:   ${missed.join(", ")}`);
  }
  console.log(`  AI-invented dates caught by check:   ${caughtInvented}`);
  console.log(`  Wrong dates reaching student:        ${wrongDateReachingStudent}`);
  if (wrongType > 0) {
    console.log(`  Wrong types: ${wrongType}`);
  }

  if (expected.expect_week_mismatch_warning) {
    const hasWarning = warnings.some((w) => w.includes("weeks"));
    console.log(`  Week-mismatch warning: ${hasWarning ? "✓ present" : "✗ MISSING"}`);
  }

  if (expected.optional && expected.optional.length > 0) {
    const optMatches = matchOneToOne(expected.optional, deadlines);
    const optFound = expected.optional.filter((o) => optMatches.has(o)).length;
    console.log(`  Optional found: ${optFound} / ${expected.optional.length}`);
  }

  console.log(`\nAll extracted items (${deadlines.length}):`);
  for (const d of deadlines) {
    const flag = d.needs_review ? " ⚠" : "";
    const date = d.due_date ?? (d.week ? `week ${d.week}` : "no date");
    console.log(`  [${d.type.padEnd(12)}] ${d.title} — ${date}${flag}`);
  }

  return {
    caseName: expected.case.split("(")[0].trim(),
    found,
    total: required.length,
    caughtInvented,
    wrongDateReachingStudent,
    wrongType,
  };
}

async function main() {
  const files = readdirSync(EVALS_DIR);
  const syllabi = files.filter((f) => f.endsWith("-syllabus.txt")).sort();

  if (syllabi.length === 0) {
    console.error("No eval cases found in", EVALS_DIR);
    process.exit(1);
  }

  const results: Array<{
    caseName: string;
    found: number;
    total: number;
    caughtInvented: number;
    wrongDateReachingStudent: number;
    wrongType: number;
  }> = [];

  for (const syllabusFile of syllabi) {
    const base = syllabusFile.replace("-syllabus.txt", "");
    const expectedFile = `${base}-expected.json`;
    if (!files.includes(expectedFile)) {
      console.warn(`No expected file for ${syllabusFile}, skipping.`);
      continue;
    }
    const result = await evalCase(
      join(EVALS_DIR, syllabusFile),
      join(EVALS_DIR, expectedFile)
    );
    results.push(result);
  }

  console.log(`\n${"=".repeat(60)}`);
  console.log("EVAL SUMMARY");
  console.log("=".repeat(60));
  let grandFound = 0;
  let grandTotal = 0;
  let grandCaught = 0;
  let grandWrong = 0;
  for (const r of results) {
    const pct = r.total > 0 ? Math.round((r.found / r.total) * 100) : 0;
    console.log(
      `  ${r.caseName}: ${r.found}/${r.total} (${pct}%)` +
        `  caught=${r.caughtInvented}  wrong_reaching_student=${r.wrongDateReachingStudent}` +
        `  wrong_type=${r.wrongType}`
    );
    grandFound += r.found;
    grandTotal += r.total;
    grandCaught += r.caughtInvented;
    grandWrong += r.wrongDateReachingStudent;
  }
  console.log(
    `\n  Total: ${grandFound}/${grandTotal}` +
      `  AI-invented caught=${grandCaught}  wrong_reaching_student=${grandWrong}`
  );
  console.log("=".repeat(60));
}

main().catch((err) => {
  console.error("Eval failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
