# Bob prompts for Phase 1

Use one new chat per session. Copy each prompt as written.
After each session, add a row to `docs/BOB_LOG.md`.

## Session 1: Plan mode (about 1-2 Bobcoins)

```
/plan
Read AGENTS.md and docs/SPEC.md. The Next.js project (App Router,
TypeScript, Tailwind) is already set up, with Phaser installed.

Plan ONLY this first step. Do not write code yet.

1. Four pages with placeholder (fake) data and a simple shared nav:
   - /upload: upload a PDF or paste syllabus text (no processing yet)
   - /confirm: a list of deadlines with checkboxes and edit fields
   - /today: one "next step" card with Done, Not now, Rough day buttons
   - /world: an empty Phaser canvas placeholder (client-only)
2. A small server-side helper, lib/granite.ts, with one function
   askGranite(prompt) that supports two providers, chosen by
   process.env.AI_PROVIDER:
   - "ollama": local Granite via Ollama's HTTP API at OLLAMA_URL
     (default http://localhost:11434), model OLLAMA_MODEL (default granite4)
   - "watsonx": IBM Granite on watsonx.ai using WATSONX_API_KEY,
     WATSONX_PROJECT_ID, WATSONX_URL and WATSONX_MODEL_ID
   One server route, /api/ai-test, that calls askGranite with a short test
   prompt and returns the reply.

Placeholder data: use the NET-125 (Introduction to Networks) examples in
docs/sample-net125.json. Do not include any instructor names.

Constraints: minimal, no database, no login, no new libraries.
Save the plan to docs/PLAN.md as two parts (Part 1: pages, Part 2: route),
15 bullets or fewer in total.
```

Read docs/PLAN.md. If something is wrong, correct it in one short reply.

## Session 2: Code mode, new chat

```
/code
Build Part 1 of docs/PLAN.md (the four placeholder pages only).
Stop when `npm run dev` shows all four pages. List the files changed
in 5 lines or fewer.
```

## Session 3: Code mode, new chat

```
/code
Build Part 2 of docs/PLAN.md: lib/granite.ts and the /api/ai-test route.
Test with AI_PROVIDER=ollama (Ollama must be running locally).
Stop when opening /api/ai-test returns a reply from Granite.
Summarize in 5 lines or fewer.
```

## Coin-saving rules
- One task per chat. Start a new chat for each session.
- Always say when to stop.
- Undo with checkpoints instead of asking Bob to revert.
- Fix small things (text, colors) by hand.
- Use only Plan and Code modes for now.

---

# Bob prompts for Phase 2 (plan: docs/PLAN-PHASE2.md)

Same rules: new chat per session, Code mode, log usage after each.

## Session 4: guardrail code + tests (no AI)

```
/code
Read AGENTS.md, docs/SPEC.md and docs/PLAN-PHASE2.md.
Build Part A only: lib/syllabus/types.ts, validate.ts, date-check.ts,
weeks.ts and their *.test.ts files, the tsconfig change and the "test"
script. No new packages. Do not touch app/ or lib/granite.ts.
Stop when `npm test` passes. List files changed in 5 lines or fewer.
```

## Session 5: AI extraction + evals

```
/code
Read docs/PLAN-PHASE2.md. Build Part B only: extend lib/granite.ts,
add lib/syllabus/extract.ts, app/api/extract/route.ts and scripts/eval.ts
with an "eval" script. Use the prompt in docs/prompts/extract-deadlines.md
and the cases in docs/evals/. Test with AI_PROVIDER=ollama.
Stop when `npm run eval` prints a report for both cases.
Summarize in 5 lines or fewer, including the eval numbers.
```

## Session 6: connect /upload and /confirm

```
/code
Read docs/PLAN-PHASE2.md. Build Part C only: the /upload form and the
/confirm page reading the saved result, as described. Keep the existing
accessibility (labels, text badges, aria-current). No new packages.
Stop when pasting docs/evals/net125-syllabus.txt with start 2026-08-17,
end 2026-12-16, Sunday 23:59 shows the deadlines and the week warning on
/confirm. List files changed in 5 lines or fewer.
```

## Session 5 review fixes (paste in the SAME chat as Session 5, after it finishes)

```
Review fixes for Part B:
1. app/api/extract/route.ts: remove `export const dynamic = "force-dynamic"`.
   This project has Cache Components on, where `dynamic` is removed (see
   node_modules/next/dist/docs/.../route-segment-config/index.md) and would
   break `npm run build`. POST handlers are never prerendered anyway.
2. Default the prompt year to the start date's year, not today's year
   (a Spring 2027 syllabus uploaded in Nov 2026 must use 2027).
3. extract.ts: fill {{YEAR}} and {{SYLLABUS}} with a replacer function, so a
   "$" in the syllabus text can't trigger special replace patterns.
4. Move the route's pipeline (extract → weekly rule → week mismatch → mark
   weekly-rule items needs_review) into lib/syllabus/process.ts. The route
   and scripts/eval.ts both call it, so the eval tests the real pipeline
   (the NET-125 week warning must appear in the eval).
5. scripts/eval.ts: match expected items one-to-one (by expected due_date
   first, then title), so "Group presentation (day 1)" and "(day 2)" can
   both match. Report two numbers separately: "AI-invented dates caught by
   the check" and "wrong dates reaching the student" (date differs from
   expected and the item is not needs_review). Remove the unused runCase.
6. next.config.ts: add outputFileTracingIncludes so docs/prompts/** ships
   with the /api/extract route when the app is deployed.
Stop when npm test passes and npm run eval prints both cases.
```
