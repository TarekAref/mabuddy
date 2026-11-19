# My developer learning log

Concepts learned while building MaBuddy. Each entry: what it is, why
developers do it, and why it matters for a startup (YC).

## Product and process

**Spec-driven development (`docs/SPEC.md`)**
Write down what you're building, and what's out of scope, before coding.
Why: keeps you and AI coding tools focused; prevents scope creep.
Startup: investors want founders who can state exactly what version 1 is.

**Placeholder data (mock data, stubbing)**
Fake content that fills screens before the real data exists.
Why: build and test one piece at a time.
Startup: show users clickable screens early to test ideas cheaply.

**Realistic test data and dogfooding**
Use real-looking examples (our NET-125 course) instead of generic ones,
saved as a fixture file (`docs/sample-net125.json`) the code can load.
"Dogfooding" means using your own product for your own life.
Why: realistic data exposes real problems (missing dates, week numbers).
Startup: founders who are their own users spot problems first, and it
makes a strong story ("I built this for my own NET-125 class").

**MVP and scope cutting**
Build the smallest version that proves the core idea (upload syllabus,
quests, blocks), and push everything else to a roadmap.
Startup: shipping fast beats building everything.

## Code and tools

**Front end / back end / database / API / deploy**
Front end: what users see. Back end: work behind the scenes. Database:
where data is remembered. API: how two programs talk. Deploy: putting the
app online.

**Framework (Next.js) vs library (Phaser)**
A framework gives the overall structure of the app; a library is a tool
you call for one job (Phaser draws the game world).

**Version control (Git, commits, repository)**
Every change is a snapshot you can return to. GitHub stores it online.
Startup: every engineer you hire will expect it.

**Environment variables and secrets (`.env.local`)**
Keys and passwords live in a file that is never shared or committed.
`.gitignore` keeps it off GitHub; `.bobignore` keeps it away from Bob.
Startup: leaked keys are a common and expensive mistake.

## AI engineering

**Evaluation ("evals")**
A fixed test with a known answer key (our sample syllabus: 12 deadlines)
to measure AI accuracy.
Why: without it you can't tell if a prompt change helped or hurt.
Startup: being able to show accuracy numbers makes an AI startup credible.

**Prompt engineering (iteration)**
Change the prompt based on what went wrong, test again, repeat.

**Structured output (JSON, JSON schema)**
Ask the AI to answer in a fixed, labeled format the app can read.

**Guardrails (output validation)**
Never trust model output blindly; code checks it before users see it.
Our test: Granite invented a due date, so the app checks every date
against the syllabus text.
Startup: this is what separates a demo from a real product.

**Provider abstraction (`lib/granite.ts`)**
The app calls one function; that function picks the AI service (Ollama
locally or watsonx.ai in the cloud) from one setting.
Why: switch services without rewriting the app.
Startup: avoids vendor lock-in. It already helped when IBM Cloud
blocked the card.

**Local vs cloud models, GPU vs CPU**
Local models run on your computer (free, private, slower); cloud models
run on a provider's servers (needed when the app is online).
GPU: fast for AI but needs compatible drivers. CPU: slower, works everywhere.

## Phase 1: setting up and debugging (Nov 18-19)

**PATH and "not recognized"**
Windows looks for commands in a list of folders called PATH. "Not
recognized" means the program isn't installed or isn't on PATH. Installers
update PATH, so open a new terminal window afterwards.

**Execution policy (PowerShell)**
A Windows safety rule about which scripts may run. `RemoteSigned` for your
user is the usual developer setting: local scripts run, downloaded scripts
need a trusted signature.

**Node.js and npm**
Node.js runs JavaScript outside the browser (your app's back end). npm
downloads the libraries listed in `package.json` into `node_modules`.
New teammate setup: clone, `npm install`, `npm run dev`.

**Development server, localhost and ports**
`npm run dev` runs the app only on your computer at `localhost` (this
computer), port 3000 (like an apartment number for one program). It reloads
when code changes.

**Smoke test**
Start it and check the basics load before building more.

**Warnings vs errors, "deprecated", technical debt**
Errors stop you; warnings are information. Deprecated = an older version the
makers will stop updating. Technical debt = shortcuts you knowingly take now
and fix at a planned time.

**Telemetry**
Tools and apps sending anonymous usage data to their makers. For MaBuddy:
decide what to collect about students, anonymize it, allow opting out.

**Workspace, workspace trust, least privilege**
An AI agent acts on whatever folder is open: check the path (breadcrumb)
before running it. Editors open unknown folders in Restricted Mode; trust
only your own or known-good projects. Approve only the actions a task
needs (least privilege).

**Keep code out of synced folders**
Use a plain folder (C:\dev or D:\) and Git/GitHub as the backup, not OneDrive.

**HTTP status codes**
200 OK, 404 not found, 500 server error. 200 means a page loads, not that
it's right: always check the result yourself.

**Browser developer tools (F12)**
Console shows errors and runs code on the live page; Elements shows the page
structure. Only paste code you understand into the Console.

**Isolating the problem**
"Missing or just invisible?" Split a problem into possibilities and test each.
Change approach when a diagnostic step is blocked.

**Race condition**
A bug that depends on which of two things finishes first. Our case: the page
closed while Phaser was still loading, so two games were created. Fix: a
`cancelled` flag that tells late work "never mind".

**Layout bugs are often size bugs**
Our game area was invisible because its container had zero height.
`aspect-video` gave it a shape.

**Code review**
Read the actual code, not a summary. Our review found two bugs for free.

**Edge cases, schema, memory leaks, caching**
Edge case: the unusual value (a deadline with no date). Schema: the exact
fields data has; code and data must agree. Memory leak: things created and
never cleaned up. Caching: saving results for speed; never cache live AI
answers.

**Data layer (single source of truth)**
All screens read data from one module (`lib/sample-data.ts`), so real data
replaces sample data in one place.

**Git: commits, messages, branches, HEAD**
A commit is a save point with a short ID. Messages say what changed. `main`
is the official branch; HEAD marks where you are. Teams build features on
branches and merge them when they work.

**API route**
A URL for programs, not people (`/api/ai-test` returns JSON). Private work
(AI keys, Granite calls) stays on the server behind it.

**Chat vs completion endpoints, IAM token**
Chat style sends labeled messages (system, user, assistant); it's what
instruction models are built for. IBM exchanges your API key for a
short-lived token the app reuses until it expires.

## Phase 2: AI engineering (prepared Nov 19)

**Prompts as code**
The extraction prompt lives in a file (`docs/prompts/extract-deadlines.md`)
so it's versioned in Git and every change can be measured.

**Evals with answer keys**
`docs/evals/` holds syllabi plus the expected answers. `npm run eval` scores
the AI: found, missed, invented. Change the prompt only together with an eval.

**Unit tests for pure functions**
Guardrail code (date check, week dates) has no AI in it, so it can be tested
exactly and instantly with `npm test`.
