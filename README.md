# MaBuddy

**Your semester, one small step at a time.**

MaBuddy is an AI semester buddy for college students who struggle to stay on
track. It turns a syllabus into confirmed deadlines, then into one small next
step at a time, and every finished step builds a block world the student can
watch grow.

Built for the **IBM AI Builders Challenge (AI for Good · Education & Learning)**.
Built with **IBM Bob** · Powered by **IBM Granite**.

- Demo video (2:37): https://youtu.be/5xy2lGD3iP8

## How it works

1. **Paste your syllabus** with your course dates and weekly due time.
   IBM Granite 4 reads it locally (via Ollama), so it never leaves the computer.
2. **Check your deadlines.** AI suggests, code decides: every date must appear
   in the syllabus text, code sets the year, week numbers become dates by the
   weekly rule, and anything unsure is flagged with a reason. The student
   confirms before anything is saved.
3. **Do one small step.** Today shows only the next step and its time. Rough
   day offers the smallest step with a kind message. Nothing is ever "overdue".
4. **Build your world.** Steps earn blocks; a new island unlocks every 60
   blocks, and boss quests (exams, papers) add landmarks.

## Run it

Requires Node.js 24+ (see `.nvmrc`) and [Ollama](https://ollama.com).

```bash
ollama pull granite4          # IBM Granite 4, runs on CPU
cp .env.example .env.local    # AI_PROVIDER=ollama is the default
npm install
npm run dev                   # open http://localhost:3000
```

```bash
npm test                      # 206 unit tests (guardrails, quests, world)
npm run eval                  # accuracy report against answer-keyed syllabi
```

## Code map

| Path | What it is |
|---|---|
| `lib/granite.ts` | IBM Granite client (Ollama, streaming, JSON schema, temperature 0; watsonx branch) |
| `lib/syllabus/` | Extraction plus the guardrail pipeline (`runGuardrails`) and its tests |
| `lib/quests/` | Quest engine: next step, rewards, Rough day, Not now |
| `lib/world/` | Block-world layout and screen-reader description |
| `app/` | Next.js 16 pages: Upload, Confirm, Today, World; `/api/extract` |
| `docs/evals/` | Answer keys and saved evaluation runs |

## How IBM Bob was used

IBM Bob was the primary development tool. Each feature started as a written
plan, then one Bob task in Code mode with a clear "stop when" check, followed
by a review whose findings went back to Bob as numbered fixes.

- `docs/BOB_PROMPTS.md`: every prompt given to Bob
- `docs/BOB_LOG.md`: session-by-session log and Bobcoins used
- `docs/bob-transcripts/`: exported Bob task transcripts
- `AGENTS.md` and `.bobignore`: project rules Bob follows; secrets Bob can't read
- `docs/PLAN*.md`, `docs/DECISIONS.md`: plans and decisions behind each session

## Results

- 206 automated tests cover every guardrail.
- Across 4 evaluation runs, Granite found 67–100% of deadlines per syllabus,
  and **0 wrong dates reached a student**.

## License

Apache 2.0
