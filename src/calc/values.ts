// Stat weights: how much DPS and eHP a fixed amount of each stat adds to this build.
import type { StatId } from "../stats/catalog.ts";
import type { Build } from "../model/types.ts";
import { compare, withModifiers } from "./compare.ts";
import type { DamageOptions } from "./damage.ts";

export const PROBES: { stat: StatId; amount: number; label: string }[] = [
  { stat: "Attack", amount: 100, label: "+100 Attack" },
  { stat: "AttackBonus", amount: 100, label: "+100 Attack Bonus" },
  { stat: "CriticalHit", amount: 100, label: "+100 Critical Hit" },
  { stat: "CriticalDamageBoost", amount: 0.01, label: "+1% Critical Damage Boost" },
  { stat: "WeaponDamageBoost", amount: 0.01, label: "+1% Weapon Damage Boost" },
  { stat: "DamageBoost", amount: 0.01, label: "+1% Damage Boost" },
  { stat: "PvEDamageBoost", amount: 0.01, label: "+1% PvE Damage Boost" },
  { stat: "DoubleChance", amount: 0.01, label: "+1% Double Chance" },
  { stat: "MultiHitChance", amount: 0.01, label: "+1% Multi-Hit Chance" },
  { stat: "PerfectChance", amount: 0.01, label: "+1% Perfect Chance" },
  { stat: "CombatSpeed", amount: 0.01, label: "+1% Combat Speed" },
  { stat: "STR", amount: 10, label: "+10 Might" },
  { stat: "HP", amount: 1000, label: "+1,000 HP" },
  { stat: "Defense", amount: 100, label: "+100 Defense" },
  { stat: "Block", amount: 100, label: "+100 Block" },
  { stat: "DamageTolerance", amount: 0.01, label: "+1% Damage Tolerance" },
];

export function statValues(build: Build, opts: DamageOptions = {}) {
  return PROBES.map((p) => {
    const after = withModifiers(build, [{ stat: p.stat, value: p.amount, source: { type: "base", name: "probe" } }]);
    const d = compare(build, after, opts);
    return { ...p, dpsPct: d.dpsPct, ehpPct: d.ehpPct };
  });
}
