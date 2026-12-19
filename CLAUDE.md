# CLAUDE.md — MaBuddy

Claude Code reads this file automatically. The project rules live in AGENTS.md
(shared with other tools) and are imported here:

@AGENTS.md

## Working rules for Claude Code

- Current plan: `docs/PLAN-PHASE5.md`. Build only the part the task names.
- For any task touching more than 2 files, start in plan mode: list the files
  and functions you will change and wait for Tarek's OK.
- Logic goes in `lib/` as pure functions with `node:test` tests; UI stays thin.
  Never test a copy of the logic ("mirror tests"): import the real function.
- React: every hook at the top of the component, before any early return.
- Before saying a task is done, run and pass all four:
  `npm test`, `npx tsc --noEmit`, `npm run lint` (no new errors), `npm run build`.
  Paste the last lines of each.
- Do not run `npm run eval` unless asked (it needs Ollama and takes minutes).
- Ask before adding any dependency, changing `lib/granite.ts`, or changing the
  stored data format (localStorage keys or shapes).
- Never read or print `.env.local` or any secret. Never commit or push:
  Tarek reviews the diff and commits.
- Student data stays in the browser. A calendar-feed URL is a secret token:
  never log it or send it anywhere except the one server route that reads it.
- When done, list files changed in 6 lines or fewer and suggest a commit message.

## Feature review: think big, build small (decision #12)

Before planning any new feature, answer these in the plan, briefly:
1. Impact: which student problem does it solve, how often, how badly?
   What gets worse if we skip it?
2. Smallest version that delivers most of the value (one week or less).
3. Efficient build: reuse existing logic, no new library unless it saves real
   work, cheap to run (prefer static pages, little server or AI time).
4. Scale and trust: does it still work for 1,000 students? Privacy, accuracy,
   accessibility, and "AI suggests, code decides".
5. Proof: how we will measure that it worked (a number we can show).
6. Teach: one short "Developer note" for Tarek explaining the key idea.

