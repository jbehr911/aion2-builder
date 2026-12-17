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
    // Some manastones show a percent stat as a plain number: "Damage Boost +100" is +1%.
    // Confirmed on ArcasArray's stat window (Damage Boost 7.6% + 100 = 8.6%; Back Attack Damage Boost +30 = 0.3%).
    return isPercent ? n / 100 : n / 10000;
  }
  if (isPercent) throw new Error(`Unexpected % on flat stat ${stat}: ${raw}`);
  return n;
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
