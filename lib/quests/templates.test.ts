import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getTemplateSteps } from "./templates.ts";

describe("getTemplateSteps", () => {
  it("returns exam steps that are study/practice only", () => {
    const steps = getTemplateSteps("exam");
    assert.ok(steps.length >= 2);
    for (const s of steps) {
      assert.ok(s.minutes > 0, `step "${s.title}" must have positive minutes`);
      // No "write it for me" style titles
      const lower = s.title.toLowerCase();
      assert.ok(!lower.includes("write the exam"), `step "${s.title}" looks like graded work`);
    }
  });

  it("returns paper steps that are planning/drafting, not graded submission", () => {
    const steps = getTemplateSteps("paper");
    assert.ok(steps.length >= 3);
    const titles = steps.map((s) => s.title.toLowerCase());
    // Should have an outline or planning step
    assert.ok(titles.some((t) => t.includes("outline") || t.includes("source") || t.includes("draft")));
  });

  it("all step types have at least one step", () => {
    const types = ["exam", "paper", "project", "presentation", "quiz", "assignment", "lab", "other"] as const;
    for (const t of types) {
      const steps = getTemplateSteps(t);
      assert.ok(steps.length >= 1, `${t} should have at least one step`);
    }
  });

  it("all minutes are positive integers", () => {
    const types = ["exam", "paper", "project", "presentation", "quiz", "assignment", "lab", "other"] as const;
    for (const t of types) {
      for (const s of getTemplateSteps(t)) {
        assert.ok(Number.isInteger(s.minutes) && s.minutes > 0, `${t}/"${s.title}" minutes must be a positive integer`);
      }
    }
  });
});
