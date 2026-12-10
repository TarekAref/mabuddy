# Bob prompts for Phase 1

Use one new chat per session. Copy each prompt as written.
After each session, add a row to `docs/BOB_LOG.md`.

## Session 1: Plan mode (about 1-2 Bobcoins)

```
/plan
Read AGENTS.md and docs/SPEC.md. The Next.js project (App Router,
TypeScript, Tailwind) is already set up, with Phaser installed.

Plan ONLY this first step. Do not write code yet.

1. Four pages with placeholder (fake) data and a simple shared nav:
   - /upload: upload a PDF or paste syllabus text (no processing yet)
   - /confirm: a list of deadlines with checkboxes and edit fields
   - /today: one "next step" card with Done, Not now, Rough day buttons
   - /world: an empty Phaser canvas placeholder (client-only)
2. A small server-side helper, lib/granite.ts, with one function
   askGranite(prompt) that supports two providers, chosen by
   process.env.AI_PROVIDER:
   - "ollama": local Granite via Ollama's HTTP API at OLLAMA_URL
     (default http://localhost:11434), model OLLAMA_MODEL (default granite4)
   - "watsonx": IBM Granite on watsonx.ai using WATSONX_API_KEY,
     WATSONX_PROJECT_ID, WATSONX_URL and WATSONX_MODEL_ID
   One server route, /api/ai-test, that calls askGranite with a short test
   prompt and returns the reply.

Placeholder data: use the NET-125 (Introduction to Networks) examples in
docs/sample-net125.json. Do not include any instructor names.

Constraints: minimal, no database, no login, no new libraries.
Save the plan to docs/PLAN.md as two parts (Part 1: pages, Part 2: route),
15 bullets or fewer in total.
```

Read docs/PLAN.md. If something is wrong, correct it in one short reply.

## Session 2: Code mode, new chat

```
/code
Build Part 1 of docs/PLAN.md (the four placeholder pages only).
Stop when `npm run dev` shows all four pages. List the files changed
in 5 lines or fewer.
```

## Session 3: Code mode, new chat

```
/code
Build Part 2 of docs/PLAN.md: lib/granite.ts and the /api/ai-test route.
Test with AI_PROVIDER=ollama (Ollama must be running locally).
Stop when opening /api/ai-test returns a reply from Granite.
Summarize in 5 lines or fewer.
```

## Coin-saving rules
- One task per chat. Start a new chat for each session.
- Always say when to stop.
- Undo with checkpoints instead of asking Bob to revert.
- Fix small things (text, colors) by hand.
- Use only Plan and Code modes for now.

---

# Bob prompts for Phase 2 (plan: docs/PLAN-PHASE2.md)

Same rules: new chat per session, Code mode, log usage after each.

## Session 4: guardrail code + tests (no AI)

```
/code
Read AGENTS.md, docs/SPEC.md and docs/PLAN-PHASE2.md.
Build Part A only: lib/syllabus/types.ts, validate.ts, date-check.ts,
weeks.ts and their *.test.ts files, the tsconfig change and the "test"
script. No new packages. Do not touch app/ or lib/granite.ts.
Stop when `npm test` passes. List files changed in 5 lines or fewer.
```

## Session 5: AI extraction + evals

```
/code
Read docs/PLAN-PHASE2.md. Build Part B only: extend lib/granite.ts,
add lib/syllabus/extract.ts, app/api/extract/route.ts and scripts/eval.ts
with an "eval" script. Use the prompt in docs/prompts/extract-deadlines.md
and the cases in docs/evals/. Test with AI_PROVIDER=ollama.
Stop when `npm run eval` prints a report for both cases.
Summarize in 5 lines or fewer, including the eval numbers.
```

## Session 6: connect /upload and /confirm

```
/code
Read docs/PLAN-PHASE2.md. Build Part C only: the /upload form and the
/confirm page reading the saved result, as described. Keep the existing
accessibility (labels, text badges, aria-current). No new packages.
Stop when pasting docs/evals/net125-syllabus.txt with start 2026-08-17,
end 2026-12-16, Sunday 23:59 shows the deadlines and the week warning on
/confirm. List files changed in 5 lines or fewer.
```

## Session 5 review fixes (paste in the SAME chat as Session 5, after it finishes)

```
Review fixes for Part B:
1. app/api/extract/route.ts: remove `export const dynamic = "force-dynamic"`.
   This project has Cache Components on, where `dynamic` is removed (see
   node_modules/next/dist/docs/.../route-segment-config/index.md) and would
   break `npm run build`. POST handlers are never prerendered anyway.
2. Default the prompt year to the start date's year, not today's year
   (a Spring 2027 syllabus uploaded in Nov 2026 must use 2027).
3. extract.ts: fill {{YEAR}} and {{SYLLABUS}} with a replacer function, so a
   "$" in the syllabus text can't trigger special replace patterns.
4. Move the route's pipeline (extract → weekly rule → week mismatch → mark
   weekly-rule items needs_review) into lib/syllabus/process.ts. The route
   and scripts/eval.ts both call it, so the eval tests the real pipeline
   (the NET-125 week warning must appear in the eval).
5. scripts/eval.ts: match expected items one-to-one (by expected due_date
   first, then title), so "Group presentation (day 1)" and "(day 2)" can
   both match. Report two numbers separately: "AI-invented dates caught by
   the check" and "wrong dates reaching the student" (date differs from
   expected and the item is not needs_review). Remove the unused runCase.
6. next.config.ts: add outputFileTracingIncludes so docs/prompts/** ships
   with the /api/extract route when the app is deployed.
Stop when npm test passes and npm run eval prints both cases.
```

## Session 5c: fixes from the first eval run (new chat)

```
/code
Read docs/PLAN-PHASE2.md. Fix what the first `npm run eval` found.
Code (lib/syllabus):
1. process.ts: course-window check. A due_date outside startDate-14 days
   to endDate+14 days: if the same month/day falls inside the window in
   another year, use that year (code decides the year, not the AI) and
   add "Year set from your course dates" to the note; otherwise clear it
   and mark needs_review. Test: 2026-01-29 with a Spring 2027 course
   becomes 2027-01-29.
2. process.ts: every item still without a due_date ends with
   needs_review: true and the note "Needs a date - please check."
3. date-check.ts: when clearing an invented date, ADD to the existing
   note instead of replacing it (keep "by the 10% mark").
Prompt (docs/prompts/extract-deadlines.md):
4. One item per week line: keep ranges together ("NetAcad Modules 8 to
   10" is ONE item, never split into separate modules).
5. Items listed on a week line (like the final exams on Week 8) get
   that week number.
6. Readings, modules and homework are "assignment"; proposal, outline
   and draft are "paper". Give one example of each.
7. One line with two dates becomes two items: "<title> (day 1)" and
   "<title> (day 2)".
Eval (scripts/eval.ts):
8. Title matching uses whole words and exact numbers ("Module 1" must
   not match "Module 11"); count a match when most words overlap.
9. A case without start_date/end_date must stop with an error instead
   of using default dates.
Add tests for 1-3 and 8. Stop when npm test passes and npm run eval
runs. Paste the EVAL SUMMARY lines in your final message.
```

---

# Bob prompts for Phase 3 (plan: docs/PLAN-PHASE3.md)

New chat per session, Code mode, log usage after each.

## Session 7: quest engine + tests (no AI, no screens)

```
/code
Read AGENTS.md and docs/PLAN-PHASE3.md.
Build Part A only: lib/quests/types.ts, templates.ts, from-deadlines.ts,
next-step.ts, rewards.ts, rough-day.ts and a *.test.ts file for each.
Pure functions: no React, no AI, no new packages, no changes to app/.
Pass `now` as a parameter (never read the clock inside the functions) so
the tests are repeatable.
Stop when `npm test` passes. List files changed in 5 lines or fewer.
```

## Session 8: AI step breakdown

```
/code
Read docs/PLAN-PHASE3.md. Build Part B only: the break-down prompt file,
lib/quests/breakdown.ts with code checks and template fallback,
app/api/breakdown/route.ts (no `export const dynamic`) and one eval case.
Test with AI_PROVIDER=ollama.
Stop when npm test passes and the eval case runs.
Summarize in 5 lines or fewer.
```

## Session 9: connect Confirm, Today and World

```
/code
Read docs/PLAN-PHASE3.md. Build Part C only: lib/store.ts and the changes
to /confirm, /today and /world as described. Keep the existing
accessibility (labels, real buttons, aria-current, text not color alone).
No new packages.
Stop when: confirming deadlines creates quests, /today shows one step,
Done adds blocks shown on /world, and Rough day shows one small step.
List files changed in 5 lines or fewer.
```

## Session 5d: close the weekly-rule gap (new chat)

```
/code
Read docs/PLAN-PHASE2.md. The second eval found a wrong date reaching
the student: Granite gave "Group presentations" week 14 instead of the
exact dates (April 21 and 23), and the weekly rule turned week 14 into
Sunday 2027-04-25. The eval did not count it because the item was not
matched to the answer key.
1. lib/syllabus/process.ts: if any item has a due_date taken from the
   syllabus (source "syllabus"), mark every weekly-rule item
   needs_review with the note "Date from your weekly rule - this syllabus
   also lists exact dates, please check." Add a test.
2. docs/prompts/extract-deadlines.md: add the rule "When a line gives a
   week AND exact dates, use the exact dates as due_date (and still fill
   week)." Do not add examples taken from docs/evals/.
3. scripts/eval.ts: add a line "Unverified dates reaching student": items
   not matched to the answer key that have a due_date and are not
   needs_review; list them. Include it in the summary.
4. scripts/eval.ts: when comparing titles, ignore "(day N)" and a plural
   "s" ("Group presentations" matches "Group presentation (day 1)").
   Add a test.
Stop when npm test passes and npm run eval runs. Paste the EVAL SUMMARY.
```

---

# Bob prompts for Phase 4 (plan: docs/PLAN-PHASE4.md)

## Session 10: world layout + tests (no Phaser, no React)

```
/code
Read AGENTS.md and docs/PLAN-PHASE4.md.
Build Part A only: lib/world/layout.ts, lib/world/describe.ts and a
*.test.ts file for each, covering every case listed under Tests.
Pure functions, no new packages, no changes to app/.
Stop when `npm test` passes. List files changed in 5 lines or fewer.
```

## Session 11: draw the world

```
/code
Read AGENTS.md and docs/PLAN-PHASE4.md.
Build Part B only: PhaserCanvas draws the layout from lib/world, new
blocks drop in (no animation with prefers-reduced-motion), last seen
blocks saved via lib/store.ts, the description as aria-label and visible
text, /world passes the layout, and /today links "See your world".
Keep the cancelled flag and cleanup in PhaserCanvas. No new packages.
Stop when the pages build and npm test passes.
List files changed in 5 lines or fewer.
```

## Session 12: islands unlock by blocks, bosses add landmarks

```
/code
Read AGENTS.md, docs/DECISIONS.md (#6) and the "Update — decision #6"
section at the end of docs/PLAN-PHASE4.md. Build exactly that: the
layout and description changes with their tests, then the drawing
changes in app/components/PhaserCanvas.tsx (landmarks, island names,
"Locked — N more blocks"). In app/world/page.tsx, wrap the layout in
useMemo keyed on blocks and bossesDefeated so the game does not restart
on re-render. Keep the cancelled flag, cleanup and reduced-motion check.
No new packages.
Stop when npm test passes and the pages build.
List files changed in 5 lines or fewer.
```

---

# Bob prompts for polish (plan: docs/PLAN-POLISH.md)

## Session 13: input check, flag reasons, fairer eval, prompt rules, Node pin

```
/code
Read AGENTS.md and docs/PLAN-POLISH.md.
Build Part A only, in the order listed: input check (lib + route +
upload page), the weekly-rule note in process.ts, the third matching
pass in match.ts, the two prompt rules, and the Node pin.
Add the tests listed for each. No new packages.
Run `npm run eval` before the prompt change and after it.
Stop when npm test passes and the pages build. Paste both EVAL SUMMARY
blocks and list files changed in 5 lines or fewer.
```

## Session 14: dark mode and island edges

```
/code
Read AGENTS.md and docs/PLAN-POLISH.md.
Build Part B only: dark: partners for every color class in app/**/*.tsx
using the mapping in the plan, and the sandy island edge in
app/components/PhaserCanvas.tsx. Do not change layout, wording or logic.
Keep the cancelled flag, cleanup and reduced-motion check.
Stop when the pages build and npm test passes.
List files changed in 5 lines or fewer.
```

---

# Bob prompts for UI polish (plan: docs/PLAN-UI-POLISH.md)

## Session 15A: pages

```
/code
Read AGENTS.md and docs/PLAN-UI-POLISH.md.
Build the font fix, the design system and Part A only (Nav, Steps,
Upload, Confirm, Today). Styling and presentational JSX only: no changes
in lib/ and no changes to how data is loaded, saved or chosen. Keep every
label, role, aria attribute and keyboard behavior. Every color gets a
dark: partner. No new packages.
Stop when npm test, npx tsc --noEmit and npm run build all pass; paste
the last 3 lines of each. List files changed in 6 lines or fewer.
```

## Session 15B: world

```
/code
Read AGENTS.md and docs/PLAN-UI-POLISH.md.
Build Part B only: stat tiles, canvas wrapper with no blank bands, and
the canvas colors in app/components/PhaserCanvas.tsx. No logic changes.
Keep the drop-in animation, reduced-motion check, cancelled flag,
cleanup, role="img" and its description.
Stop when npm test, npx tsc --noEmit and npm run build all pass; paste
the last 3 lines of each. List files changed in 4 lines or fewer.
```
