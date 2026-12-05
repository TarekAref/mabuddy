# IBM Bob usage log

How IBM Bob was used to build MaBuddy, session by session. Each session
was one Bob task with a written prompt (see docs/BOB_PROMPTS.md), followed
by a code review and, where needed, a review-fix round in the same chat.
Screenshots of key sessions are in `docs/bob-screenshots/`. Full Bob
transcripts (exported from Bob) are in `docs/bob-transcripts/`.

**How we worked with Bob**
- Plan mode for the first design, Code mode for building.
- One task per chat, with a clear "stop when" condition to save Bobcoins.
- Every session was reviewed (code read, tests run, adversarial cases)
  before committing; review findings went back to Bob as a numbered list.
- Bob followed project rules in AGENTS.md and never read secrets
  (.bobignore).

| Date | Computer | Mode | Task | Bobcoins used | Result / notes |
|---|---|---|---|---|---|
| Nov 18 | Laptop | Plan | Session 1: plan the four screens + Granite helper | ~1% of trial (0.478) | Plan saved to docs/PLAN.md. Two wrong-folder starts (SpaceBNS, playground) |
| Nov 19 | Laptop | Code | Session 2: four placeholder pages with NET-125 data | 1.38 | All four pages load |
| Nov 19 | Laptop | — | Manual fix after code review: game canvas had zero height + race condition | 0 | Fixed by hand, no Bobcoins |
| Nov 19 | Laptop | Code | Session 3: lib/granite.ts + /api/ai-test | ? | Granite answered through the app (Phase 1 done). Bob read the Next.js 16 docs and correctly skipped `force-dynamic` |
| Nov 19 | Laptop | Code | Session 4: guardrail code (date check, weeks) + tests, then review fixes | ? | 33 → 40 tests; Bob caught its own UTC weekday bug. Review found "Feb 1" matching "Feb 11" |
| Nov 19 | Laptop | Code | Session 5: AI extraction, /api/extract, eval script | ? | 42 tests. First eval: PSYC 12/12, NET-125 5/12; guardrail caught the 1 AI-invented date |
| Nov 23 | HP | Code | Session 5 review fixes: shared pipeline, fair eval, build-safe route | 1.22 | 42 tests |
| Nov 23 | HP | Code | Session 5c: fixes from first eval (year check, flags, prompt rules) | 1.56 | 63 tests; wrong dates in report 10 → 0 |
| Nov 23 | HP | Code | Session 5d: weekly-rule guard, full-coverage eval, shared match module | 2.75 | 71 tests; unverified dates now measured |
| Nov 29 | HP | Code | Session 6: upload form + confirm page, then review fixes | 1.62 | Include checkbox, no pop-ups, correct badges |
| Nov 29 | HP | Code | Streaming fix for slow local Granite | 0.368 | No more 5-minute timeout; clear error messages |
| Nov 30 | HP | Code | Session 7: quest engine + tests, then review fixes | 2.83 | 118 → 124 tests; rough day keeps step order |
| Nov 30 | HP | Code | Session 9: store + Confirm/Today/World connected, fixes, no-guilt wording | 3.09 | Full flow works end to end |
| Nov 30 | HP | Code | Session 10: world layout + description | 0.596 | 160 tests |
| Nov 30 | HP | Code | Session 11: draw the world, drop-in animation, accessibility | 1.31 | 165 tests |
| Nov 30 | HP | Code | Session 12: islands unlock by blocks, boss landmarks (decision #6) | 1.36 | 186 tests |
| Dec 3 | HP | Code | Session 13: syllabus input check, reasons on all flags, fairer eval matching, prompt rules, Node pin; then review fixes (mirror test, route type guard) | ? | 205 tests. Bob skipped the eval (needed Ollama), so we ran it by hand |
| Dec 4 | HP | Code | Temperature 0 for Granite, remaining mirror tests replaced; review fix: runGuardrails keeps the guardrail order | ? | 206 tests. 4 eval runs: 67-100% found, 0 wrong dates reaching student every run |

**Totals:** 18 sessions (17 with Bob), 206 automated tests, 2 eval cases.
Bobcoins on the HP (10 sessions, Nov 23 - Nov 30): 16.70. Laptop sessions
(Nov 18-19): 0.478 + 1.38 known; Sessions 3-5 coins still to read from
Bob's task list on the laptop (the transcript export has no coin numbers). Usage read from Bob's task history on Dec 1.
