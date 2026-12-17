import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildFromApi } from "../src/import/fromApi.ts";
import { computeDamage } from "../src/calc/damage.ts";
import { computeEhp } from "../src/calc/ehp.ts";
import { compare, withModifiers, withoutSource } from "../src/calc/compare.ts";
import { contestChance } from "../src/calc/assumptions.ts";
import { TRAINING_DUMMY } from "../src/calc/target.ts";

const build = buildFromApi(JSON.parse(readFileSync(new URL("../fixtures/arcasarray.json", import.meta.url), "utf8")));
const probe = { type: "base" as const, name: "probe" };

describe("damage", () => {
  it("is positive and grows with Attack, Critical Hit and Damage Boost", () => {
    const base = computeDamage(build).dpsIndex;
    expect(base).toBeGreaterThan(0);
    for (const [stat, value] of [["Attack", 100], ["CriticalHit", 100], ["DamageBoost", 0.01]] as const) {
      expect(computeDamage(withModifiers(build, [{ stat, value, source: probe }])).dpsIndex, stat).toBeGreaterThan(base);
    }
  });

  it("drops against target defense, and Penetration wins it back", () => {
    const armored = { ...TRAINING_DUMMY, defense: 5000 };
    const plain = computeDamage(build).perHit;
    const hit = computeDamage(build, { target: armored }).perHit;
    expect(hit).toBeLessThan(plain);
    const pierced = computeDamage(withModifiers(build, [{ stat: "Penetration", value: 1000, source: probe }]), { target: armored }).perHit;
    expect(pierced).toBeGreaterThan(hit);
  });

  it("caps crit chance at 50% on global", () => {
    const crit = computeDamage(withModifiers(build, [{ stat: "CriticalHit", value: 50000, source: probe }]));
    expect(crit.parts.critChance).toBeCloseTo(0.5, 6);
  });
});

describe("eHP", () => {
  it("is at least HP and grows with HP, Defense and Damage Tolerance", () => {
    const base = computeEhp(build);
    expect(base.ehp).toBeGreaterThanOrEqual(base.hp);
    for (const [stat, value] of [["HP", 1000], ["Defense", 1000], ["DamageTolerance", 0.05]] as const) {
      expect(computeEhp(withModifiers(build, [{ stat, value, source: probe }])).ehp, stat).toBeGreaterThan(base.ehp);
    }
  });
});

describe("compare", () => {
  it("shows the cost of removing a title", () => {
    const d = compare(build, withoutSource(build, (s) => s.name === "Title: Saint of Altgard"));
    expect(d.ehpPct).toBeLessThan(0);
    expect(d.dpsPct).toBeCloseTo(0, 9);
  });
});

describe("contestChance", () => {
  it("starts at the slope, flattens and never passes the cap", () => {
    expect(contestChance(0, 0.8, 0.00065)).toBe(0);
    expect(contestChance(10, 0.8, 0.00065)).toBeCloseTo(0.0065, 3);
    expect(contestChance(100000, 0.8, 0.00065)).toBeLessThanOrEqual(0.8);
  });
});
