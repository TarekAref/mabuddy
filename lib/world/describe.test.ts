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

  it("mentions defeating a boss to unlock the Beach", () => {
    const layout = worldLayout(0, 0);
    const text = describeWorld(layout);
    assert.ok(text.includes("Defeat a boss quest to unlock the Beach"), `got: ${text}`);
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

  it("mentions defeating a boss to unlock the Beach", () => {
    const layout = worldLayout(1, 0);
    const text = describeWorld(layout);
    assert.ok(text.includes("Defeat a boss quest to unlock the Beach"), `got: ${text}`);
  });
});

describe("describeWorld: many blocks", () => {
  it("says 8 blocks on 1 island for 8 blocks, 0 bosses", () => {
    const layout = worldLayout(8, 0);
    const text = describeWorld(layout);
    assert.ok(text.includes("8 blocks"), `got: ${text}`);
    assert.ok(text.includes("1 island"), `got: ${text}`);
  });

  it("mentions 2 islands when Beach is unlocked", () => {
    const layout = worldLayout(10, 1);
    const text = describeWorld(layout);
    assert.ok(text.includes("2 islands"), `got: ${text}`);
    assert.ok(text.includes("Meadow"), `got: ${text}`);
    assert.ok(text.includes("Beach"), `got: ${text}`);
  });

  it("mentions unlock next island when not all unlocked", () => {
    const layout = worldLayout(10, 1);
    const text = describeWorld(layout);
    assert.ok(text.includes("Defeat a boss quest to unlock the Forest"), `got: ${text}`);
  });

  it("no unlock hint when all 4 islands are unlocked", () => {
    const layout = worldLayout(10, 3);
    const text = describeWorld(layout);
    assert.ok(!text.includes("Defeat"), `got: ${text}`);
  });

  it("says 'You've unlocked every island!' when all 4 are unlocked", () => {
    const layout = worldLayout(10, 3);
    const text = describeWorld(layout);
    assert.ok(text.includes("You've unlocked every island!"), `got: ${text}`);
  });

  it("overflow blocks count toward total in description", () => {
    const layout = worldLayout(65, 0);
    const text = describeWorld(layout);
    assert.ok(text.includes("65 blocks"), `got: ${text}`);
  });
});
