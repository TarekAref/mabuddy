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
