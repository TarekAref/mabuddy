# MaBuddy — UI Polish Plan (Thu Dec 10, evening)

**Goal:** make MaBuddy look friendly and finished for students and judges,
without touching any logic. Calm, warm, low-clutter (good for ADHD):
one clear focus per screen, big touch targets, soft colors.
**Time box:** two Bob sessions tonight. If anything is not done by 10 PM,
we record with what works.
**Safety net:** before Session 15A, `git tag demo-safe-v1` (the current,
fully working version). If polish breaks something we can't fix fast,
go back to that tag.

**Rules for both sessions:**
- Styling and layout only (Tailwind classes, small presentational JSX).
  No changes in `lib/`, no changes to how data is loaded, saved or chosen.
- No new packages (no icon or animation libraries). Plain text symbols only.
- Keep every label, `role="status"`, `aria-*`, `role="img"` description,
  keyboard access and the reduced-motion check. Every new color gets a
  `dark:` partner. Text contrast at least 4.5:1.
- Add `focus-visible:ring-2 focus-visible:ring-indigo-500
  focus-visible:ring-offset-2` to every button and link.
- `npm test`, `npx tsc --noEmit` and `npm run build` must pass.

---

## Design system (use everywhere)

| Role | Light | Dark |
|---|---|---|
| Page background | `bg-slate-50` with a soft top gradient `bg-gradient-to-b from-indigo-50 to-slate-50` | `dark:from-slate-950 dark:to-slate-950 dark:bg-slate-950` |
| Card | `bg-white rounded-2xl shadow-sm ring-1 ring-slate-200 p-6` | `dark:bg-slate-900 dark:ring-slate-800` |
| Primary button | `bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-5 py-2.5 font-semibold` | same |
| Done button | `bg-emerald-700 hover:bg-emerald-800 text-white` (large) | same |
| Secondary button | `bg-white ring-1 ring-slate-300 hover:bg-slate-50 text-slate-800 rounded-xl` | `dark:bg-slate-900 dark:ring-slate-700 dark:text-slate-100 dark:hover:bg-slate-800` |
| Body text | `text-slate-700` | `dark:text-slate-300` |
| Headings | `text-slate-900 font-bold tracking-tight` | `dark:text-white` |
| Warning box | `bg-amber-50 ring-1 ring-amber-300 text-amber-900 rounded-xl` with a leading "⚠" | `dark:bg-amber-950 dark:ring-amber-700 dark:text-amber-100` |

**Font:** `app/globals.css` sets `body { font-family: Arial ... }`, which
overrides the Geist font already loaded in layout.tsx. Change it to
`font-family: var(--font-geist-sans), system-ui, sans-serif;`.

**Type chips** (Confirm page, text label always shown, never color alone):
exam = rose, quiz = sky, assignment = indigo, lab = teal, paper = violet,
project/presentation = amber, other = slate. Style:
`text-xs font-semibold px-2 py-0.5 rounded-full bg-<c>-100 text-<c>-800
dark:bg-<c>-950 dark:text-<c>-200`.

---

## Part A — Pages  → Bob Session 15A

- [ ] **Nav (`app/components/Nav.tsx`):** white bar with bottom border.
  Left: wordmark "MaBuddy" (bold, indigo) with a small logo made of three
  tiny colored squares (green, amber, indigo; `aria-hidden`). Right: links
  as pills; active = `bg-indigo-100 text-indigo-800 dark:bg-indigo-950
  dark:text-indigo-200`, keep `aria-current`.
- [ ] **Step indicator** (new `app/components/Steps.tsx`, presentational):
  "1 Upload · 2 Confirm · 3 Today", current step highlighted, shown at the
  top of Upload, Confirm and Today. `aria-label="Progress"`, current step
  has `aria-current="step"`.
- [ ] **Upload:** hero heading "Turn your syllabus into small steps" and
  subtitle "Paste your syllabus. MaBuddy finds every deadline, you check
  them, then you build your world one small step at a time." Form inside a
  card; textarea taller (`min-h-64`), rounded-xl inputs. While loading:
  button shows a small spinner (`motion-safe:animate-spin`) and the text
  under it: "Granite is reading your syllabus on this computer. This can
  take a minute or two." Keep the existing error box, restyled as the
  warning style in red (`bg-red-50 ring-red-300 text-red-800`, dark
  partners).
- [ ] **Confirm:** heading "Check your deadlines", then a one-line summary
  computed from the items already on the page: "Found N deadlines · M need
  your check". Banners in the warning style. Each item a card with the
  title, the type chip, week, date input, note in smaller slate text, and
  the existing badges as rounded-full pills. "Save my deadlines" in a bar
  that sticks to the bottom of the screen (`sticky bottom-0`, white/blur
  background, top border).
- [ ] **Today:** heading "Today" and subtitle "One small step. That's all."
  The step card is the focus: step title `text-2xl font-bold`, a line
  "For: <quest>", then two chips: due label and "⏱ <N> min". Done is the
  large primary emerald button; Not now and Rough day are secondary.
  The "+N blocks" message becomes an emerald pill followed by the "See
  your world" link. Empty state in a card with the same messages.

## Part B — World  → Bob Session 15B

- [ ] **Stats:** replace the list with 4 stat tiles in a grid (2 x 2 on
  mobile, 4 across on desktop): Blocks earned, Quests done, Bosses
  defeated, Next boss quest. Big number, small label.
- [ ] **No blank bands:** the canvas wrapper must match the canvas shape
  (remove `aspect-video`; size the wrapper from the game's width/height or
  use Phaser's FIT with a matching aspect ratio). Card around the canvas,
  description sentence right under it inside the card.
- [ ] **Canvas look (`PhaserCanvas.tsx`, colors only):** background sea
  blue `#bfdbfe`; island labels dark `#1e293b` bold; tiles get a 1px
  darker stroke so they read as blocks; beach tiles `0xf59e0b` (so they
  stand out from the sand edge), forest `0x15803d`, snow `0xe0f2fe` with
  a `0x93c5fd` stroke. Locked island: white fill at 40% with a `0x64748b`
  outline, label `#334155` (readable). Overflow text dark. Keep the
  drop-in animation, reduced-motion check, cancelled flag and cleanup.

---

## Done when

- Every page looks like one product (same cards, buttons, colors).
- `npm test`, `npx tsc --noEmit`, `npm run build` pass.
- Keyboard: Tab shows a visible focus ring on every control.
- Light and dark mode both readable.
