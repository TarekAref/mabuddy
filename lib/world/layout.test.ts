import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { worldLayout } from "./layout.ts";

describe("worldLayout: 0 blocks", () => {
  it("produces 2 islands: unlocked Meadow + locked Beach", () => {
    const { islands, overflow } = worldLayout(0, 0);
    assert.equal(islands.length, 2);
    assert.equal(islands[0].theme, "meadow");
    assert.equal(islands[0].locked, false);
    assert.equal(islands[1].theme, "beach");
    assert.equal(islands[1].locked, true);
  });

  it("overflow is 0", () => {
    const { overflow } = worldLayout(0, 0);
    assert.equal(overflow, 0);
  });

  it("Meadow has 0 tiles", () => {
    const { islands } = worldLayout(0, 0);
    assert.equal(islands[0].tiles.length, 0);
  });

  it("locked Beach has 0 tiles", () => {
    const { islands } = worldLayout(0, 0);
    assert.equal(islands[1].tiles.length, 0);
  });

  it("all islands have landmarks array", () => {
    const { islands } = worldLayout(0, 0);
    assert.ok(Array.isArray(islands[0].landmarks));
    assert.ok(Array.isArray(islands[1].landmarks));
  });
});

describe("worldLayout: 1 block sits in the bottom row, center", () => {
  it("tile is at row 5 (bottom row)", () => {
    const { islands } = worldLayout(1, 0);
    assert.equal(islands[0].tiles.length, 1);
    assert.equal(islands[0].tiles[0].row, 5);
  });

  it("tile is at col 4 (first center column)", () => {
    const { islands } = worldLayout(1, 0);
    assert.equal(islands[0].tiles[0].col, 4);
  });

  it("tile belongs to meadow", () => {
    const { islands } = worldLayout(1, 0);
    assert.equal(islands[0].tiles[0].island, "meadow");
  });
});

describe("worldLayout: 12 blocks fill bottom row then 2 above", () => {
  it("bottom row has 10 tiles (all columns)", () => {
    const { islands } = worldLayout(12, 0);
    const bottomTiles = islands[0].tiles.filter((t) => t.row === 5);
    assert.equal(bottomTiles.length, 10);
  });

  it("row above (row 4) has 2 tiles", () => {
    const { islands } = worldLayout(12, 0);
    const row4Tiles = islands[0].tiles.filter((t) => t.row === 4);
    assert.equal(row4Tiles.length, 2);
  });

  it("total 12 tiles on Meadow", () => {
    const { islands } = worldLayout(12, 0);
    assert.equal(islands[0].tiles.length, 12);
  });

  it("second row starts from center (col 4 and col 5)", () => {
    const { islands } = worldLayout(12, 0);
    const row4Tiles = islands[0].tiles.filter((t) => t.row === 4);
    const cols = row4Tiles.map((t) => t.col).sort((a, b) => a - b);
    assert.deepEqual(cols, [4, 5]);
  });
});

describe("worldLayout: 59 blocks → 1 island", () => {
  it("only Meadow (unlocked) + locked Beach", () => {
    const { islands } = worldLayout(59, 0);
    assert.equal(islands.length, 2);
    assert.equal(islands[0].locked, false);
    assert.equal(islands[1].locked, true);
  });

  it("Meadow has 59 tiles", () => {
    const { islands } = worldLayout(59, 0);
    assert.equal(islands[0].tiles.length, 59);
  });

  it("overflow is 0", () => {
    const { overflow } = worldLayout(59, 0);
    assert.equal(overflow, 0);
  });
});

describe("worldLayout: 60 blocks → Meadow full, Beach unlocked (empty)", () => {
  it("Meadow has 60 tiles", () => {
    const { islands } = worldLayout(60, 0);
    assert.equal(islands[0].tiles.length, 60);
  });

  it("Beach is unlocked (not locked)", () => {
    const { islands } = worldLayout(60, 0);
    assert.equal(islands[1].theme, "beach");
    assert.equal(islands[1].locked, false);
  });

  it("Beach has 0 tiles", () => {
    const { islands } = worldLayout(60, 0);
    assert.equal(islands[1].tiles.length, 0);
  });

  it("overflow is 0", () => {
    const { overflow } = worldLayout(60, 0);
    assert.equal(overflow, 0);
  });

  it("all 6 rows and all 10 columns are covered on Meadow", () => {
    const { islands } = worldLayout(60, 0);
    const rows = new Set(islands[0].tiles.map((t) => t.row));
    const cols = new Set(islands[0].tiles.map((t) => t.col));
    assert.equal(rows.size, 6);
    assert.equal(cols.size, 10);
  });
});

describe("worldLayout: 61st block with 0 bosses → Beach unlocked", () => {
  it("overflow is 0 (Beach is now unlocked)", () => {
    const { overflow } = worldLayout(61, 0);
    assert.equal(overflow, 0);
  });

  it("Beach has 1 tile", () => {
    const { islands } = worldLayout(61, 0);
    const beach = islands.find((i) => i.theme === "beach");
    assert.ok(beach);
    assert.equal(beach.tiles.length, 1);
  });

  it("Meadow still has 60 tiles", () => {
    const { islands } = worldLayout(61, 0);
    assert.equal(islands[0].tiles.length, 60);
  });
});

describe("worldLayout: 112 blocks → Meadow 60 + Beach 52", () => {
  it("Meadow has 60 tiles", () => {
    const { islands } = worldLayout(112, 0);
    const meadow = islands.find((i) => i.theme === "meadow");
    assert.equal(meadow!.tiles.length, 60);
  });

  it("Beach has 52 tiles", () => {
    const { islands } = worldLayout(112, 0);
    const beach = islands.find((i) => i.theme === "beach");
    assert.ok(beach);
    assert.equal(beach.tiles.length, 52);
  });

  it("overflow is 0", () => {
    const { overflow } = worldLayout(112, 0);
    assert.equal(overflow, 0);
  });

  it("Forest is locked", () => {
    const { islands } = worldLayout(112, 0);
    const forest = islands.find((i) => i.theme === "forest");
    assert.ok(forest);
    assert.equal(forest.locked, true);
  });
});

describe("worldLayout: 240 blocks → 4 islands all unlocked", () => {
  it("exactly 4 islands, none locked", () => {
    const { islands } = worldLayout(240, 0);
    assert.equal(islands.length, 4);
    assert.ok(islands.every((i) => !i.locked));
  });

  it("overflow is 0", () => {
    const { overflow } = worldLayout(240, 0);
    assert.equal(overflow, 0);
  });
});

describe("worldLayout: 241 blocks → overflow 1", () => {
  it("overflow is 1", () => {
    const { overflow } = worldLayout(241, 0);
    assert.equal(overflow, 1);
  });

  it("Snow has 60 tiles", () => {
    const { islands } = worldLayout(241, 0);
    const snow = islands.find((i) => i.theme === "snow");
    assert.ok(snow);
    assert.equal(snow.tiles.length, 60);
  });
});

describe("worldLayout: never more than 4 islands", () => {
  it("240+ blocks → exactly 4 islands, no locked one appended", () => {
    const { islands } = worldLayout(240, 0);
    assert.equal(islands.length, 4);
  });

  it("1000 blocks → still 4 islands, all unlocked", () => {
    const { islands } = worldLayout(1000, 0);
    assert.equal(islands.length, 4);
    assert.ok(islands.every((i) => !i.locked));
  });

  it("3 islands unlocked → 4th locked Snow shown", () => {
    const { islands } = worldLayout(120, 0);
    // 1 + floor(120/60) = 3 unlocked
    assert.equal(islands.length, 4);
    assert.equal(islands[3].theme, "snow");
    assert.equal(islands[3].locked, true);
  });
});

describe("worldLayout: landmarks — bosses add landmarks but no extra islands", () => {
  it("1 boss defeated → 1 landmark on the newest unlocked island", () => {
    const { islands } = worldLayout(0, 1);
    // 0 blocks → only Meadow unlocked (newest), Beach locked
    const meadow = islands[0];
    assert.equal(meadow.landmarks.length, 1);
    assert.equal(meadow.landmarks[0].kind, "tower");
  });

  it("bosses don't change island count (still block-based)", () => {
    // 0 blocks → 1 unlocked island regardless of bosses
    const { islands } = worldLayout(0, 3);
    const unlocked = islands.filter((i) => !i.locked);
    assert.equal(unlocked.length, 1);
  });

  it("3 bosses → 3 landmarks: tower, flag, tree", () => {
    const { islands } = worldLayout(0, 3);
    const meadow = islands[0];
    assert.equal(meadow.landmarks.length, 3);
    assert.equal(meadow.landmarks[0].kind, "tower");
    assert.equal(meadow.landmarks[1].kind, "flag");
    assert.equal(meadow.landmarks[2].kind, "tree");
  });

  it("landmark kinds cycle after 3: 4th is tower again", () => {
    const { islands } = worldLayout(0, 4);
    const meadow = islands[0];
    assert.equal(meadow.landmarks.length, 4);
    assert.equal(meadow.landmarks[3].kind, "tower");
  });

  it("at most 6 landmarks per island (capped)", () => {
    const { islands } = worldLayout(0, 10);
    const meadow = islands[0];
    assert.equal(meadow.landmarks.length, 6);
  });

  it("landmarks go on the newest (last unlocked) island", () => {
    // 60 blocks → Meadow full, Beach unlocked (newest)
    const { islands } = worldLayout(60, 2);
    const beach = islands.find((i) => i.theme === "beach");
    const meadow = islands.find((i) => i.theme === "meadow");
    assert.ok(beach);
    assert.ok(meadow);
    assert.equal(beach.landmarks.length, 2);
    assert.equal(meadow.landmarks.length, 0);
  });

  it("each landmark has x and y positions", () => {
    const { islands } = worldLayout(0, 2);
    const lm = islands[0].landmarks[0];
    assert.ok(typeof lm.x === "number");
    assert.ok(typeof lm.y === "number");
  });
});

describe("worldLayout: input clamping", () => {
  it("negative blocks (-3) treated as 0", () => {
    const { islands, overflow } = worldLayout(-3, 0);
    assert.equal(islands[0].tiles.length, 0);
    assert.equal(overflow, 0);
  });

  it("fractional blocks (2.7) treated as 2", () => {
    const { islands } = worldLayout(2.7, 0);
    assert.equal(islands[0].tiles.length, 2);
  });

  it("negative bossesDefeated (-3) treated as 0, no landmarks", () => {
    const { islands } = worldLayout(0, -3);
    assert.equal(islands.length, 2);
    assert.equal(islands[1].locked, true);
    assert.equal(islands[0].landmarks.length, 0);
  });

  it("fractional bossesDefeated (2.7) treated as 2 → 2 landmarks", () => {
    const { islands } = worldLayout(0, 2.7);
    // 0 blocks → 1 unlocked island, Meadow gets 2 landmarks
    assert.equal(islands[0].landmarks.length, 2);
  });
});
