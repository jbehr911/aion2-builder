import { describe, expect, it } from "vitest";
import { parseEffectText, parseAmount, isRating } from "../src/stats/parse.ts";

describe("parseEffectText", () => {
  it("reads flat bonuses", () => {
    expect(parseEffectText("Critical Hit +50")).toEqual({ stat: "CriticalHit", value: 50 });
    expect(parseEffectText("HP +1,000")).toEqual({ stat: "HP", value: 1000 });
  });
  it("reads percent bonuses as fractions", () => {
    expect(parseEffectText("PvE Damage Boost +3.1%")).toEqual({ stat: "PvEDamageBoost", value: 0.031 });
  });
  it("stores reductions written with a minus as positive amounts", () => {
    expect(parseEffectText("Cooldown -4.1%")?.value).toBeCloseTo(0.041);
    expect(parseEffectText("MP Cost -3.1%")?.stat).toBe("MPCostReduction");
  });
  it("keeps the condition of a conditional bonus", () => {
    expect(parseEffectText("+60 PvE Attack when HP is 70% or more")).toEqual({
      stat: "PvEAttack", value: 60, condition: "HP is 70% or more",
    });
  });
  it("returns undefined for text that is not a stat", () => {
    expect(parseEffectText("Restores 1,500 MP when MP is 20% or less [Cooldown: 30s]")).toBeUndefined();
  });
});

describe("parseAmount", () => {
  it("flags percent stats shown as plain numbers", () => {
    expect(isRating("+100", "DamageBoost")).toBe(true);
    expect(isRating("4.6%", "DamageBoost")).toBe(false);
    expect(() => parseAmount("+100", "DamageBoost")).toThrow();
  });
});
