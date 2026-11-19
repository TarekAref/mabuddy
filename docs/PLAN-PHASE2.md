# MaBuddy — Phase 2 Plan: read a real syllabus

**Goal:** A student pastes a syllabus, enters the course dates and their
weekly due rule, and gets a deadline list on /confirm that the AI found and
plain code checked.
**Target:** done by Mon Nov 24 (Phase 3: quests + Today; Phase 4: world;
Phase 5: online + video by Dec 9).
**Scope:** paste text only (PDF upload is a stretch goal, Part D). No
database: results are kept in the browser (sessionStorage) for the demo.
**Rules:** follow AGENTS.md and docs/SPEC.md (guardrails section).

---

## Part A — Guardrail code (no AI) + tests  → Bob Session 4

Pure functions in `lib/syllabus/`, each with tests that run without the AI.

- [ ] **`lib/syllabus/types.ts`** — `ExtractedDeadline` (title, type, due_date,
  week, weight_percent, note) and `CheckedDeadline` (adds id, needs_review,
  source: "syllabus" | "weekly-rule" | "student"). Types: quiz, exam,
  assignment, lab, paper, project, presentation, other.
- [ ] **`lib/syllabus/validate.ts`** — `parseModelOutput(text)`: pull the
  JSON array out of the model's reply (it may add words around it), drop
  items without a title, fix unknown types to "other", turn missing fields
  into null, reject dates that are not real `YYYY-MM-DD` dates.
- [ ] **`lib/syllabus/date-check.ts`** — `dateAppearsInText(isoDate, text)`:
  true if the syllabus mentions that date in any common form ("Feb 5",
  "February 5th", "2/5", "02/05/2027", "2027-02-05"; case-insensitive).
  `applyDateCheck(items, text)`: any due_date not found in the text becomes
  null, `needs_review: true`, note "AI suggested <date>, but it's not in the
  syllabus - please check."
- [ ] **`lib/syllabus/weeks.ts`** — `courseWeeks(start, end)` = days between
  the dates / 7, rounded (NET-125: 121 days → 17);
  `weekToDueDate(week, start, dueWeekday, dueTime)` (week 1 = first due
  weekday on or after the start date; e.g. start Mon 2026-08-17, Sunday →
  2026-08-23); `applyWeeklyRule(items, rule)` fills due_date for items that
  have a week but no date, with `source: "weekly-rule"`.
  `checkWeekMismatch(items, start, end)`: returns a warning when the highest
  week found is more than 2 below or 1 above courseWeeks (NET-125: 8 vs 17).
- [ ] **Tests** — `lib/syllabus/*.test.ts` using Node's built-in `node:test`
  and `node:assert` (no new packages). Use relative imports ending in `.ts`;
  add `"allowImportingTsExtensions": true` to tsconfig (safe: noEmit is on).
  Add script `"test": "node --test lib/"`. Cover: the NET-125 week dates
  (weeks 1-3 → Aug 23, Aug 30, Sep 6), the invented date (2026-09-10 not in
  text → cleared), "Feb 5" found, model output with extra words around JSON.

## Part B — AI extraction + evals  → Bob Session 5

- [ ] **`lib/granite.ts`** — extend `askGranite(prompt, options?)` with
  optional `system` message and `jsonSchema`. Ollama: pass the schema as
  `format`. watsonx (untested): ask for JSON in the system message.
  Also (from the Session 3 review): throw a clear error if Ollama's reply
  has no `message.content`, and if WATSONX_API_KEY is missing before
  calling IBM.
  Also (from the Session 4 review): date-check should accept a period
  after the month ("Feb. 5"), and validate should match types without
  caring about capitals ("Exam" → "exam"). Add a test for each.
- [ ] **`lib/syllabus/extract.ts`** — `extractDeadlines(text)`: loads the
  prompt from `docs/prompts/extract-deadlines.md`, calls askGranite with a
  JSON schema for an array of ExtractedDeadline, then runs
  parseModelOutput → applyDateCheck. Returns items + warnings.
- [ ] **`app/api/extract/route.ts`** — POST `{ text, startDate, endDate,
  dueWeekday, dueTime }` → runs extractDeadlines, applyWeeklyRule,
  checkWeekMismatch; returns `{ deadlines, warnings }`. Errors → 500 with a
  friendly message. Must not be cached.
  When checkWeekMismatch returns a warning, mark every weekly-rule item
  `needs_review: true` (the week dates are probably wrong, e.g. NET-125
  finals would land on Oct 11 instead of December).
- [ ] **Eval script** — `scripts/eval.ts`, run with `npm run eval`: for each
  case in `docs/evals/` (syllabus text + expected JSON), call
  extractDeadlines and print found / missed / invented dates / wrong types.
  This is our accuracy report for the judges.

## Part C — Connect the screens  → Bob Session 6

- [ ] **/upload** becomes a form (client component): syllabus textarea,
  course start date, end date, weekly due day + time (default Sunday 23:59),
  and a "Find my deadlines" button. Shows "Reading your syllabus…" while
  waiting (local Granite can take a minute). On success: save the result in
  sessionStorage and go to /confirm. On error: show the message, keep input.
- [ ] **/confirm** reads the saved result (falls back to the NET-125 sample
  data when there is none). Shows each warning at the top, e.g. "Your
  syllabus lists 8 weeks but your course runs 17. Check your weekly
  schedule." Items from the weekly rule show "Date from your weekly rule".
  A "Save my deadlines" button stores the checked items.

## Part D — Stretch: PDF upload  → only if A-C are done by Nov 23

- [ ] Add one package (`unpdf`) to turn a PDF into text on the server, then
  reuse the same flow. Ask before installing.

---

## Done when

- `npm test` passes.
- `npm run eval` shows the sample syllabus results (target: 11-12 of 12
  found, 0 invented dates reaching the student).
- Pasting the NET-125 syllabus with start 2026-08-17, end 2026-12-16,
  Sunday 23:59 gives week dates, the 8-vs-17 warning, and no invented dates.
