import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildFromApi } from "../src/import/fromApi.ts";
import { computeSheet } from "../src/calc/sheet.ts";
import { withModifiers } from "../src/calc/compare.ts";
import { fitFromTwoSheets, fitUnexplained, stripGear } from "../src/calc/calibrate.ts";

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

describe("stat window with gear on", () => {
  const geared = read("arcasarray.geared-sheet.json");
  const raw = computeSheet(build).totals;

  it("matches 22 Sub Stats exactly straight from the import, with no fitting", () => {
    const exact = ["CriticalDamageDefense", "DamageBoost", "DamageTolerance", "WeaponDamageBoost", "CriticalDamageBoost",
      "BackDamageBoost", "MultiHitChance", "MultiHitResist", "EndurancePenetration", "RestorationPenetration", "Restoration",
      "PerfectChance", "PerfectResist", "DoubleResist", "PvEEvasion", "PvEDamageBoost", "PvEDamageTolerance",
      "BossAttack", "BossDefense", "BossDamageBoost", "BossDamageTolerance"] as const;
    for (const k of exact) expect(raw[k] ?? 0, k).toBeCloseTo(geared.sub[k], 6);
    expect(raw.CombatSpeed).toBeCloseTo(geared.combatSpeed, 2); // game rounds 18.9% to 19%
  });

  it("predicts Critical Hit, Crit Resist and MP within 0.5% from the no-gear window alone", () => {
    const predicted = computeSheet(withModifiers(build, fitUnexplained(stripGear(build), noGear)));
    for (const k of ["criticalHit", "criticalHitResist", "mp", "accuracy"] as const) {
      expect(Math.abs(predicted[k] - geared[k]) / geared[k], k).toBeLessThan(0.005);
    }
  });

  it("fits both windows exactly when given both, finding the hidden Defense and HP increases", () => {
    const fit = fitFromTwoSheets(build, noGear, geared);
    const bare = computeSheet(withModifiers(stripGear(build), fit));
    const full = computeSheet(withModifiers(build, fit));
    for (const k of ["attack", "accuracy", "criticalHit", "defense", "evasion", "criticalHitResist", "hp", "mp"] as const) {
      expect(bare[k], `no gear ${k}`).toBeCloseTo(noGear[k], 4);
      expect(full[k], `geared ${k}`).toBeCloseTo(geared[k], 4);
    }
    const hidden = (s: string) => fit.find((m) => m.stat === s)?.value ?? 0;
    expect(hidden("DefenseIncrease")).toBeGreaterThan(0.3); // Templar passives such as Ironclad Defense
    expect(hidden("HPIncrease")).toBeGreaterThan(0.5); // Enhance Health and others
    for (const [k, v] of Object.entries(geared.sub)) {
      const ours = k === "Block" ? full.block : full.totals[k as keyof typeof full.totals] ?? 0;
      expect(ours, k).toBeCloseTo(v as number, 6);
    }
  });
});
