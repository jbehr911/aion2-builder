// Effective HP against one kind of incoming PvE hit: how much raw damage it takes to kill you.
import type { Build } from "../model/types.ts";
import { DEFAULT_ASSUMPTIONS, contestChance, type Assumptions } from "./assumptions.ts";
import { computeSheet, type SheetOptions } from "./sheet.ts";
import { TRAINING_DUMMY, type Target } from "./target.ts";

export interface EhpOptions extends SheetOptions {
  target?: Target;
  assumptions?: Assumptions;
}

export interface EhpResult {
  hp: number;
  ehp: number;
  /** Share of a raw hit that actually lands on average (0–1). */
  takenShare: number;
  parts: { defense: number; defenseTerm: number; tolerance: number; evadeChance: number; blockChance: number; enduranceChance: number };
}

export function computeEhp(build: Build, opts: EhpOptions = {}): EhpResult {
  const a = opts.assumptions ?? DEFAULT_ASSUMPTIONS;
  const tg = opts.target ?? TRAINING_DUMMY;
  const sheet = computeSheet(build, opts);
  const v = (k: keyof typeof sheet.totals) => sheet.totals[k] ?? 0;

  const defense = sheet.defense + v("PvEDefense") + (tg.isBoss ? v("BossDefense") : 0);
  const defenseTerm = a.defenseScale * Math.max(0, defense - tg.penetration);
  const afterDefense = Math.max(0, tg.hitDamage - defenseTerm);
  const tolerance = Math.min(1, v("DamageTolerance") + v("PvEDamageTolerance") + (tg.isBoss ? v("BossDamageTolerance") : 0));
  const evasion = sheet.evasion + v("PvEEvasion");
  const evadeChance = contestChance(evasion - tg.accuracy, a.contestCap, a.contestSlope);
  const blockChance = contestChance(sheet.block - tg.accuracy, a.contestCap, a.contestSlope);
  const enduranceChance = Math.min(1, v("Endurance"));

  const expected = afterDefense * (1 - tolerance) * (1 - evadeChance)
    * (1 - blockChance * a.blockReduction) * (1 - enduranceChance * a.enduranceReduction);
  const takenShare = tg.hitDamage > 0 ? expected / tg.hitDamage : 0;
  const ehp = takenShare > 0 ? sheet.hp / takenShare : Infinity;
  return { hp: sheet.hp, ehp, takenShare, parts: { defense, defenseTerm, tolerance, evadeChance, blockChance, enduranceChance } };
}
