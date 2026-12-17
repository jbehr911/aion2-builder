import type { StatId } from "../stats/catalog.ts";

export type SourceType =
  | "base" | "gear" | "manastone" | "arcana-set" | "title" | "daevanion" | "wing" | "pet" | "unexplained";

export interface Source {
  type: SourceType;
  /** Human label, e.g. "Aulamus Longsword +13" or "Daevanion: Nezekan". */
  name: string;
  /** Equipment slot number for gear and manastones, board id for Daevanion. */
  slot?: number;
}

export interface Modifier {
  stat: StatId;
  /** Flat amount, or a fraction for fraction stats (0.05 = 5%). */
  value: number;
  source: Source;
  /** Present when the effect only applies sometimes, e.g. "when HP is 70% or more". */
  condition?: string;
}

export interface SkillState {
  id: number;
  name: string;
  kind: "active" | "passive" | "stigma";
  level: number;
  equipped: boolean;
}

/** An effect we imported but cannot turn into numbers yet. */
export interface Unmodeled {
  source: Source;
  text: string;
  reason: string;
}

export interface Build {
  name: string;
  className: string;
  server: string;
  level: number;
  combatPower: number;
  itemLevel: number;
  modifiers: Modifier[];
  skills: SkillState[];
  /** Skill level bonuses from Daevanion nodes, by skill name. */
  skillLevelBonus: Record<string, number>;
  unmodeled: Unmodeled[];
  /** Main weapon Attack range (enchant included); Perfect hits use the top of it. */
  weapon?: { min: number; max: number };
  /** Base and deity stat totals as the official API reports them, for checking. */
  reportedPoints: Partial<Record<StatId, number>>;
}
