# MaBuddy — Phase 3 Plan: quests and the Today screen

**Goal:** Confirmed deadlines become quests. The Today screen picks one small
next step, "Done" earns blocks, and "Rough day" calmly lightens the plan.
**Target:** done by Sun Nov 29 (Phase 4: world; Phase 5: online + video by
Dec 9).
**Principle:** plain code decides *what* to do next (reliable, testable);
the AI only helps break big work into steps, with a code fallback when the
AI fails. The app never does graded work for the student.
**Storage:** the browser (localStorage, wrapped in try/catch, falling back
to the NET-125 sample data). No database for the demo.

---

## Part A — Quest engine (pure code + tests)  → Bob Session 7

All in `lib/quests/`, no AI, no React, each with `node:test` tests.

- [ ] **`types.ts`** — `Quest` (id, deadlineId, title, type, due_date,
  is_boss, steps, done), `Step` (id, title, minutes, done, skipped_until),
  `Progress` (blocks, quests_completed, bosses_defeated, history).
  `is_boss` = type is exam, paper, project or presentation.
- [ ] **`from-deadlines.ts`** — `questsFromDeadlines(deadlines)`: one quest
  per confirmed deadline. Normal quests get one step ("Do: <title>", 30
  min). Boss quests get the fallback steps from `templates.ts` until the AI
  breakdown replaces them. Items without a due date are kept but sorted last
  and labelled "needs a date".
- [ ] **`templates.ts`** — fallback steps per type, e.g. paper: "Find 3
  sources" 30, "Outline" 25, "Draft section 1" 40, "Finish draft" 60,
  "Review and submit" 20; exam: "List topics" 15, "Review notes" 40,
  "Practice questions" 30, "Quick self-quiz" 15. Plans and practice only,
  never "write it for me".
- [ ] **`next-step.ts`** — `chooseNextStep(quests, now)`: the first unfinished,
  not-snoozed step of the quest with the earliest due date; ties → the
  shorter step. Returns the step, its quest, minutes and a friendly due
  label ("due Sunday, 11:59 PM", "due in 3 days"). Returns null when
  everything is done. Overdue work is still offered, never shown as a red
  list.
- [ ] **`rewards.ts`** — `completeStep(state, stepId)`: marks done, adds
  blocks (1 per 10 minutes, at least 1), completes the quest when all steps
  are done (+5 blocks), boss quest completion adds +15 and counts a boss.
  Never removes blocks.
- [ ] **`rough-day.ts`** — `roughDay(quests, now)`: snoozes every step
  that isn't due within 48 hours until tomorrow, and returns the smallest
  step due soonest (prefer 15 minutes or less) plus a kind message, e.g.
  "Tough day. Just this one small thing, then rest." `notNow(quests, stepId,
  now)`: snoozes that one step for 2 hours.
- [ ] **Tests** — earliest due date wins; ties pick the shorter step; snoozed
  steps are skipped; "needs a date" items come last; blocks math (10 min →
  1, 25 min → 3, boss bonus); rough day keeps work due within 48 hours and
  picks the smallest; everything done → null.

## Part B — AI step breakdown  → Bob Session 8

- [ ] **`docs/prompts/break-down-task.md`** — prompt: break ONE assignment
  into 3-6 small, concrete steps with minutes each; plan and practice only;
  never write, solve or answer the graded work.
- [ ] **`lib/quests/breakdown.ts`** — `breakDown(quest)`: askGranite with a
  JSON schema; code checks: 3-6 steps, minutes between 5 and 120, no empty
  titles, titles under 80 characters. Any failure → the template steps.
- [ ] **`app/api/breakdown/route.ts`** — POST `{ title, type, due_date }` →
  `{ steps, source: "ai" | "template" }`.
- [ ] Add a small eval case (a research paper and an exam) to
  `docs/evals/` checking step count, minutes range and no "write the paper"
  style steps.

## Part C — Screens  → Bob Session 9

- [ ] **`lib/store.ts`** (client) — load/save confirmed deadlines, quests and
  progress in localStorage, all reads and writes in try/catch, falling back
  to the NET-125 sample.
- [ ] **/confirm** "Save my deadlines" → `questsFromDeadlines`, save, then
  call /api/breakdown for each boss quest in the background.
- [ ] **/today** uses `chooseNextStep`; Done → `completeStep` and a short
  "+3 blocks" message; Not now → `notNow`; Rough day → `roughDay` and its
  message. A small "all done for now" state when nothing is left.
- [ ] **/world** stats read from progress (blocks, quests, next boss).

---

## Done when

- `npm test` passes, including the new quest tests.
- Confirming the NET-125 deadlines creates quests; /today shows one step;
  Done adds blocks that /world shows; Rough day shows one small step and a
  kind message; the Skills Final Exam is a boss quest with 3-6 steps.
