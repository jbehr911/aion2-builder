// Fits the parts the API can't see (class base stats, owned-collection effects, wings, pet)
// from an in-game stat window, so the rebuilt sheet matches the game.
import type { StatId } from "../stats/catalog.ts";
import type { Build, Modifier } from "../model/types.ts";
import { withoutSource } from "./compare.ts";
import { computeSheet, type Sheet } from "./sheet.ts";

/** Values from the in-game Stat Info window ("Main Stats" tab). Percents as fractions. */
export interface ObservedSheet {
  attack?: number;
  accuracy?: number;
  criticalHit?: number;
  defense?: number;
  evasion?: number;
  criticalHitResist?: number;
  hp?: number;
  mp?: number;
  combatSpeed?: number;
  moveSpeed?: number;
}

type SheetKey = Exclude<keyof Sheet, "totals" | "attackMin" | "attackMax" | "block">;
const FIT: Record<Exclude<keyof ObservedSheet, "combatSpeed" | "moveSpeed">, { sheet: SheetKey; stat: StatId; inc?: StatId }> = {
  attack: { sheet: "attack", stat: "Attack", inc: "AttackIncrease" },
  accuracy: { sheet: "accuracy", stat: "Accuracy", inc: "AccuracyIncrease" },
  criticalHit: { sheet: "criticalHit", stat: "CriticalHit", inc: "CriticalHitIncrease" },
  defense: { sheet: "defense", stat: "Defense", inc: "DefenseIncrease" },
  evasion: { sheet: "evasion", stat: "Evasion", inc: "EvasionIncrease" },
  criticalHitResist: { sheet: "criticalHitResist", stat: "CriticalHitResist", inc: "CriticalHitResistIncrease" },
  hp: { sheet: "hp", stat: "HP", inc: "HPIncrease" },
  mp: { sheet: "mp", stat: "MP", inc: "MPIncrease" },
};

/** The build with all gear and manastones taken off, except arcana (slots 41+). */
export function stripGear(build: Build): Build {
  const bare = withoutSource(build, (s) => (s.type === "gear" || s.type === "manastone") && (s.slot ?? 0) < 41);
  return { ...bare, weapon: undefined };
}

/**
 * Returns "unexplained" modifiers that close the gap between our sheet for `reference`
 * and what the game showed for it. Flat gaps are fitted before percentage increases,
 * so they scale the same way gear stats do.
 */
export function fitUnexplained(reference: Build, observed: ObservedSheet): Modifier[] {
  const sheet = computeSheet(reference);
  const source = { type: "unexplained" as const, name: "Class base and owned effects (fitted from stat window)" };
  const mods: Modifier[] = [];
  for (const [key, fit] of Object.entries(FIT)) {
    const seen = observed[key as keyof ObservedSheet];
    if (seen === undefined) continue;
    const inc = 1 + (fit.inc ? sheet.totals[fit.inc] ?? 0 : 0);
    const gap = (seen - sheet[fit.sheet]) / inc;
    if (Math.abs(gap) > 1e-9) mods.push({ stat: fit.stat, value: gap, source });
  }
  for (const [key, stat] of [["combatSpeed", "CombatSpeed"], ["moveSpeed", "MoveSpeed"]] as const) {
    const seen = observed[key];
    if (seen === undefined) continue;
    const gap = seen - (sheet.totals[stat] ?? 0);
    if (Math.abs(gap) > 1e-9) mods.push({ stat, value: gap, source });
  }
  return mods;
}
