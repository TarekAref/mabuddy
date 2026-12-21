# Session 17 plan — course page, edit/add/delete, rename, undated banner

## Feature review (decision #12)
1. Impact: the AI gets dates wrong and many syllabi have none; an undated course never reaches Today. Skip it and students go back to Blackboard.
2. Smallest version: one course page with inline edit, plus a Today banner. No new storage.
3. Efficient: every edit goes through `saveCourseItems`; reuse `courseSummaries`, loadState/saveState and the /courses design classes. No dependencies, no server or AI time.
4. Scale and trust: browser only, so it costs nothing per student. The student decides every date. Labels on every input, keyboard only, focus moves to status messages.
5. Proof: count of undated deadlines across all courses (target 0 by Jan 7), shown in the banner.
6. Developer note: edits never write quests directly. We rebuild the course's deadline list and run it through `saveCourseItems`, the single path that keeps step progress safe.

## Steps
1. Save this plan to `docs/plans/session-17.md`.
2. `lib/courses/edit.ts` (new): `updateDeadline(state, courseId, id, patch)`, `deleteDeadline(state, courseId, id)`.
   - `addDeadline(state, courseId, input, now)`: source "student", id `<courseId>:student-<now in base36>`, with -2, -3 when two adds land in the same ms. Ids are never reused after a delete, because Session 18 uses them as calendar UIDs.
   - `renameCourse(state, courseId, name)` → `{ state } | { error }`. A blank name, or a name another course already uses, is rejected. The check skips the course being renamed, so "nos 130" → "NOS 130" is allowed.
   - A date change clears `needs_review` and removes the "Needs a date" note.
   - Ids already carry the course prefix and pass through `namespaceId`, so they are never prefixed twice.
2b. `lib/courses/merge.ts`: `keepStudentDeadlines(state, courseId, confirmed)` → confirmed + that course's existing source "student" deadlines (same ids, so `saveCourseItems` keeps their progress), plus `count`.
3. `lib/courses/summary.ts`: add `undatedBanners(state)` → `[{ courseId, name, count }]`, built on `courseSummaries`.
4. `lib/syllabus/notes.ts` (new): `splitNote(note)` → `{ description, warnings[] }`. It matches the known guardrail phrases and rewrites the window one to "The AI's date was outside your course dates, so it was removed." `process.ts` stays untouched.
5. `lib/syllabus/input-check.ts`: `suggestEndYear(start, end)` → the corrected end date or null (end 2026-05-10 with start 2027-01-07 → 2027-05-10).
6. `app/course/page.tsx` (new, `/course?id=`): editable name; "Needs a date" section first, then the dated deadlines; inline edit (title, type, date); delete with an inline confirm; "Add a deadline". After Save or Delete, focus moves to the `role="status"` message (ref, tabIndex -1). Every hook sits at the top. useSearchParams goes inside Suspense (I'll check the Next 16 docs first).
7. `app/courses/page.tsx`: each card links to its course page.
8. `app/today/page.tsx`: the banner, one line per course ("NOS 130 has 8 deadlines without a date. Add dates →"), in both the normal view and the empty state, above the step card or message.
9. `app/upload/page.tsx`: the end-before-start error offers "Did you mean May 10, 2027? [Use 2027]".
10. `app/confirm/page.tsx`: render `splitNote`, with the description and each warning on separate lines. Saving into an existing course goes through `keepStudentDeadlines`. When N > 0, show "This replaces <course>'s syllabus deadlines. Your N added deadlines stay."

## Tests (node:test, real imports)
- update, add, delete and rename leave other courses untouched and keep step progress on unchanged quests
- type change: that quest gets the new type's steps, other quests keep their progress
- delete: the deadline and its quest are gone, the rest are unchanged
- addDeadline: two adds in the same ms get `-2`; after a delete, a new add never reuses the old id; a date change clears needs_review
- renameCourse: a case-only change of its own name is allowed; another course's name and a blank name are rejected
- keepStudentDeadlines: re-confirming a course keeps its student deadlines and their step progress, drops the old syllabus ones, and returns the right count
- no edit ever produces a double prefix (no "net-126:net-126:item-0")
- `undatedBanners` counts per course and skips courses with 0
- `splitNote` on real `runGuardrails`/`applyWindowCheck` output (window, missing date, week mismatch, year-set notes)
- `suggestEndYear`: fixable typo, already valid, and unfixable cases

## Done when
- The four checks pass (`npm test`, `tsc`, `lint`, `build`); I paste the last lines of each.
- Manual: open a course from /courses, rename it, and the new name shows on /courses and the Today chip.
- Manual: give an undated deadline a date, the banner count drops and the step reaches Today.
- Manual: delete with confirm and Cancel; focus lands on the status message (keyboard only).
- Manual: add a deadline, re-upload the same course, and the Confirm notice shows; the added deadline stays.
- Manual: the banner shows in the Today empty state; Upload offers [Use 2027]; Confirm shows warnings on their own lines.
- Light and dark modes checked. No stored-data changes.
