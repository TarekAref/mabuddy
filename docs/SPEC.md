# AI Semester Mentor: demo spec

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

## AI jobs (all on the server, using IBM Granite on watsonx.ai)
- Extract deadlines from syllabus text as structured JSON.
- Break a big assignment into small steps with time estimates.
- Re-plan the week after "Rough day".

## Rules
- The student confirms every AI-extracted deadline before it is saved.
- The AI never writes graded work; it plans, breaks down and quizzes.
- Accessible: clear fonts, high contrast, reduce-motion option, no guilt-heavy
  overdue lists.
- No real student data in the demo. Use `docs/sample-syllabus.txt`.

## Out of scope for the demo
Login, choosing majors or classes, internships, videos, phone app, 3D world,
token trading, Roblox.
