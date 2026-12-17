// The enemy we compute against. Defaults are a neutral training dummy; boss presets come later.

export interface Target {
  name: string;
  defense: number;
  criticalHitResist: number;
  evasion: number;
  /** Target's block (parry) against your Accuracy. */
  block: number;
  damageTolerance: number;
  doubleResist: number;
  isBoss: boolean;
  /** Raw damage of one incoming hit, before your defenses, for eHP. */
  hitDamage: number;
  accuracy: number;
  penetration: number;
}

export const TRAINING_DUMMY: Target = {
  name: "Training dummy (no defenses)",
  defense: 0,
  criticalHitResist: 0,
  evasion: 0,
  block: 0,
  damageTolerance: 0,
  doubleResist: 0,
  isBoss: true,
  hitDamage: 10000,
  accuracy: 0,
  penetration: 0,
};
