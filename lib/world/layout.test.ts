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

describe("worldLayout: 60 blocks fill the Meadow", () => {
  it("Meadow has 60 tiles", () => {
    const { islands } = worldLayout(60, 0);
    assert.equal(islands[0].tiles.length, 60);
  });

  it("overflow is 0", () => {
    const { overflow } = worldLayout(60, 0);
    assert.equal(overflow, 0);
  });

  it("all 6 rows and all 10 columns are covered", () => {
    const { islands } = worldLayout(60, 0);
    const rows = new Set(islands[0].tiles.map((t) => t.row));
    const cols = new Set(islands[0].tiles.map((t) => t.col));
    assert.equal(rows.size, 6);
    assert.equal(cols.size, 10);
  });
});

describe("worldLayout: 61st block with 0 bosses → overflow", () => {
  it("overflow is 1", () => {
    const { overflow } = worldLayout(61, 0);
    assert.equal(overflow, 1);
  });

  it("Meadow still has 60 tiles", () => {
    const { islands } = worldLayout(61, 0);
    assert.equal(islands[0].tiles.length, 60);
  });
});

describe("worldLayout: 61st block with 1 boss → starts the Beach", () => {
  it("overflow is 0", () => {
    const { overflow } = worldLayout(61, 1);
    assert.equal(overflow, 0);
  });

  it("Beach has 1 tile", () => {
    const { islands } = worldLayout(61, 1);
    const beach = islands.find((i) => i.theme === "beach");
    assert.ok(beach);
    assert.equal(beach.tiles.length, 1);
  });

  it("Meadow has 60 tiles", () => {
    const { islands } = worldLayout(61, 1);
    const meadow = islands.find((i) => i.theme === "meadow");
    assert.equal(meadow!.tiles.length, 60);
  });

  it("Beach is not locked", () => {
    const { islands } = worldLayout(61, 1);
    const beach = islands.find((i) => i.theme === "beach");
    assert.equal(beach!.locked, false);
  });
});

describe("worldLayout: never more than 4 islands", () => {
  it("4 bosses → exactly 4 islands, no locked one appended", () => {
    const { islands } = worldLayout(0, 4);
    assert.equal(islands.length, 4);
  });

  it("100 bosses → still 4 islands", () => {
    const { islands } = worldLayout(0, 100);
    assert.equal(islands.length, 4);
  });

  it("3 bosses → 4 unlocked islands + no locked island", () => {
    const { islands } = worldLayout(0, 3);
    assert.equal(islands.length, 4);
    assert.ok(islands.every((i) => !i.locked));
  });

  it("2 bosses → 3 unlocked + locked Snow", () => {
    const { islands } = worldLayout(0, 2);
    assert.equal(islands.length, 4);
    assert.equal(islands[3].theme, "snow");
    assert.equal(islands[3].locked, true);
  });
});

describe("worldLayout: overflow across multiple islands", () => {
  it("120 blocks with 0 bosses → 60 overflow", () => {
    const { overflow } = worldLayout(120, 0);
    assert.equal(overflow, 60);
  });

  it("120 blocks with 1 boss → 0 overflow, Beach full", () => {
    const { islands, overflow } = worldLayout(120, 1);
    assert.equal(overflow, 0);
    const beach = islands.find((i) => i.theme === "beach");
    assert.equal(beach!.tiles.length, 60);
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

  it("negative bossesDefeated (-3) treated as 0", () => {
    const { islands } = worldLayout(0, -3);
    assert.equal(islands.length, 2);
    assert.equal(islands[1].locked, true);
  });

  it("fractional bossesDefeated (2.7) treated as 2", () => {
    const { islands } = worldLayout(0, 2.7);
    // 1 + 2 = 3 unlocked + 1 locked Snow
    assert.equal(islands.length, 4);
    assert.equal(islands[2].theme, "forest");
    assert.equal(islands[2].locked, false);
    assert.equal(islands[3].theme, "snow");
    assert.equal(islands[3].locked, true);
  });
});
