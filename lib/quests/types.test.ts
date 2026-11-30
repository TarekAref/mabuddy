import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { BOSS_TYPES } from "./types.ts";

describe("BOSS_TYPES", () => {
  it("includes exam, paper, project, presentation", () => {
    assert.ok(BOSS_TYPES.has("exam"));
    assert.ok(BOSS_TYPES.has("paper"));
    assert.ok(BOSS_TYPES.has("project"));
    assert.ok(BOSS_TYPES.has("presentation"));
  });

  it("does not include quiz, assignment, lab, other", () => {
    assert.ok(!BOSS_TYPES.has("quiz"));
    assert.ok(!BOSS_TYPES.has("assignment"));
    assert.ok(!BOSS_TYPES.has("lab"));
    assert.ok(!BOSS_TYPES.has("other"));
  });
});
