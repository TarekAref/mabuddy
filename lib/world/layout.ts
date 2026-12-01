export type IslandTheme = "meadow" | "beach" | "forest" | "snow";
export type LandmarkKind = "tower" | "flag" | "tree";

export interface Tile {
  island: IslandTheme;
  col: number; // 0-indexed, 0 = left
  row: number; // 0-indexed, 0 = top
}

export interface Landmark {
  kind: LandmarkKind;
  /** x position within the island grid (fractional, 0–1) */
  x: number;
  /** y position within the island grid (fractional, 0–1) */
  y: number;
}

export interface Island {
  theme: IslandTheme;
  locked: boolean;
  tiles: Tile[];
  landmarks: Landmark[];
}

export interface WorldLayout {
  islands: Island[];
  overflow: number;
}

const THEMES: IslandTheme[] = ["meadow", "beach", "forest", "snow"];
const COLS = 10;
const ROWS = 6;
const CAPACITY = COLS * ROWS; // 60

const LANDMARK_KINDS: LandmarkKind[] = ["tower", "flag", "tree"];

/** Spread positions (x, y) for up to 6 landmarks in the top area of an island */
const LANDMARK_POSITIONS: Array<{ x: number; y: number }> = [
  { x: 0.5,  y: 0.12 },
  { x: 0.25, y: 0.18 },
  { x: 0.75, y: 0.18 },
  { x: 0.15, y: 0.08 },
  { x: 0.85, y: 0.08 },
  { x: 0.5,  y: 0.25 },
];

/**
 * Returns fill order for a 10×6 grid:
 * bottom row first (row = ROWS-1 down to 0), from center outwards.
 * Center of 10 columns: positions 5,4 then 6,3 then 7,2 then 8,1 then 9,0
 * i.e. for each row, emit col indices in order: 4,5,3,6,2,7,1,8,0,9
 */
function fillOrder(theme: IslandTheme): Tile[] {
  const tiles: Tile[] = [];
  // Column order: start from center (col 4 and 5), then expand outward
  const colOrder: number[] = [];
  for (let d = 0; d < COLS / 2; d++) {
    colOrder.push(COLS / 2 - 1 - d); // 4, 3, 2, 1, 0
    colOrder.push(COLS / 2 + d);     // 5, 6, 7, 8, 9
  }
  // bottom row first (highest row index first)
  for (let r = ROWS - 1; r >= 0; r--) {
    for (const c of colOrder) {
      tiles.push({ island: theme, col: c, row: r });
    }
  }
  return tiles;
}

export function worldLayout(blocks: number, bossesDefeated: number): WorldLayout {
  // Clamp both inputs to non-negative whole numbers.
  blocks = Math.max(0, Math.floor(blocks));
  bossesDefeated = Math.max(0, Math.floor(bossesDefeated));

  // Decision #6: islands unlock by blocks (every 60 blocks), max 4.
  const unlockedCount = Math.min(1 + Math.floor(blocks / CAPACITY), THEMES.length);

  // Build island list: all unlocked + 1 locked (if not already at max)
  const islands: Island[] = [];
  for (let i = 0; i < THEMES.length; i++) {
    if (i < unlockedCount) {
      islands.push({ theme: THEMES[i], locked: false, tiles: [], landmarks: [] });
    } else if (i === unlockedCount) {
      // The next locked island
      islands.push({ theme: THEMES[i], locked: true, tiles: [], landmarks: [] });
      break;
    }
  }

  let remaining = blocks;
  let overflow = 0;

  for (const island of islands) {
    if (island.locked) break;
    const order = fillOrder(island.theme);
    const take = Math.min(remaining, CAPACITY);
    island.tiles = order.slice(0, take);
    remaining -= take;
    if (remaining <= 0) break;
  }

  if (remaining > 0) {
    overflow = remaining;
  }

  // Decision #6: each boss adds a landmark to the newest unlocked island.
  // Landmark kinds cycle: tower, flag, tree, tower, ...
  // At most 6 landmarks per island.
  if (bossesDefeated > 0) {
    const newestIsland = islands.filter((i) => !i.locked).slice(-1)[0];
    if (newestIsland) {
      const count = Math.min(bossesDefeated, LANDMARK_POSITIONS.length);
      for (let b = 0; b < count; b++) {
        newestIsland.landmarks.push({
          kind: LANDMARK_KINDS[b % LANDMARK_KINDS.length],
          x: LANDMARK_POSITIONS[b].x,
          y: LANDMARK_POSITIONS[b].y,
        });
      }
    }
  }

  return { islands, overflow };
}
