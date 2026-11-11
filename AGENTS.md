<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project rules (AI Semester Mentor)

- Read `docs/SPEC.md` first. Build only what the current task asks for.
- Look up a Next.js guide in `node_modules/next/dist/docs/` only for the specific API you are about to use, not the whole folder.
- Never read, print, log or commit `.env.local` or any secret value. Read config from `process.env`.
- Call IBM Granite only from server code (route handlers under `app/api/`), never from the browser.
- No new libraries unless the task says so. Phaser is already installed.
- Accessible by default: semantic HTML, labels on every input, readable font sizes, high contrast, keyboard friendly.
- The app never writes graded work for a student.
- Keep answers short: when done, list the files changed in 5 lines or fewer.
