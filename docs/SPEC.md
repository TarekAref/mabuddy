# MaBuddy: demo spec

## Goal
A student uploads a syllabus, the AI (IBM Granite) finds every deadline, the
student confirms them, the deadlines become quests, and finishing a quest earns
blocks that grow the student's own block world.

## Who it is for
College students who struggle to keep track of deadlines, start work, or
recover after falling behind. Designed with ADHD in mind. No diagnosis needed.

## Demo flow (the only thing we build for Dec 10)
1. `/upload`: upload a PDF or paste syllabus text.
2. `/confirm`: the AI's list of deadlines (title, type, due date, weight).
   The student checks, edits or removes each one before saving.
3. `/today`: one "next step" card with a time estimate and three buttons:
   Done, Not now, Rough day (the AI re-plans the week calmly).
4. `/world`: a simple 2D block world (Phaser). Finishing a quest earns blocks;
   big assignments are "boss" quests that unlock a new area.

## AI jobs (all on the server, using IBM Granite: local via Ollama while building, watsonx.ai when online)
- Extract deadlines from syllabus text as structured JSON.
- Break a big assignment into small steps with time estimates.
- Re-plan the week after "Rough day".

## Real syllabi often have no dates (learned from testing)
Many syllabi list work by week ("Week 3: Modules 4, 6 and 7") and say "see
Blackboard for due dates". So:
- The AI returns `week` when there is no exact date, and never guesses a date.
- The student sets a weekly due rule once (example: "every Sunday, 11:59 PM")
  plus the course start date.
- Plain code (not AI) converts week numbers into real due dates.
- Relative deadlines (example: "by the 10% mark") are shown as a note for the
  student to fill in.
- The syllabus calendar may be a generic template (example: 8 units listed for
  a 16-week course). If the number of weeks doesn't match the course dates,
  ask the student instead of guessing.
- Let the student paste their LMS weekly schedule (Blackboard, Canvas), which
  is usually the most accurate source of due dates.

## Guardrails around the AI (learned from testing Granite on a real syllabus)
Testing showed the AI can invent a date even when told not to, skip fields,
and miss a schedule mismatch. So plain code (not AI) checks every answer:
1. Date check: if an AI `due_date` does not appear in the syllabus text, set it
   to null and mark the item "needs a date - please check".
2. Format check: request structured JSON output (JSON schema) from the model,
   then validate it in code and fill missing optional fields with null.
3. Mismatch check: compare the course length in weeks (from the course dates)
   with the highest `week` the AI found; if they differ, ask the student.
4. The student confirms the final list (see Rules).

## Rules
- The student confirms every AI-extracted deadline before it is saved.
- The AI never writes graded work; it plans, breaks down and quizzes.
- Accessible: clear fonts, high contrast, reduce-motion option, no guilt-heavy
  overdue lists.
- No real student data in the demo. Use `docs/sample-syllabus.txt`.

## Out of scope for the demo
Login, choosing majors or classes, internships, videos, phone app, 3D world,
token trading, Roblox.

## Update — Phase 5 (Dec 2026)
After the challenge, MaBuddy is being built for real daily use, starting with
Tarek's spring 2027 semester. Multiple courses, deadline editing, calendar
export and a Blackboard calendar feed are now in scope: see
`docs/PLAN-PHASE5.md`, which overrides "Out of scope" above where they differ.
