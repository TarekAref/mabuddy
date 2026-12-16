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
