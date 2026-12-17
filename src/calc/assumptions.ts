// Numbers the game does not publish. Each one is a community estimate or our own placeholder,
// kept in one place so the in-game stat window and testing can replace them.

export interface Assumptions {
  /** Defense after Penetration reduces each hit by this share of it (PvE). Tester-confirmed. */
  defenseScale: number;
  /** Base critical damage multiplier before Critical Damage Boost. Korean research. */
  critBase: number;
  /** Crit chance cap on the global service, per client text. */
  critCap: number;
  /** Chance gained per point of advantage in a contest (crit vs resist, accuracy vs evasion), near zero. Estimate: 6.5% per 100. */
  contestSlope: number;
  /** Upper limit of any contest chance other than crit. Korean model. */
  contestCap: number;
  /** Expected extra damage per 1.0 of Multi-Hit chance. Estimate from 0.33% per 1% at 36–40%. */
  multiHitValue: number;
  /** Share of damage a successful block removes. Placeholder until tested. */
  blockReduction: number;
  /** Share of damage Endurance removes when it triggers. Client text: halves. */
  enduranceReduction: number;
}

export const DEFAULT_ASSUMPTIONS: Assumptions = {
  defenseScale: 0.1,
  critBase: 1.5,
  critCap: 0.5,
  contestSlope: 0.065 / 100,
  contestCap: 0.8,
  multiHitValue: 0.33,
  blockReduction: 0.5,
  enduranceReduction: 0.5,
};

/**
 * Chance from a stat contest, e.g. your Critical Hit minus the target's Critical Hit Resist.
 * Rises at contestSlope per point near zero and flattens toward cap (diminishing returns).
 */
export function contestChance(advantage: number, cap: number, slope: number): number {
  if (advantage <= 0) return 0;
  return cap * (1 - Math.exp((-slope * advantage) / cap));
}
