// Path of Building style deltas: what a change does to DPS and eHP.
import type { Build, Modifier, Source } from "../model/types.ts";
import { computeDamage, type DamageOptions } from "./damage.ts";
import { computeEhp } from "./ehp.ts";

export interface Summary { dpsIndex: number; perHit: number; hp: number; ehp: number }
export interface Delta { before: Summary; after: Summary; dpsPct: number; ehpPct: number }

export function summarize(build: Build, opts: DamageOptions = {}): Summary {
  const d = computeDamage(build, opts);
  const e = computeEhp(build, opts);
  return { dpsIndex: d.dpsIndex, perHit: d.perHit, hp: e.hp, ehp: e.ehp };
}

export function compare(before: Build, after: Build, opts: DamageOptions = {}): Delta {
  const b = summarize(before, opts);
  const a = summarize(after, opts);
  const pct = (x: number, y: number) => (x === 0 ? 0 : (y - x) / x);
  return { before: b, after: a, dpsPct: pct(b.dpsIndex, a.dpsIndex), ehpPct: pct(b.ehp, a.ehp) };
}

/** A copy of the build with extra modifiers, e.g. "+50 Critical Hit" to see what it is worth. */
export function withModifiers(build: Build, mods: Modifier[]): Build {
  return { ...build, modifiers: [...build.modifiers, ...mods] };
}

/** A copy of the build without the modifiers from matching sources, e.g. one title or one item. */
export function withoutSource(build: Build, match: (s: Source) => boolean): Build {
  return { ...build, modifiers: build.modifiers.filter((m) => !match(m.source)) };
}
