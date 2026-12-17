import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildFromApi } from "../src/import/fromApi.ts";
import { computeSheet } from "../src/calc/sheet.ts";
import { withModifiers } from "../src/calc/compare.ts";
import { fitUnexplained, stripGear } from "../src/calc/calibrate.ts";

const read = (f: string) => JSON.parse(readFileSync(new URL(`../fixtures/${f}`, import.meta.url), "utf8"));
const build = buildFromApi(read("arcasarray.json"));
const noGear = read("arcasarray.nogear-sheet.json");

describe("stat window with no gear", () => {
  const bare = computeSheet(stripGear(build));

  it("matches the game's main stats and Combat Speed with no fitting at all", () => {
    expect(bare.totals.STR).toBe(3);
    expect(bare.totals.DEX).toBe(15);
    expect(bare.totals.CON).toBe(9);
    expect(bare.totals.AGI).toBe(8);
    expect(bare.totals.CombatSpeed).toBeCloseTo(noGear.combatSpeed, 6);
  });

  it("fits the rest so the no-gear sheet matches exactly", () => {
    const fitted = computeSheet(withModifiers(stripGear(build), fitUnexplained(stripGear(build), noGear)));
    for (const k of ["attack", "accuracy", "criticalHit", "defense", "evasion", "criticalHitResist", "hp", "mp"] as const) {
      expect(fitted[k], k).toBeCloseTo(noGear[k], 6);
    }
  });
});
