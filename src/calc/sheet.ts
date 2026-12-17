// Adds up every modifier into stat totals, then derives the character sheet values.
import { POINT_EFFECTS, POINT_EFFECT_PER_POINT, type StatId } from "../stats/catalog.ts";
import type { Build, Modifier } from "../model/types.ts";

export interface SheetOptions {
  /** Conditional effects to switch off, by their condition text. All are on by default. */
  disabledConditions?: string[];
}

export type Totals = Partial<Record<StatId, number>>;

export interface Sheet {
  totals: Totals;
  attack: number;
  attackMin: number;
  attackMax: number;
  accuracy: number;
  criticalHit: number;
  defense: number;
  evasion: number;
  block: number;
  criticalHitResist: number;
  hp: number;
  mp: number;
}

export function activeModifiers(build: Build, opts: SheetOptions = {}): Modifier[] {
  const off = new Set(opts.disabledConditions ?? []);
  return build.modifiers.filter((m) => !m.condition || !off.has(m.condition));
}

export function sumTotals(mods: Modifier[]): Totals {
  const totals: Totals = {};
  for (const m of mods) totals[m.stat] = (totals[m.stat] ?? 0) + m.value;
  // Base and deity points grant 0.1% of their linked stats per point.
  for (const [pointStat, effects] of Object.entries(POINT_EFFECTS)) {
    const points = totals[pointStat as StatId] ?? 0;
    for (const e of effects) totals[e] = (totals[e] ?? 0) + points * POINT_EFFECT_PER_POINT;
  }
  return totals;
}

/**
 * Sheet values. Assumption until checked against the in-game stat window: "increase" percentages
 * scale the plain stat (Attack, Defense...) but not the matching "Bonus" stat, as in the community
 * damage formula's Attack step.
 */
export function computeSheet(build: Build, opts: SheetOptions = {}): Sheet {
  const t = sumTotals(activeModifiers(build, opts));
  const v = (s: StatId) => t[s] ?? 0;
  const attackInc = 1 + v("AttackIncrease");
  const spread = build.weapon ? build.weapon.max - build.weapon.min : 0;
  const attackMax = v("Attack") * attackInc + v("AttackBonus");
  const attackMin = (v("Attack") - spread) * attackInc + v("AttackBonus");
  return {
    totals: t,
    attack: (attackMin + attackMax) / 2,
    attackMin,
    attackMax,
    accuracy: v("Accuracy") * (1 + v("AccuracyIncrease")) + v("AccuracyBonus"),
    criticalHit: v("CriticalHit") * (1 + v("CriticalHitIncrease")),
    defense: v("Defense") * (1 + v("DefenseIncrease")) + v("DefenseBonus"),
    evasion: v("Evasion") * (1 + v("EvasionIncrease")) + v("EvasionBonus"),
    block: v("Block") * (1 + v("BlockIncrease")),
    criticalHitResist: v("CriticalHitResist") * (1 + v("CriticalHitResistIncrease")),
    hp: v("HP") * (1 + v("HPIncrease")),
    mp: v("MP") * (1 + v("MPIncrease")),
  };
}
