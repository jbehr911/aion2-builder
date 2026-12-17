// Expected PvE damage per hit and a DPS index, using the community-confirmed formula:
// (A × skill coefficient + skill flat − defense term) × B × C
import type { Build } from "../model/types.ts";
import { DEFAULT_ASSUMPTIONS, contestChance, type Assumptions } from "./assumptions.ts";
import { computeSheet, type SheetOptions } from "./sheet.ts";
import { TRAINING_DUMMY, type Target } from "./target.ts";

export interface DamageOptions extends SheetOptions {
  target?: Target;
  assumptions?: Assumptions;
  /** Skill attack ratio (1 = 100% of Attack) and flat skill damage. Defaults to a 100% reference hit. */
  skillCoefficient?: number;
  skillFlat?: number;
  /** Power Shard multiplier: 1 none, 1.05 Power Shard, 1.10 Superior. */
  powerShard?: number;
  position?: "none" | "front" | "back";
}

export interface DamageResult {
  /** Expected damage of one reference hit, all chances averaged in. */
  perHit: number;
  /** perHit × attack rate factor (Combat Speed and Cooldown Reduction). Use for comparisons. */
  dpsIndex: number;
  parts: {
    attackStep: number; hitChance: number; critChance: number; critMultiplier: number;
    doubleChance: number; perfectChance: number; multiHitFactor: number; damageBoost: number;
    defenseTerm: number; rateFactor: number;
  };
}

export function computeDamage(build: Build, opts: DamageOptions = {}): DamageResult {
  const a = opts.assumptions ?? DEFAULT_ASSUMPTIONS;
  const tg = opts.target ?? TRAINING_DUMMY;
  const sheet = computeSheet(build, opts);
  const t = sheet.totals;
  const v = (k: keyof typeof t) => t[k] ?? 0;

  const multiHitFactor = 1 + v("MultiHitChance") * a.multiHitValue;
  const powerShard = opts.powerShard ?? 1;
  const weaponBoost = 1 + v("WeaponDamageBoost");
  const attackInc = 1 + v("AttackIncrease");
  const positional = opts.position === "back" ? v("BackAttack") : opts.position === "front" ? v("FrontAttack") : 0;
  const flatAdds = v("PvEAttack") + (tg.isBoss ? v("BossAttack") : 0) + positional;

  // Perfect hits use the top of the Attack range; other hits average over it.
  const perfectChance = Math.min(1, v("PerfectChance"));
  const spread = build.weapon ? build.weapon.max - build.weapon.min : 0;
  const pureAvg = v("Attack") - spread / 2;
  const pure = (1 - perfectChance) * pureAvg + perfectChance * v("Attack");
  const attackStep = (pure * weaponBoost * multiHitFactor * powerShard + v("AttackBonus")) * attackInc + flatAdds;

  const coef = opts.skillCoefficient ?? 1;
  const defenseTerm = a.defenseScale * Math.max(0, tg.defense - v("Penetration"));
  const base = Math.max(0, attackStep * coef + (opts.skillFlat ?? 0) - defenseTerm);

  const damageBoost = Math.max(0, 1 + v("DamageBoost") + v("PvEDamageBoost") + (tg.isBoss ? v("BossDamageBoost") : 0) - tg.damageTolerance);
  const critChance = Math.min(a.critCap, contestChance(sheet.criticalHit - tg.criticalHitResist, 1, a.contestSlope));
  const critMultiplier = a.critBase + v("CriticalDamageBoost");
  const critFactor = 1 + critChance * (critMultiplier - 1);
  const doubleChance = Math.max(0, Math.min(1, v("DoubleChance") - tg.doubleResist));
  const doubleFactor = 1 + doubleChance;
  const positionBoost = opts.position === "back" ? 1 + v("BackDamageBoost") : opts.position === "front" ? 1 + v("FrontDamageBoost") : 1;

  // Missed or parried hits deal nothing (estimate: same contest curve, your Accuracy vs their stat).
  const miss = contestChance(tg.evasion - sheet.accuracy, a.contestCap, a.contestSlope);
  const parry = contestChance(tg.block - sheet.accuracy, a.contestCap, a.contestSlope);
  const hitChance = (1 - miss) * (1 - parry);

  const perHit = base * damageBoost * critFactor * doubleFactor * positionBoost * hitChance;
  const cdr = Math.min(0.9, v("CooldownReduction"));
  const rateFactor = (1 + v("CombatSpeed")) / (1 - cdr);
  return {
    perHit,
    dpsIndex: perHit * rateFactor,
    parts: { attackStep, hitChance, critChance, critMultiplier, doubleChance, perfectChance, multiHitFactor, damageBoost, defenseTerm, rateFactor },
  };
}
