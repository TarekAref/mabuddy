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
| Dec 22–28 | **B** | Course page (edit/add/delete, rename, undated banner); calendar export (.ics); school calendar feed |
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

## Part B — Fix, remind, sync  (Dec 22–28)

Order is by impact. Each session runs the feature review in CLAUDE.md.
Test finding (Dec 19): a course whose syllabus has no dates never reaches
Today (undated deadlines sort last), so **undated deadlines are the biggest
risk** and are fixed first.

### Session 17 — Course page: edit, add, delete, rename + undated banner (Dec 22–23)
Impact: the AI will be wrong sometimes and many syllabi have no dates; a fix
must take seconds, or the student goes back to checking Blackboard.
- [ ] Pure logic in `lib/courses/edit.ts` (tests): `updateDeadline`,
  `addDeadline` (source "student", id `<courseId>:student-<n>`),
  `deleteDeadline`, `renameCourse`. Each rebuilds that course's quests through
  `saveCourseItems`, so step progress is kept.
- [ ] Course page (e.g. `/course?id=net-126`, opened from each card on
  /courses): course name (editable), every deadline with title, type and date;
  undated ones first under "Needs a date"; edit inline, delete with an inline
  confirm, "Add a deadline". Changing a date clears "needs review".
- [ ] Today banner when any course has undated deadlines:
  "NOS 130 has 8 deadlines without a date. Add dates →" (one line per course,
  links to its course page). Shown above the step card.
- [ ] Year-typo fix on Upload: if the end date is before the start date, the
  error offers "Did you mean May 10, 2027? [Use 2027]". Pure helper with test.
- [ ] Confirm: when the AI's date was outside the course window, the note says
  so; put the description and the warning on separate lines.
Proof: undated deadlines across all courses (target 0 by Jan 7).

### Session 18 — Add to my calendar (.ics export) (Dec 24)
Impact: reminders on the student's phone for free, even when MaBuddy is closed;
no notification server to build or pay for.
- [ ] `lib/calendar/ics.ts` (tests): `buildIcs(courses, deadlines)` → plain
  text, no library. One all-day event per dated deadline: SUMMARY
  "<title> — <course>", DESCRIPTION with type and due time, stable
  `UID:<deadlineId>@mabuddy` (re-importing updates instead of duplicating in
  most apps), VALARM 2 days before and at 8 AM on the day. CRLF line endings,
  escaping of , ; \ and new lines, lines folded at 75 bytes. Undated deadlines
  are skipped and counted.
- [ ] Buttons on /courses: "Add all to my calendar" and one per course page.
  Shows "Skipped 3 deadlines without a date."
- [ ] Short how-to under the button. Google Calendar may ignore reminders inside
  imported files, so: create a calendar named "MaBuddy", turn on its event
  notifications, then import the file into it. Apple and Outlook keep the
  reminders.
Proof: Tarek's 5 spring courses on his phone with reminders before Jan 7.

### Session 19 — School calendar feed (Dec 26–28)
Think big: Blackboard, Canvas, Moodle and D2L all share the same iCal format,
so one reader makes MaBuddy work at almost any college. Blackboard Ultra:
Calendar → Calendar settings → Share Calendar → copy the link. One link covers
all courses, about one year back and one year ahead.
**Before this session:** a real sample. Tarek opens his link in Chrome, saves
the downloaded `.ics` as `private/calendar-sample.ics` (git-ignored, never
committed). The parser and the course matching are designed from it.
- [ ] `lib/calendar/parse-ics.ts` (tests): unfold lines; read VEVENT UID,
  SUMMARY, DESCRIPTION, CATEGORIES, DTSTART (date, UTC or TZID → local date).
- [ ] `lib/calendar/match-feed.ts` (tests, reuses `titlesOverlap` /
  `matchOneToOne` from `lib/syllabus/match.ts`). Per course deadline:
  **agree** (same date) → confirmed by calendar, "needs review" cleared;
  **fill** (deadline had no date) → date from the calendar;
  **conflict** → show both dates, the student picks;
  **new** (calendar item with no match in that course) → offer to add it.
  Nothing changes until the student approves the list (AI suggests, code
  decides, student confirms).
- [ ] `app/api/calendar-feed/route.ts`: fetches the link server-side (the
  browser can't, because of CORS). SSRF guard as a pure, tested function:
  https only, port 443, no IP-address hosts, no localhost or private/link-local
  addresses after DNS lookup, redirects only to the same host, 8 s timeout,
  2 MB limit, must look like iCal. The link is a secret: never logged, never
  stored on the server.
- [ ] Fallback with the same parser: "Upload a calendar file (.ics)" for
  schools whose link needs a login.
- [ ] UI on /courses: "School calendar" card — paste link, "Sync now", last
  synced, then the review list.
Proof: share of deadlines confirmed by the calendar; times Tarek opened
Blackboard to check what's due (weekly, target 0).

**Stored-data changes in Part B (need Tarek's approval before Session 17):**
1. `source` can also be `"calendar"` (a deadline found only in the calendar).
2. Deadlines get optional `confirmedBy: "calendar"`.
3. New key `mabuddy_calendar_feed` = `{ url, lastSyncedAt }`, browser only.
All three are additions; old data stays valid, so no migration is needed.

## Part C — Backup and real syllabi  (detailed spec in week 3)
- Backup: download all MaBuddy data as one JSON file; restore from it (with a
  preview and a confirm step). Reminder on Today if no backup in 14 days.
- Load Tarek's spring syllabi; add each (with an answer key, instructor names
  removed) to `docs/evals/`; run `npm run eval`; wrong dates reaching the
  student must stay 0.

## Measure from Jan 7 (weekly note in docs/DOGFOOD.md)
Deadlines missed (target 0) · days with at least one step done · minutes from
new syllabus to confirmed plan · AI dates that were wrong.
