# MaBuddy decision log

Scope and design decisions, with the reason and who approved them.
Rule: any change to what the product does is proposed first, marked as a
scope change, and written here once approved.

| # | Date | Decision | Why | Approved |
|---|---|---|---|---|
| 1 | 2026-11-30 | Skip the AI step breakdown (Phase 3 Session 8) for the demo. Boss quests use ready-made steps per type. Stretch goal if time allows; otherwise on the "What's next" slide. | 10 days left; local Granite would take minutes per assignment; template fallback already works; syllabus reading already makes AI core. | Tarek |
| 2 | 2026-11-30 | No PDF upload in the demo; students paste syllabus text. | Saves a session; pasting is enough to show the flow. | Tarek |
| 3 | 2026-11-30 | Phase 4 world is simple: finishing quests adds blocks to a visible grid. Full Minecraft-style game goes on the roadmap. | Time; the core story is deadlines → quests → blocks. | Tarek |
| 4 | 2026-11-30 | If IBM Cloud access isn't fixed in time, record the demo locally with Granite via Ollama instead of a live website. | The challenge requires a working prototype and a video, not a live link. | Tarek |
| 5 | 2026-11-30 | Data is kept in the browser (localStorage), no database. | Simple and enough for a demo; no student data leaves the device. | Tarek |
| 6 | 2026-11-30 | World growth: a new island unlocks every 60 blocks (not per boss). Each boss defeated adds a landmark (tower, flag, ...) to the student's newest island. | Playtest: 112 blocks filled the Meadow and the rest became "+52 more"; with bosses at the end of term (finals), the world would stall for months. | Tarek |
| 7 | 2026-12-07 | Bob outage (Dec 5-8): Session 14 (dark mode, island edges) waits for Bob until a cutoff instead of being written by hand; dropped if Bob stays down. | Bob stays the primary development tool. Bob returned Dec 8, so Session 14 ran as planned. | Tarek |
| 8 | 2026-12-10 | UI polish before the video: two style-only Bob sessions (15A pages, 15B world) per docs/PLAN-UI-POLISH.md, no logic changes, safety tag demo-safe-v1, hard stop 10 PM. Recording moves to Fri morning, publish by Fri noon (deadline 3 PM). | The working product looked like a prototype; first impressions matter to students and judges. | Tarek |
| 9 | 2026-12-15 | After the challenge, development moves from IBM Bob to Claude Code. Rules in CLAUDE.md (imports AGENTS.md); the Bob prompts, log and transcripts stay as the challenge record. | Tarek's choice; Bob was required only for the challenge. | Tarek |
| 10 | 2026-12-15 | Claude Haiku 5.5 as a cloud AI provider is deferred; Granite (local) stays the only provider for now. | Avoid paying per use before there's a need; revisit when speed becomes the main pain. | Tarek |
| 11 | 2026-12-15 | Phase 5 Part 0 before Jan 7: multiple courses, deadline editing, .ics export, Blackboard calendar feed, backup. PDF upload and class-material checkpoints move to February. No Blackboard browser automation. | Ready for spring with the smallest reliable set; automation is fragile and may break school IT rules. | Tarek |
| 12 | 2026-12-19 | Every feature goes through a "think big" review before it is built: who it helps and how much, the smallest efficient way to build it, how it scales to many students, and how we will measure it. Each step also teaches the why (Developer notes). Checklist in CLAUDE.md. | Tarek wants real-world impact, not just features; challenge lesson: winners showed stakes, a live product and measured proof. | Tarek |
| 13 | 2026-12-19 | Part B stored-data additions approved: deadline source "calendar", optional `confirmedBy: "calendar"`, new browser-only key `mabuddy_calendar_feed` = { url, lastSyncedAt }. No migration (additions only). Part B is built by Claude Code (Sessions 17–19). | Needed for the school calendar feed; additions keep old data valid. Claude Code builds so Tarek learns the tool; Claude reviews. | Tarek |

## Earlier design decisions (for the project page)

| Date | Decision | Why |
|---|---|---|
| 2026-11-13 | Plain code checks every AI date; the student confirms every deadline. | Local Granite invented a due date in testing. |
| 2026-11-13 | Week numbers turn into dates by code using the student's weekly rule. | Real syllabi often list weeks, not dates; small models are unreliable at date math. |
| 2026-11-23 | Code, not the AI, decides the year of a date (course-window check). | Eval found wrong-year dates. |
| 2026-11-23 | Prompt examples never come from the eval set. | Avoid inflated accuracy (contamination). |
| 2026-11-30 | Code decides the next step (earliest due, shorter first); Rough day only offers each quest's next step in order. | Reliable, testable behavior students can trust. |
