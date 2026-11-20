#!/usr/bin/env node
/**
 * scripts/eval.ts — accuracy report for deadline extraction.
 * Run with: npm run eval
 *
 * For each case in docs/evals/:
 *   - calls extractDeadlines on the syllabus text
 *   - compares against the expected JSON
 *   - prints: found / missed / invented dates / wrong types
 */

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { extractDeadlines } from "../lib/syllabus/extract.ts";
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
  year?: number;
  start_date?: string;
  end_date?: string;
  invented_dates_allowed?: number;
  expect_week_mismatch_warning?: boolean;
  deadlines: ExpectedDeadline[];
  optional?: ExpectedDeadline[];
}

function normaliseTitle(t: string): string {
  return t.toLowerCase().replace(/\s+/g, " ").trim();
}

function findMatch(
  expected: ExpectedDeadline,
  actual: CheckedDeadline[]
): CheckedDeadline | undefined {
  const expTitle = normaliseTitle(expected.title);
  return actual.find((a) => normaliseTitle(a.title).includes(expTitle) ||
    expTitle.includes(normaliseTitle(a.title)));
}

function runCase(caseName: string, syllabus: string, expected: EvalCase): void {
  console.log(`\n${"=".repeat(60)}`);
  console.log(`Case: ${expected.case}`);
  console.log("=".repeat(60));
}

async function evalCase(
  syllabusPath: string,
  expectedPath: string
): Promise<{ found: number; total: number; invented: number; wrongType: number; caseName: string }> {
  const syllabusText = readFileSync(syllabusPath, "utf8");
  const expected: EvalCase = JSON.parse(readFileSync(expectedPath, "utf8"));

  console.log(`\n${"=".repeat(60)}`);
  console.log(`Case: ${expected.case}`);
  console.log("=".repeat(60));

  let { deadlines, warnings } = await extractDeadlines(syllabusText, expected.year);

  if (warnings.length > 0) {
    console.log("\nWarnings from extraction:");
    for (const w of warnings) console.log(`  ⚠  ${w}`);
  }

  const required = expected.deadlines;
  let found = 0;
  const missed: string[] = [];
  let wrongType = 0;

  for (const exp of required) {
    const match = findMatch(exp, deadlines);
    if (!match) {
      missed.push(exp.title);
      continue;
    }
    found++;

    // Check type
    if (exp.type && match.type !== exp.type) {
      console.log(`  ✗ Type mismatch for "${exp.title}": expected "${exp.type}", got "${match.type}"`);
      wrongType++;
    }

    // Check due_date expectation
    if (exp.due_date !== undefined && match.due_date !== exp.due_date) {
      console.log(`  ✗ Date mismatch for "${exp.title}": expected "${exp.due_date}", got "${match.due_date}"`);
    }

    // Check week
    if (exp.week !== undefined && match.week !== exp.week) {
      console.log(`  ✗ Week mismatch for "${exp.title}": expected ${exp.week}, got ${match.week}`);
    }

    // Check note_contains
    if (exp.note_contains && !match.note?.includes(exp.note_contains)) {
      console.log(`  ✗ Note missing "${exp.note_contains}" for "${exp.title}": note="${match.note}"`);
    }
  }

  // Count invented dates: dates that were NOT cleared by applyDateCheck but
  // also don't appear in the syllabus (needs_review due to invented date note)
  const inventedDates = deadlines.filter(
    (d) => d.needs_review && d.note?.includes("not in the syllabus")
  );
  const allowedInvented = expected.invented_dates_allowed ?? 0;

  console.log(`\nResults:`);
  console.log(`  Found:    ${found} / ${required.length}`);
  if (missed.length > 0) {
    console.log(`  Missed:   ${missed.join(", ")}`);
  }
  console.log(`  Invented dates reaching student: ${inventedDates.length} (allowed: ${allowedInvented})`);
  if (inventedDates.length > 0) {
    for (const d of inventedDates) {
      console.log(`    - "${d.title}": ${d.note}`);
    }
  }
  if (wrongType > 0) {
    console.log(`  Wrong types: ${wrongType}`);
  }

  if (expected.expect_week_mismatch_warning) {
    const hasWarning = warnings.some((w) => w.includes("weeks"));
    console.log(`  Week-mismatch warning: ${hasWarning ? "✓ present" : "✗ MISSING"}`);
  }

  // Optional items (informational, not counted)
  if (expected.optional && expected.optional.length > 0) {
    const optFound = expected.optional.filter((opt) => findMatch(opt, deadlines));
    console.log(`  Optional found: ${optFound.length} / ${expected.optional.length}`);
  }

  // Show all extracted items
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
    invented: inventedDates.length,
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
    invented: number;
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

  // Summary report
  console.log(`\n${"=".repeat(60)}`);
  console.log("EVAL SUMMARY");
  console.log("=".repeat(60));
  let grandFound = 0;
  let grandTotal = 0;
  let grandInvented = 0;
  for (const r of results) {
    const pct = r.total > 0 ? Math.round((r.found / r.total) * 100) : 0;
    console.log(
      `  ${r.caseName}: ${r.found}/${r.total} (${pct}%)  invented=${r.invented}  wrong_type=${r.wrongType}`
    );
    grandFound += r.found;
    grandTotal += r.total;
    grandInvented += r.invented;
  }
  console.log(`\n  Total: ${grandFound}/${grandTotal}  invented=${grandInvented}`);
  console.log("=".repeat(60));
}

main().catch((err) => {
  console.error("Eval failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
