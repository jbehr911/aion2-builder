// Fits the parts the API can't see (class base stats, passive skills, owned-collection effects,
// wings, pet) from in-game stat windows, so the rebuilt sheet matches the game.
import type { StatId } from "../stats/catalog.ts";
import type { Build, Modifier } from "../model/types.ts";
import { withoutSource } from "./compare.ts";
import { computeSheet, type Sheet } from "./sheet.ts";

/** Values from the in-game Stat Info window. Percents as fractions. */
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
  /** Sub Stats tab values, by stat id (e.g. { DamageBoost: 0.086, Penetration: 1380 }). */
  sub?: Partial<Record<StatId, number>>;
}

type MainKey = "attack" | "accuracy" | "criticalHit" | "defense" | "evasion" | "criticalHitResist" | "hp" | "mp";
const MAIN: Record<MainKey, { stat: StatId; inc: StatId; bonus?: StatId }> = {
  attack: { stat: "Attack", inc: "AttackIncrease", bonus: "AttackBonus" },
  accuracy: { stat: "Accuracy", inc: "AccuracyIncrease", bonus: "AccuracyBonus" },
  criticalHit: { stat: "CriticalHit", inc: "CriticalHitIncrease" },
  defense: { stat: "Defense", inc: "DefenseIncrease", bonus: "DefenseBonus" },
  evasion: { stat: "Evasion", inc: "EvasionIncrease", bonus: "EvasionBonus" },
  criticalHitResist: { stat: "CriticalHitResist", inc: "CriticalHitResistIncrease" },
  hp: { stat: "HP", inc: "HPIncrease" },
  mp: { stat: "MP", inc: "MPIncrease" },
};

const SOURCE = { type: "unexplained" as const, name: "Class base, passives and owned effects (fitted from stat window)" };

/** The build with all gear and manastones taken off, except arcana (slots 41+). */
export function stripGear(build: Build): Build {
  const bare = withoutSource(build, (s) => (s.type === "gear" || s.type === "manastone") && (s.slot ?? 0) < 41);
  return { ...bare, weapon: undefined };
}

/** Plain (pre-increase) amount behind a sheet value, ignoring the matching Bonus stat. */
function plainPart(sheet: Sheet, key: MainKey): { plain: number; inc: number; bonus: number } {
  const m = MAIN[key];
  const t = sheet.totals;
  const inc = t[m.inc] ?? 0;
  const bonus = m.bonus ? t[m.bonus] ?? 0 : 0;
  const plain = key === "attack" ? (sheet.attack - bonus) / (1 + inc) : (sheet[key] - bonus) / (1 + inc);
  return { plain, inc, bonus };
}

/**
 * One stat window: flat gaps, fitted before percentage increases so they scale like gear.
 */
export function fitUnexplained(reference: Build, observed: ObservedSheet): Modifier[] {
  const sheet = computeSheet(reference);
  const mods: Modifier[] = [];
  for (const key of Object.keys(MAIN) as MainKey[]) {
    const seen = observed[key];
    if (seen === undefined) continue;
    const { plain, inc, bonus } = plainPart(sheet, key);
    const gap = (seen - bonus) / (1 + inc) - plain;
    if (Math.abs(gap) > 1e-9) mods.push({ stat: MAIN[key].stat, value: gap, source: SOURCE });
  }
  mods.push(...fitDirect(sheet, observed));
  return mods;
}

function fitDirect(sheet: Sheet, observed: ObservedSheet): Modifier[] {
  const mods: Modifier[] = [];
  const direct: Partial<Record<StatId, number>> = { ...observed.sub };
  if (observed.combatSpeed !== undefined) direct.CombatSpeed = observed.combatSpeed;
  if (observed.moveSpeed !== undefined) direct.MoveSpeed = observed.moveSpeed;
  for (const [stat, seen] of Object.entries(direct) as [StatId, number][]) {
    // Block in the stat window is after Block increase; everything else here is a plain total.
    const gap = stat === "Block"
      ? seen / (1 + (sheet.totals.BlockIncrease ?? 0)) - (sheet.totals.Block ?? 0)
      : seen - (sheet.totals[stat] ?? 0);
    if (Math.abs(gap) > 1e-9) mods.push({ stat, value: gap, source: SOURCE });
  }
  return mods;
}

/**
 * Two stat windows of the same character, without gear and with it. Fits, per main stat, both a
 * flat gap and a hidden percentage increase (e.g. Ironclad Defense's +Defense %), so changing gear
 * scales the way the game does. Sub stats are fitted as flat gaps on the geared window.
 */
export function fitFromTwoSheets(build: Build, bareObserved: ObservedSheet, gearedObserved: ObservedSheet): Modifier[] {
  const s0 = computeSheet(stripGear(build));
  const s1 = computeSheet(build);
  const mods: Modifier[] = [];
  for (const key of Object.keys(MAIN) as MainKey[]) {
    const o0 = bareObserved[key], o1 = gearedObserved[key];
    if (o0 === undefined || o1 === undefined) continue;
    const a = plainPart(s0, key), b = plainPart(s1, key);
    // (a.plain + R)(1 + a.inc + P) = o0 - a.bonus ; (b.plain + R)(1 + b.inc + P) = o1 - b.bonus
    const y0 = o0 - a.bonus, y1 = o1 - b.bonus, D = b.plain - a.plain, d = b.inc - a.inc;
    let x: number; // x = 1 + a.inc + P
    if (Math.abs(D) < 1e-9) { x = 1 + a.inc; } // gear adds none of this stat: only a flat gap is identifiable
    else if (Math.abs(d) < 1e-12) { x = (y1 - y0) / D; }
    else {
      // D x² + (D d + y0 − y1) x + y0 d = 0, take the root nearest 1
      const B = D * d + y0 - y1, disc = B * B - 4 * D * y0 * d;
      const r1 = (-B + Math.sqrt(disc)) / (2 * D), r2 = (-B - Math.sqrt(disc)) / (2 * D);
      x = Math.abs(r1 - 1) < Math.abs(r2 - 1) ? r1 : r2;
    }
    const P = x - 1 - a.inc;
    const R = y0 / x - a.plain;
    if (Math.abs(R) > 1e-9) mods.push({ stat: MAIN[key].stat, value: R, source: SOURCE });
    if (Math.abs(P) > 1e-9) mods.push({ stat: MAIN[key].inc, value: P, source: SOURCE });
  }
  // Direct stats from the geared window, after the main-stat fit (increases don't touch them).
  const fitted = computeSheet({ ...build, modifiers: [...build.modifiers, ...mods] });
  mods.push(...fitDirect(fitted, gearedObserved));
  return mods;
}
