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
