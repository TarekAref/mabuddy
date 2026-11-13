# MaBuddy

MaBuddy (my buddy) is an AI mentor that turns a student's syllabus into quests in their own block
world. Built for the IBM AI for Good Challenge with IBM Bob and IBM Granite.

## Run it on your computer

1. Install Node.js 20 or newer (https://nodejs.org).
2. In this folder, run `npm install`.
3. Copy `.env.example` to a new file named `.env.local` and fill in your
   watsonx.ai values. Never share or commit `.env.local`.
4. Run `npm run dev` and open http://localhost:3000.

## Project files to know

| File | What it is |
|---|---|
| `docs/SPEC.md` | What the demo does (Bob reads this first) |
| `docs/BOB_PROMPTS.md` | Ready-to-copy prompts for your first Bob sessions |
| `docs/BOB_LOG.md` | Log of each Bob session and Bobcoins used |
| `docs/sample-syllabus.txt` | A made-up syllabus for testing |
| `docs/sample-net125.json` | NET-125 placeholder data for the screens |
| `AGENTS.md` | Rules Bob follows in this project |
| `.bobignore` | Files Bob is not allowed to read (your secret keys) |
| `.env.example` | Template for your secret settings |
| `docs/LEARNING.md` | Your developer learning log |
