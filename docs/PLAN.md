# MaBuddy — Step 1 Plan

**Goal:** Stand up four placeholder pages with a shared nav, plus a
server-side `askGranite` helper and a smoke-test API route.  
**Scope:** UI scaffolding only — no real file processing, no AI calls
from the UI, no database, no authentication.  
**Approach:** Use App Router conventions already in place; keep all new
code in `app/` and `lib/`; reuse Tailwind for styling; treat Phaser
as a client-only dynamic import. Follow AGENTS.md (accessibility rules).

---

## Part 1 — Pages & Shared Nav

- [ ] **`lib/sample-data.ts`** — typed data module  
  Imports `docs/sample-net125.json` and exports typed data that matches
  the JSON exactly: `course`, `deadlines`, `today` and `world`.
  Each deadline keeps all its fields (`title`, `type`, `due_date`,
  `week`, `weight_percent`, `note`, `needs_review`) plus a generated
  `id`. `due_date`, `week`, `weight_percent` and `note` can be null.
  No instructor names. `/confirm`, `/today` and `/world` all import from
  here; Phase 2 swaps in real data in one place.

- [ ] **Shared nav component** (`app/components/Nav.tsx`)  
  Renders four links: Upload, Confirm, Today, World, inside a `<nav>`
  with an accessible label. Marks the current page with
  `aria-current="page"`.
  Imported into `app/layout.tsx` and placed inside `<body>` above
  `{children}`. Preserve existing layout content: `<html lang="en">`,
  Geist fonts, `globals.css` import, and `metadata` title "MaBuddy".

- [ ] **`/upload` page** (`app/upload/page.tsx`)  
  A file `<input accept=".pdf">` and a `<textarea>` for pasting syllabus
  text, each with a visible `<label>`. No submission logic yet.

- [ ] **`/confirm` page** (`app/confirm/page.tsx`)  
  Shows the course name and lists every deadline from
  `lib/sample-data.ts`. Each row: a labelled checkbox, the title, type,
  week (if any), and a labelled date field (empty when `due_date` is
  null). Items with `needs_review: true` show their `note` and a clear
  "Needs a date — please check" badge (text, not color alone).
  Uncontrolled inputs, no state management.

- [ ] **`/today` page** (`app/today/page.tsx`)  
  Displays one "next step" card from the `today` object in
  `lib/sample-data.ts`: `next_step`, `minutes`, `for` and `due`.
  Three real `<button>` elements — Done, Not now, Rough day — wired to
  `console.log` only.

- [ ] **`/world` page** (`app/world/page.tsx`)  
  Shows the `world` stats as text (blocks earned, quests completed, boss
  quest). Below it, a client component dynamically imports a thin
  `PhaserCanvas` wrapper with `ssr: false`. The wrapper boots a minimal
  Phaser `Game` (blank scene, 800×450, scaled to fit the screen) in a
  `useEffect` and **destroys the game in the effect's cleanup**, so React
  Strict Mode in development does not create two canvases. No game logic.

- [ ] **Root redirect** (`app/page.tsx`)  
  Redirect to `/upload` so the app opens on a useful page.

---

## Part 2 — `lib/granite.ts` & `/api/ai-test`

- [ ] **`lib/granite.ts`** — `askGranite(prompt: string): Promise<string>`  
  Server-only. Reads `process.env.AI_PROVIDER` (default `"ollama"`). Both
  providers use a `messages` array `[{ role: "user", content: prompt }]`.

  - **`"ollama"`** (tested): POST to
    `${OLLAMA_URL ?? "http://localhost:11434"}/api/chat` with
    `{ model: OLLAMA_MODEL ?? "granite4", messages, stream: false }`;
    return `json.message.content`. If Ollama can't be reached, throw a
    clear error: "Can't reach Ollama — is it running?"

  - **`"watsonx"`** (untested — IBM Cloud account pending): Exchange
    `WATSONX_API_KEY` for a bearer token at
    `https://iam.cloud.ibm.com/identity/token`; cache the token in a
    module-level variable with its `expiration` timestamp and re-fetch
    only when expired. POST to
    `${WATSONX_URL}/ml/v1/text/chat?version=2024-05-01` with the bearer
    token; body carries `model_id: WATSONX_MODEL_ID`,
    `project_id: WATSONX_PROJECT_ID`, and `messages`.
    Return the first choice's message content.  
    Mark the entire watsonx branch with a `// UNTESTED` comment.

  No new npm packages — use the built-in `fetch`. Never log secret values.

- [ ] **`/api/ai-test` route** (`app/api/ai-test/route.ts`)  
  `GET` handler: calls `askGranite("Reply with one sentence: what is a
  computer network?")` and returns `{ reply }` as JSON.  
  Any thrown error surfaces as `{ error: message }` with status 500.
  It must run on every request and must **not** be prerendered or cached
  at build time (this project has Cache Components enabled — check the
  route handler guide in `node_modules/next/dist/docs/`).

---

## Relevant Files

| Path | Purpose |
|---|---|
| `app/layout.tsx` | Add `<Nav>` above `{children}`; preserve existing structure |
| `app/components/Nav.tsx` | New — shared nav |
| `lib/sample-data.ts` | New — typed wrapper around `docs/sample-net125.json` |
| `app/page.tsx` | Updated — redirect to `/upload` |
| `app/upload/page.tsx` | New — upload placeholder |
| `app/confirm/page.tsx` | New — deadline list with "needs a date" badges |
| `app/today/page.tsx` | New — next-step card |
| `app/world/page.tsx` | New — world stats + Phaser canvas (client-only) |
| `lib/granite.ts` | New — AI helper (ollama tested, watsonx untested) |
| `app/api/ai-test/route.ts` | New — smoke-test route |
| `docs/sample-net125.json` | Source of placeholder data |
