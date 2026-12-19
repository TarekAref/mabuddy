# MaBuddy — Phase 5, Part 0: ready for spring (Dec 15 → Jan 7, 2027)

**Goal for spring 2027:** "I didn't miss a single deadline, and I never had to
open Blackboard to find out what's due." Tarek is user #1 (5 classes).
**Done when:** all 5 spring courses are loaded, checked and on Tarek's phone
calendar before classes start on **Jan 7, 2027**.
**Tooling:** Claude Code builds (rules in CLAUDE.md); Claude plans and reviews;
Tarek approves scope and commits.
**Not in Part 0:** PDF upload and class-material checkpoints (February),
Claude Haiku as a provider (decision #10), accounts and hosting (Phase 2),
any Blackboard automation beyond the calendar feed (decision #11).

| Week | Part | Build |
|---|---|---|
| Dec 15–21 | **A** | Multiple courses |
| Dec 22–28 | **B** | Edit/add/delete deadlines + "confirm all"; calendar export (.ics); Blackboard calendar feed |
| Dec 29–Jan 4 | **C** | Backup and restore; real spring syllabi loaded and added to evals |
| Jan 5–6 | — | Buffer |

---

## Part A — Multiple courses  → Claude Code Session 16

Today one syllabus replaces everything: deadline ids are `item-0, item-1, …`
for every syllabus, and Confirm overwrites all saved deadlines and quests.

**Data model (stored data change: approved here)**
- [ ] `lib/courses/types.ts`: `Course { id, name, startDate, endDate,
  dueWeekday, dueTime, createdAt }`. `name` is what the student types, e.g.
  "NET-125 Introduction to Networks".
- [ ] `CheckedDeadline` and `Quest` get `courseId: string`.
- [ ] Ids are namespaced at save time: deadline id `"<courseId>:item-3"`, so two
  courses never collide. Quest ids keep deriving from deadline ids.
- [ ] `lib/courses/ids.ts`: `makeCourseId(name, existingIds)` → short slug from
  the name, made unique ("net-125", "net-125-2").

**Pure logic (with tests)**
- [ ] `lib/courses/merge.ts`: `saveCourseItems(state, course, deadlines, quests)`
  replaces only that course's deadlines and quests and leaves every other course
  untouched. When the same course is saved again, a quest with the same id and
  title keeps its step progress (done, skipped_until).
- [ ] `removeCourse(state, courseId)` removes the course with its deadlines and
  quests. Blocks and progress history are never removed.
- [ ] `lib/courses/migrate.ts`: `migrateV1(raw)` turns today's stored data (no
  courses) into one course "My first course" (dates empty strings) and stamps
  every deadline and quest with its id. A schema version key
  `mabuddy_schema` = 2; migration runs once, on load.

**Store and pages**
- [ ] `lib/store.ts`: `loadCourses` / `saveCourses`, schema check + migration on
  load. Keep try/catch around every localStorage call.
- [ ] Upload: new required field **Course name** (first field). It travels with
  the result to Confirm.
- [ ] Confirm: heading "Check your deadlines — <course name>"; Save uses
  `saveCourseItems`, then goes to Today.
- [ ] New **/courses** page (and a "Courses" nav link): one card per course with
  its name, number of deadlines, next deadline, and "Remove". Remove asks inline
  ("Remove NET-125? Its deadlines and quests are deleted; your blocks stay."
  [Yes, remove] [Cancel]) — no browser pop-ups. An "Add a course" button goes to
  Upload. Empty state: "No courses yet. Add your first syllabus."
- [ ] Today: the step card shows the course name as a chip. The next step is
  still chosen across all courses (earliest due first).
- [ ] World: no change (blocks are for the whole semester).

**Tests**
- course ids unique ("NET-125" twice → "net-125", "net-125-2")
- saving course B leaves course A's deadlines and quests exactly as they were
- re-saving course A keeps done steps of matching quests
- two courses that both have `item-0` end up with different ids
- removeCourse keeps blocks and history
- migrateV1: old data → one course, every item stamped; running it on v2 data
  changes nothing

**Done when**
- Adding NET-125 and PSYC 101 shows both on /courses; Today picks the earliest
  step across both; removing one leaves the other intact.
- Data saved before this change still loads (as "My first course") with blocks
  and done steps kept.
- `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build` pass.

---

## Part B — Edit, calendar export, Blackboard feed  (detailed spec next week)
- Edit/add/delete a deadline on Confirm and on a course's page; source
  "student" for added ones; "These weekly dates look right — confirm all".
- Calendar export: one `.ics` file per course or for all (no library, plain
  text), each deadline an all-day event with a reminder 2 days before and the
  morning of. Imports into Google or Outlook calendar.
- Blackboard calendar feed: the student pastes their Blackboard iCal link; a
  server route fetches and parses it (simple parser, no library); MaBuddy
  matches feed events to deadlines by date and title words. Agreement clears
  the "please check" flag with the note "Confirmed by your Blackboard
  calendar"; disagreement shows both dates and asks. The link is stored only
  in the browser and never logged.
- Year-typo fix on Upload (found while testing Part A, Dec 18): when the course
  end date is before the start date, the error offers a one-click fix, e.g.
  "Did you mean May 10, 2027? [Use 2027]" (same month and day, next year after
  the start). Upload page only; no stored-data change. Pure helper in `lib/`
  with a test.
- Rename a course on the Courses page, so "My first course" from the
  migration can get its real name.

## Part C — Backup and real syllabi  (detailed spec in week 3)
- Backup: download all MaBuddy data as one JSON file; restore from it (with a
  preview and a confirm step). Reminder on Today if no backup in 14 days.
- Load Tarek's spring syllabi; add each (with an answer key, instructor names
  removed) to `docs/evals/`; run `npm run eval`; wrong dates reaching the
  student must stay 0.

## Measure from Jan 7 (weekly note in docs/DOGFOOD.md)
Deadlines missed (target 0) · days with at least one step done · minutes from
new syllabus to confirmed plan · AI dates that were wrong.
