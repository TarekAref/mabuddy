# MaBuddy — Polish Plan (Dec 3-4)

**Goal:** fix the rough edges a judge would notice in a 3-minute demo.
No new features. Everything here was on the approved polish list.
**Target:** done by Fri Dec 4. Then project page and slides (Dec 5-6),
video (Dec 7-8), submit Dec 9.
**Rules:** no new packages; keep every guardrail and existing test; tests
use `node:test`; prompt examples must never come from `docs/evals/`.

---

## Part A — Logic and eval (pure code + tests)  → Bob Session 13

- [ ] **Input check — `lib/syllabus/input-check.ts`**
  `checkSyllabusInput({ text, startDate, endDate })` returns
  `string | null` (an error message for the student, or null if OK).
  Check in this order, first problem wins:
  1. Text shorter than 200 characters (after trimming):
     "This looks too short to be a syllabus. Paste the full schedule or
     the part that lists deadlines."
  2. Text longer than 40,000 characters:
     "This is very long. Paste just the schedule or deadlines section."
  3. No deadline signal: none of these words (whole word, any case):
     week, due, exam, quiz, assignment, midterm, final, lab, project,
     paper, module, chapter, schedule, syllabus — AND no date like
     "Feb 5", "Sept 6", "2/5":
     "This doesn't look like a syllabus. I couldn't find any weeks,
     dates or assignments. Check that you pasted the right text."
  4. endDate is not after startDate:
     "The course end date must be after the start date."
  Use it in two places: `app/api/extract/route.ts` (return 400 with the
  message, before calling Granite) and `app/upload/page.tsx` (show the
  message in the existing error box before sending, so the student
  doesn't wait for a slow AI call).
  Tests: each rule fires; both eval syllabi pass; a recipe or a news
  paragraph of 300+ characters fails rule 3; whole-word check ("labor"
  does not count as "lab").

- [ ] **Reason on every weekly-rule flag — `lib/syllabus/process.ts`**
  When the week-mismatch check fires, weekly-rule items are flagged with
  no note, so the badge has no reason. Add the note:
  "Date from your weekly rule - the number of weeks in your syllabus
  doesn't match your course dates, please check."
  Don't add the same note twice. Test: every needs_review item from
  processSyllabus has a non-empty note (use the existing test helpers;
  no AI call in tests).

- [ ] **Fairer eval matching — `lib/syllabus/match.ts`**
  Add a third pass to `matchOneToOne`: an expected item matches an
  actual item when every word of the expected title appears in the
  actual title (same `titleWords` rules, numbers exact). Example:
  "Wireshark lab" matches "Wireshark lab: capture HTTP traffic (week 6)".
  Keep it one-to-one and after the two existing passes.
  Tests: the example above matches; "Module 1" still does NOT match
  "Module 11 quiz"; one actual item can't match two expected items.

- [ ] **Prompt rules — `docs/prompts/extract-deadlines.md`**
  Add two rules (no examples from docs/evals/):
  - "Skip lines that only describe grading (like 'Participation 10%'
    or 'Grade scale: A = 90-100'). They are not deadlines."
  - "Keep titles short, as the syllabus names them. Put extra detail in
    note."
  Run `npm run eval` before and after; paste both EVAL SUMMARY blocks.
  Keep the change only if wrong dates reaching student stays 0.

- [ ] **Pin the Node version**
  Add `.nvmrc` containing `24` and `"engines": { "node": ">=24" }` to
  package.json. (The laptop runs Node 26 and this HP runs 24; both work.)

## Part B — Look and feel  → Bob Session 14

- [ ] **Dark mode contrast** — `app/globals.css` already switches to a
  dark background when the computer is in dark mode, but the pages use
  light-mode colors only (gray-700 text, yellow-50 boxes, gray-300
  borders), so some text is hard to read. Give every color class in
  `app/**/*.tsx` a `dark:` partner so text reaches 4.5:1 contrast:
  - gray-500/600/700 text → `dark:text-gray-300`; gray-800 → `dark:text-gray-200`
  - `bg-gray-100` → `dark:bg-gray-800`; gray-200/300 borders → `dark:border-gray-700`
  - yellow warning box and badges → `dark:bg-yellow-950 dark:text-yellow-100 dark:border-yellow-600`
  - `bg-blue-50` → `dark:bg-blue-950`; blue-700/800/900 text → `dark:text-blue-300`
  - red error box → `dark:bg-red-950 dark:text-red-200 dark:border-red-700`
  - form inputs and textareas → `dark:bg-gray-900 dark:text-gray-100`
  Buttons with white text on blue-700/green-700 are fine; leave them.
- [ ] **Island look** — in `app/components/PhaserCanvas.tsx`, draw a
  sandy edge under each unlocked island: one rounded rectangle 4px larger
  than the 10x6 grid on every side, sand color `0xE8D5A3`, drawn before
  the tiles. Locked islands stay a faint outline. No other drawing changes.

## Not doing (and why)

- **More than 6 landmarks on one island:** a semester rarely has more
  than 6 boss quests (exams and big projects). Logged as a known limit.
- **New features** (AI step breakdown, PDF upload, database): out of
  scope per docs/DECISIONS.md.

---

## Done when

- `npm test` passes with the new tests; `npm run build` passes.
- `npm run eval`: wrong dates reaching student = 0 on both cases.
- Pasting a recipe on /upload shows the "doesn't look like a syllabus"
  message right away, with no AI call.
- With Windows in dark mode, every page is easy to read.
