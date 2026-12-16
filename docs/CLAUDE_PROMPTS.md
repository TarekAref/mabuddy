# Claude Code prompts (Phase 5)

How to run a session: open a terminal in `C:\dev\mabuddy`, run `claude`, press
**Shift+Tab** until it shows plan mode, paste the prompt. Read the plan it
proposes, approve it, and let it build. When it reports done, send the summary
to Claude for review before committing.

## Session 16: multiple courses (Part A)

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
