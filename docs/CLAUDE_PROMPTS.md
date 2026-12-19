# Claude Code prompts (Phase 5)

How to run a session: open a terminal in `C:\dev\mabuddy`, run `claude`, press
**Shift+Tab** until it shows plan mode, paste the prompt. Read the plan it
proposes, approve it, and let it build. When it reports done, send the summary
to Claude for review before committing.

## Session 16: multiple courses (Part A)

(Built directly by Claude in the chat on Dec 17–18, commit b8689df; kept for the record.)

```
Read CLAUDE.md, docs/SPEC.md and docs/PLAN-PHASE5.md.
Build Part A only: multiple courses. Follow the data model, pure logic,
store/page changes and tests exactly as listed in the plan. The stored-data
change and the migration are approved there; nothing else in lib/granite.ts
or the guardrails changes. No new dependencies.
First show me your plan: files to add or change and the functions in each.
Stop when npm test, npx tsc --noEmit, npm run lint (no new errors) and
npm run build all pass; paste the last lines of each. Don't commit.
List files changed in 6 lines or fewer and suggest a commit message.
```

## Session 17: course page, edit/add/delete, rename, undated banner (Part B)

```
Read CLAUDE.md, docs/PLAN-PHASE5.md (Part B, Session 17) and
docs/DECISIONS.md #12 and #13.
Build Session 17 only. Start with the feature review from CLAUDE.md (6 short
answers), then your plan: files to add or change and the functions in each.
Wait for my OK before writing code.
Rules for this session:
- Pure logic in lib/courses/edit.ts with node:test tests that import the real
  functions. Every edit goes through saveCourseItems so step progress is kept.
- Reuse what exists: loadState/saveState, courseSummaries, the design classes
  on app/courses/page.tsx (light + dark, focus-visible rings). No new
  dependencies. No pop-ups (no alert/confirm): inline confirms only.
- Only these stored-data changes are allowed now: source "student" for added
  deadlines (already valid). Do not add the calendar fields yet (Session 19).
- Don't touch lib/granite.ts or the guardrails in lib/syllabus/process.ts.
Stop when npm test, npx tsc --noEmit, npm run lint and npm run build all pass;
paste the last lines of each. Don't commit. List files changed in 6 lines or
fewer and suggest a commit message.
```

