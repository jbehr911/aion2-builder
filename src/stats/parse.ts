import { API_STAT_IDS, FRACTION_STATS, TEXT_STAT_NAMES, type StatId } from "./catalog.ts";

export interface ParsedEffect {
  stat: StatId;
  value: number;
  condition?: string;
}

/** "13%" → 0.13 for fraction stats; "1,100" → 1100 otherwise. */
export function parseAmount(raw: string, stat: StatId): number {
  const text = String(raw).replace(/,/g, "").trim();
  const n = Number.parseFloat(text);
  if (!Number.isFinite(n)) return 0;
  const isPercent = text.endsWith("%");
  if (FRACTION_STATS.has(stat)) {
    // Some items show a percent stat as a plain number ("Damage Boost +100"): a rating whose
    // conversion to percent is unknown. Callers check isRating() first.
    if (!isPercent) throw new RatingError(stat, raw);
    return n / 100;
  }
  if (isPercent) throw new Error(`Unexpected % on flat stat ${stat}: ${raw}`);
  return n;
}

export class RatingError extends Error {
  constructor(public stat: StatId, public raw: string) {
    super(`${stat} shown as a plain number (${raw}); its conversion to percent is unknown`);
  }
}

/** True when a value for a percent stat is a plain number, which we cannot convert yet. */
export function isRating(raw: string, stat: StatId): boolean {
  return FRACTION_STATS.has(stat) && !String(raw).trim().endsWith("%");
}

export function apiStat(id: string): StatId | undefined {
  return API_STAT_IDS[id];
}

// "Critical Hit +50", "Cooldown Reduction +3%", "Cooldown -4.1%", "HP increase +6.4%"
const SIMPLE = /^(.+?)\s*([+-])\s*([\d,.]+)(%?)$/;
// "+60 PvE Attack when HP is 70% or more"
const LEADING = /^([+-])([\d,.]+)(%?)\s+(.+?)(?:\s+when\s+(.+))?$/;

/** Parses one line of effect text. Returns undefined for text that is not a plain stat bonus. */
export function parseEffectText(desc: string): ParsedEffect | undefined {
  const text = desc.trim();
  let name: string, sign: string, num: string, pct: string, condition: string | undefined;
  let m = SIMPLE.exec(text);
  if (m) {
    [, name, sign, num, pct] = m;
  } else if ((m = LEADING.exec(text))) {
    [, sign, num, pct, name, condition] = m;
  } else {
    return undefined;
  }
  const stat = TEXT_STAT_NAMES[name.trim()];
  if (!stat) return undefined;
  const value = parseAmount(num + pct, stat);
  // "Cooldown -4%" and "MP Cost -7%" are reductions we store as positive amounts.
  const negativeIsGood = stat === "CooldownReduction" || stat === "MPCostReduction";
  const signed = sign === "-" && !negativeIsGood ? -value : value;
  return condition ? { stat, value: signed, condition } : { stat, value: signed };
}
