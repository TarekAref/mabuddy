export type IslandTheme = "meadow" | "beach" | "forest" | "snow";

export interface Tile {
  island: IslandTheme;
  col: number; // 0-indexed, 0 = left
  row: number; // 0-indexed, 0 = top
}

export interface Island {
  theme: IslandTheme;
  locked: boolean;
  tiles: Tile[];
}

export interface WorldLayout {
  islands: Island[];
  overflow: number;
}

const THEMES: IslandTheme[] = ["meadow", "beach", "forest", "snow"];
const COLS = 10;
const ROWS = 6;
const CAPACITY = COLS * ROWS; // 60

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

  const unlockedCount = Math.min(1 + bossesDefeated, THEMES.length);

  // Build island list: all unlocked + 1 locked (if not already at max)
  const islands: Island[] = [];
  for (let i = 0; i < THEMES.length; i++) {
    if (i < unlockedCount) {
      islands.push({ theme: THEMES[i], locked: false, tiles: [] });
    } else if (i === unlockedCount) {
      // The next locked island
      islands.push({ theme: THEMES[i], locked: true, tiles: [] });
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

  return { islands, overflow };
}
