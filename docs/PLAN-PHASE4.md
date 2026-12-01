# MaBuddy — Phase 4 Plan: the block world (simple version)

**Goal:** the World page shows what the student has earned. Every block is a
tile on an island; every boss quest defeated unlocks a new island.
**Scope (decision #3 in docs/DECISIONS.md):** simple, calm, readable. No
characters, no free building, no 3D. Those go on the roadmap slide.
**Target:** done by Thu Dec 3. Then polish (Dec 4), project page and slides
(Dec 5-6), video (Dec 7-8), submit Dec 9.
**Principle:** plain code decides where every tile goes (tested); Phaser only
draws it.

---

## Part A — World layout (pure code + tests)  → Bob Session 10

All in `lib/world/`, no React, no Phaser, with `node:test` tests.

- [ ] **`layout.ts`** — `worldLayout(blocks, bossesDefeated)` returns
  `{ islands, overflow }`.
  - Islands unlock in order: Meadow (green), Beach (sand), Forest (dark
    green), Snow (pale blue). Unlocked = 1 + bossesDefeated, max 4. The
    next locked island is included with `locked: true` (shown faintly).
  - Each island is a 10 x 6 grid (60 tiles). Blocks fill the first
    unlocked island, then the next. Fill order makes a growing hill:
    bottom row first, from the center outwards, then the row above.
  - Each tile: `{ island, col, row }`. Blocks beyond all unlocked islands'
    capacity are counted in `overflow`.
- [ ] **`describe.ts`** — `describeWorld(layout)`: one plain sentence for
  screen readers and the page, e.g. "Your world has 8 blocks on 1 island,
  the Meadow. Defeat a boss quest to unlock the Beach."
- [ ] **Tests** — 0 blocks → empty Meadow + locked Beach; 1 block sits in the
  bottom row, center; 12 blocks fill the bottom row (10) then 2 above;
  60 blocks fill the Meadow; with 0 bosses, block 61 goes to overflow;
  with 1 boss, block 61 starts the Beach; never more than 4 islands;
  description wording for 0, 1 and many blocks.

## Part B — Draw it  → Bob Session 11

- [ ] **`app/components/PhaserCanvas.tsx`** takes a `layout` prop and draws:
  islands side by side, each tile a small square in its island's color,
  locked island as a faint outline with the word "Locked", overflow as
  "+N" text. Keep the existing `cancelled` flag and cleanup; redraw when
  the layout changes (no second game).
- [ ] **New blocks drop in:** tiles earned since the last visit animate
  in (short drop). Skip all animation when the user prefers reduced motion
  (`prefers-reduced-motion`). Remember the last seen block count with
  `lib/store.ts` (`loadLastSeenBlocks` / `saveLastSeenBlocks`).
- [ ] **Accessibility:** the canvas wrapper keeps `role="img"` with
  `aria-label` = `describeWorld(...)`, and the same sentence is shown as
  visible text under the canvas.
- [ ] **`/world`** passes `worldLayout(progress.blocks,
  progress.bosses_defeated)` to the canvas.
- [ ] **`/today`:** after Done, the "+N blocks" message includes a link
  "See your world".

---

## Done when

- `npm test` passes, including the world layout tests.
- Doing steps on /today and opening /world shows the new tiles dropping
  onto the Meadow; defeating a boss shows the Beach unlocked; the sentence
  under the canvas matches what is drawn.

---

## Update — decision #6 (Nov 30): islands unlock by blocks, bosses add landmarks  → Bob Session 12

Playtesting showed the world stalls when islands only unlock per boss.

- [ ] **`layout.ts`** — unlocked islands = 1 + floor(blocks / 60), max 4
  (bossesDefeated no longer unlocks islands). The next locked island is
  still shown faintly. Blocks beyond 4 islands go to `overflow`.
- [ ] **Landmarks** — `layout.landmarks`: one per boss defeated, kinds in
  order tower, flag, tree, tower, ... placed on the newest unlocked island
  (top area, spread out so they don't overlap; at most 6 per island).
- [ ] **`describe.ts`** — e.g. "Your world has 112 blocks on 2 islands,
  the Meadow and the Beach, and 1 landmark. 8 more blocks to unlock the
  Forest." With all islands: "You've unlocked every island!"
- [ ] **Drawing** — landmarks drawn as simple shapes (tower: tall rectangle;
  flag: pole and triangle; tree: trunk and circle); island name under each
  island; locked island shows "Locked — N more blocks".
- [ ] **Tests** — 59 blocks → 1 island; 60 → Meadow full and Beach
  unlocked (empty); 112 → Meadow 60 + Beach 52; 240 → 4 islands; 241 →
  overflow 1; bosses add landmarks but no islands; landmark kinds cycle;
  description wording for these cases.
