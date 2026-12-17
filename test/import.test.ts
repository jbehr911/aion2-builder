import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildFromApi } from "../src/import/fromApi.ts";
import { parseEffectText } from "../src/stats/parse.ts";
import { sumTotals } from "../src/calc/sheet.ts";

// Live data for ArcasArray (Templar, Lumiel, NA West), read from the official API on 2026-12-17.
const raw = JSON.parse(readFileSync(new URL("../fixtures/arcasarray.json", import.meta.url), "utf8"));
const build = buildFromApi(raw);

describe("buildFromApi on ArcasArray", () => {
  it("reads the profile", () => {
    expect(build).toMatchObject({ name: "ArcasArray", className: "Templar", server: "Lumiel", level: 45, itemLevel: 2009 });
  });

  it("imports all 35 Templar skills, 13 of them stigmas", () => {
    expect(build.skills).toHaveLength(35);
    expect(build.skills.filter((s) => s.kind === "stigma")).toHaveLength(13);
  });

  it("matches the API's base and deity stat totals exactly", () => {
    const totals = sumTotals(build.modifiers.filter((m) => !m.condition));
    for (const [stat, reported] of Object.entries(build.reportedPoints)) {
      expect(totals[stat as keyof typeof totals] ?? 0, stat).toBeCloseTo(reported!, 6);
    }
  });

  it("sums each Daevanion board's open nodes to the board's own effect summary", () => {
    for (const [boardId, detail] of Object.entries<any>(raw.boards)) {
      const ours: Record<string, number> = {};
      for (const m of build.modifiers) if (m.source.type === "daevanion" && m.source.slot === Number(boardId)) ours[m.stat] = (ours[m.stat] ?? 0) + m.value;
      const theirs: Record<string, number> = {};
      for (const e of detail.openStatEffectList ?? []) {
        const p = parseEffectText(e.desc);
        if (p) theirs[p.stat] = (theirs[p.stat] ?? 0) + p.value;
      }
      expect(Object.keys(ours).sort(), `board ${boardId}`).toEqual(Object.keys(theirs).sort());
      for (const k of Object.keys(theirs)) expect(ours[k], `board ${boardId} ${k}`).toBeCloseTo(theirs[k], 6);
    }
  });

  it("counts Daevanion skill level nodes per skill", () => {
    expect(Object.values(build.skillLevelBonus).every((n) => n > 0)).toBe(true);
  });

  it("imports equipped titles", () => {
    const titleStats = build.modifiers.filter((m) => m.source.name === "Title: Saint of Altgard").map((m) => m.stat).sort();
    expect(titleStats).toEqual(["Block", "DamageTolerance", "DefenseBonus"]);
  });

  it("only applies arcana set bonuses that have enough pieces", () => {
    const sets = build.modifiers.filter((m) => m.source.type === "arcana-set").map((m) => m.source.name);
    expect(sets).toContain("Primal Vigor (2 pieces)");
    expect(sets.some((s) => s.includes("(4 pieces)"))).toBe(false);
  });

  it("lists what it cannot model instead of guessing", () => {
    const reasons = build.unmodeled.map((u) => u.source.type);
    expect(reasons).toContain("wing");
    expect(build.unmodeled.some((u) => u.text.startsWith("Damage Boost +100"))).toBe(true);
  });

  it("reads the main weapon's Attack range", () => {
    expect(build.weapon).toEqual({ min: 287 + 103, max: 359 + 103 });
  });
});
