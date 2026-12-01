import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { worldLayout } from "./layout.ts";
import { describeWorld } from "./describe.ts";

describe("describeWorld: 0 blocks", () => {
  it("says 0 blocks on 1 island, the Meadow", () => {
    const layout = worldLayout(0, 0);
    const text = describeWorld(layout);
    assert.ok(text.includes("0 blocks"), `got: ${text}`);
    assert.ok(text.includes("1 island"), `got: ${text}`);
    assert.ok(text.includes("Meadow"), `got: ${text}`);
  });

  it("says 60 more blocks to unlock the Beach", () => {
    const layout = worldLayout(0, 0);
    const text = describeWorld(layout);
    assert.ok(text.includes("60 more blocks to unlock the Beach"), `got: ${text}`);
  });

  it("does not say 'Defeat a boss'", () => {
    const layout = worldLayout(0, 0);
    const text = describeWorld(layout);
    assert.ok(!text.includes("Defeat"), `got: ${text}`);
  });
});

describe("describeWorld: 1 block", () => {
  it("says 1 block (singular)", () => {
    const layout = worldLayout(1, 0);
    const text = describeWorld(layout);
    assert.ok(text.includes("1 block"), `got: ${text}`);
    assert.ok(!text.includes("1 blocks"), `got: ${text}`);
  });

  it("mentions the Meadow", () => {
    const layout = worldLayout(1, 0);
    const text = describeWorld(layout);
    assert.ok(text.includes("Meadow"), `got: ${text}`);
  });

  it("says 59 more blocks to unlock the Beach", () => {
    const layout = worldLayout(1, 0);
    const text = describeWorld(layout);
    assert.ok(text.includes("59 more blocks to unlock the Beach"), `got: ${text}`);
  });
});

describe("describeWorld: many blocks", () => {
  it("says 8 blocks on 1 island for 8 blocks, 0 bosses", () => {
    const layout = worldLayout(8, 0);
    const text = describeWorld(layout);
    assert.ok(text.includes("8 blocks"), `got: ${text}`);
    assert.ok(text.includes("1 island"), `got: ${text}`);
  });

  it("mentions 2 islands when Beach is unlocked by blocks", () => {
    const layout = worldLayout(70, 0);
    const text = describeWorld(layout);
    assert.ok(text.includes("2 islands"), `got: ${text}`);
    assert.ok(text.includes("Meadow"), `got: ${text}`);
    assert.ok(text.includes("Beach"), `got: ${text}`);
  });

  it("says N more blocks to unlock the Forest when Beach is unlocked", () => {
    const layout = worldLayout(70, 0);
    const text = describeWorld(layout);
    // 70 blocks on 2 islands, need 120 total for Forest; 60 on Meadow + 10 on Beach = 70 placed
    // moreBlocks = 2*60 - 70 = 50
    assert.ok(text.includes("50 more blocks to unlock the Forest"), `got: ${text}`);
  });

  it("no unlock hint when all 4 islands are unlocked", () => {
    const layout = worldLayout(240, 0);
    const text = describeWorld(layout);
    assert.ok(!text.includes("more blocks to unlock"), `got: ${text}`);
  });

  it("says 'You've unlocked every island!' when all 4 are unlocked", () => {
    const layout = worldLayout(240, 0);
    const text = describeWorld(layout);
    assert.ok(text.includes("You've unlocked every island!"), `got: ${text}`);
  });

  it("overflow blocks count toward total in description", () => {
    const layout = worldLayout(241, 0);
    const text = describeWorld(layout);
    assert.ok(text.includes("241 blocks"), `got: ${text}`);
  });
});

describe("describeWorld: 112 blocks", () => {
  it("says 112 blocks on 2 islands, the Meadow and the Beach", () => {
    const layout = worldLayout(112, 0);
    const text = describeWorld(layout);
    assert.ok(text.includes("112 blocks"), `got: ${text}`);
    assert.ok(text.includes("2 islands"), `got: ${text}`);
    assert.ok(text.includes("Meadow"), `got: ${text}`);
    assert.ok(text.includes("Beach"), `got: ${text}`);
  });

  it("says 8 more blocks to unlock the Forest", () => {
    const layout = worldLayout(112, 0);
    const text = describeWorld(layout);
    // 2 islands * 60 = 120 needed; 112 placed → 8 more
    assert.ok(text.includes("8 more blocks to unlock the Forest"), `got: ${text}`);
  });
});

describe("describeWorld: landmarks", () => {
  it("includes landmark count when bosses have been defeated", () => {
    const layout = worldLayout(0, 1);
    const text = describeWorld(layout);
    assert.ok(text.includes("1 landmark"), `got: ${text}`);
  });

  it("uses plural 'landmarks' for more than 1", () => {
    const layout = worldLayout(0, 3);
    const text = describeWorld(layout);
    assert.ok(text.includes("3 landmarks"), `got: ${text}`);
  });

  it("omits landmark clause when 0 bosses defeated", () => {
    const layout = worldLayout(10, 0);
    const text = describeWorld(layout);
    assert.ok(!text.includes("landmark"), `got: ${text}`);
  });
});
