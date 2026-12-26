import { describe, expect, it } from "vitest";
import { SPECIAL_GOALS, SpecialRun } from "@/lib/game/specialChallenges";

describe("special challenges", () => {
  it("requires the target value and allows merges after the last drop", () => {
    const run = new SpecialRun(SPECIAL_GOALS[0]);
    for (let i = 0; i < 10; i++) run.drop(i * 100);
    run.merge(16, 2);
    expect(run.shouldEnd(3899)).toBe(false);
    run.merge(32, 1);
    expect(run.shouldEnd(3900)).toBe(true);
    expect(run.completed).toBe(true);
  });

  it("ends an unsuccessful run after the final drop settles", () => {
    const run = new SpecialRun(SPECIAL_GOALS[1]);
    for (let i = 0; i < 15; i++) run.drop(100);
    run.merge(64, 2);
    expect(run.shouldEnd(3099)).toBe(false);
    expect(run.shouldEnd(3100)).toBe(true);
    expect(run.completed).toBe(false);
  });

  it("recognizes a three-merge combo", () => {
    const run = new SpecialRun(SPECIAL_GOALS[1]);
    run.merge(4, 3);
    expect(run.shouldEnd(0)).toBe(true);
  });
});
