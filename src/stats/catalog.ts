// Every stat the builder tracks, with the names the official API and in-game text use for it.

export type StatId =
  // Base and deity stats (points)
  | "STR" | "DEX" | "INT" | "CON" | "AGI" | "WIS"
  | "Justice" | "Freedom" | "Illusion" | "Life" | "Time"
  | "Destruction" | "Death" | "Wisdom" | "Destiny" | "Space"
  // Offense, flat
  | "Attack" | "AttackBonus" | "PvEAttack" | "BossAttack" | "FrontAttack" | "BackAttack"
  | "Accuracy" | "AccuracyBonus" | "PvEAccuracy" | "CriticalHit" | "Penetration" | "PowerShardBonus"
  // Offense, fractions (0.05 = 5%)
  | "AttackIncrease" | "AccuracyIncrease" | "CriticalHitIncrease"
  | "WeaponDamageBoost" | "DamageBoost" | "PvEDamageBoost" | "BossDamageBoost"
  | "CriticalDamageBoost" | "BackDamageBoost" | "FrontDamageBoost"
  | "MultiHitChance" | "DoubleChance" | "PerfectChance"
  | "CombatSpeed" | "CooldownReduction" | "MPCostReduction"
  | "EndurancePenetration" | "RestorationPenetration" | "StatusEffectChance"
  // Defense, flat
  | "HP" | "MP" | "Defense" | "DefenseBonus" | "PvEDefense" | "BossDefense" | "FrontDefense"
  | "Evasion" | "EvasionBonus" | "PvEEvasion" | "Block" | "CriticalHitResist"
  | "HPRegen" | "MPRegen" | "Stamina" | "CriticalDamageDefense"
  // Defense, fractions
  | "HPIncrease" | "MPIncrease" | "DefenseIncrease" | "EvasionIncrease" | "BlockIncrease"
  | "CriticalHitResistIncrease" | "DamageTolerance" | "PvEDamageTolerance" | "BossDamageTolerance"
  | "WeaponDamageTolerance" | "CriticalDamageTolerance" | "Endurance" | "MultiHitResist"
  | "DoubleResist" | "PerfectResist" | "StatusEffectResist" | "Restoration" | "HPPotionRecovery"
  | "MoveSpeed"
  // PvP-only stats: imported for completeness, not used by the PvE math
  | "PvPAttack" | "PvPAccuracy" | "PvPCriticalHit" | "PvPCriticalHitResist" | "PvPDefense"
  | "PvPEvasion" | "PvPDamageBoost" | "PvPDamageTolerance";

/** Official API item stat ids → our stat ids. */
export const API_STAT_IDS: Record<string, StatId> = {
  STR: "STR", DEX: "DEX", INT: "INT", CON: "CON", AGI: "AGI", WIS: "WIS",
  Justice: "Justice", Freedom: "Freedom", Illusion: "Illusion", Life: "Life", Time: "Time",
  Destruction: "Destruction", Death: "Death", Wisdom: "Wisdom", Destiny: "Destiny", Space: "Space",
  WeaponFixingDamage: "Attack",
  WeaponAccuracy: "Accuracy",
  Accuracy: "AccuracyBonus",
  Critical: "CriticalHit",
  CriticalResist: "CriticalHitResist",
  DefensePierce: "Penetration",
  SealStoneAddDamage: "PowerShardBonus",
  AmplifyWeaponDamage: "WeaponDamageBoost",
  AmplifyAllDamage: "DamageBoost",
  AmplifyCriticalDamage: "CriticalDamageBoost",
  AmplifyBackAttack: "BackDamageBoost",
  FrontAttackDamage: "FrontAttack",
  BackAttackDamage: "BackAttack",
  PvEAmplifyDamage: "PvEDamageBoost",
  PvEDecreaseDamage: "PvEDamageTolerance",
  AdditionalHitRate: "MultiHitChance",
  Perfect: "PerfectChance",
  CombatSpeed: "CombatSpeed",
  ArmorDefense: "Defense",
  ArmorEvasion: "Evasion",
  Evasion: "EvasionBonus",
  Block: "Block",
  HPMax: "HP",
  MPMax: "MP",
  HPRegen: "HPRegen",
  MPRegen: "MPRegen",
  FrontAttackDefense: "FrontDefense",
  CriticalDamageDefense: "CriticalDamageDefense",
  AbnormalResistance: "StatusEffectResist",
  Restoration: "Restoration",
  HpPotionRate: "HPPotionRecovery",
  MoveSpeed: "MoveSpeed",
};

/** In-game effect text names (titles, Daevanion nodes, base stat effects) → our stat ids. */
export const TEXT_STAT_NAMES: Record<string, StatId> = {
  "Might": "STR", "Dexterity": "DEX", "Intelligence": "INT", "Constitution": "CON",
  "Precision": "AGI", "Willpower": "WIS",
  "Attack": "Attack",
  "Attack Bonus": "AttackBonus",
  "PvE Attack": "PvEAttack",
  "Boss Attack": "BossAttack",
  "Front Attack": "FrontAttack",
  "Back Attack": "BackAttack",
  "Accuracy": "Accuracy",
  "Accuracy Bonus": "AccuracyBonus",
  "PvE Accuracy": "PvEAccuracy",
  "Critical Hit": "CriticalHit",
  "Penetration": "Penetration",
  "Attack increase": "AttackIncrease",
  "Accuracy increase": "AccuracyIncrease",
  "Critical Hit increase": "CriticalHitIncrease",
  "Weapon Damage Boost": "WeaponDamageBoost",
  "Damage Boost": "DamageBoost",
  "PvE Damage Boost": "PvEDamageBoost",
  "Boss Damage Boost": "BossDamageBoost",
  "Critical Damage Boost": "CriticalDamageBoost",
  "Back Attack Damage Boost": "BackDamageBoost",
  "Front Attack Damage Boost": "FrontDamageBoost",
  "Multi-Hit Chance": "MultiHitChance",
  "Double Chance": "DoubleChance",
  "Perfect Chance": "PerfectChance",
  "Combat Speed": "CombatSpeed",
  "Cooldown Reduction": "CooldownReduction",
  "Cooldown": "CooldownReduction", // base stat text says "Cooldown -4.3%"
  "MP Cost": "MPCostReduction", // "MP Cost -7.2%"
  "Endurance Penetration": "EndurancePenetration",
  "Restoration Penetration": "RestorationPenetration",
  "Regeneration Penetration": "RestorationPenetration",
  "Status Effect Chance": "StatusEffectChance",
  "HP": "HP",
  "MP": "MP",
  "Defense": "Defense",
  "Defense Bonus": "DefenseBonus",
  "PvE Defense": "PvEDefense",
  "Boss Defense": "BossDefense",
  "Front Defense": "FrontDefense",
  "Evasion": "Evasion",
  "Evasion Bonus": "EvasionBonus",
  "PvE Evasion": "PvEEvasion",
  "Block": "Block",
  "Critical Hit Resist": "CriticalHitResist",
  "Stamina": "Stamina",
  "HP increase": "HPIncrease",
  "MP increase": "MPIncrease",
  "Defense increase": "DefenseIncrease",
  "Evasion increase": "EvasionIncrease",
  "Block increase": "BlockIncrease",
  "Critical Hit Resist increase": "CriticalHitResistIncrease",
  "Damage Tolerance": "DamageTolerance",
  "PvE Damage Tolerance": "PvEDamageTolerance",
  "Boss Damage Tolerance": "BossDamageTolerance",
  "Weapon Damage Tolerance": "WeaponDamageTolerance",
  "Critical Damage Tolerance": "CriticalDamageTolerance",
  "Endurance": "Endurance",
  "Multi-Hit Resist": "MultiHitResist",
  "Double Resist": "DoubleResist",
  "Perfect Resist": "PerfectResist",
  "Status Effect Resist": "StatusEffectResist",
  "Restoration": "Restoration",
  "Regeneration": "Restoration",
  "Move Speed": "MoveSpeed",
  "PvP Attack": "PvPAttack",
  "PvP Accuracy": "PvPAccuracy",
  "PvP Critical Hit": "PvPCriticalHit",
  "PvP Critical Hit Resist": "PvPCriticalHitResist",
  "PvP Defense": "PvPDefense",
  "PvP Evasion": "PvPEvasion",
  "PvP Damage Boost": "PvPDamageBoost",
  "PvP Damage Tolerance": "PvPDamageTolerance",
};

/** Stats stored as fractions (0.05 = 5%). Everything else is a flat number. */
export const FRACTION_STATS = new Set<StatId>([
  "AttackIncrease", "AccuracyIncrease", "CriticalHitIncrease", "WeaponDamageBoost", "DamageBoost",
  "PvEDamageBoost", "BossDamageBoost", "CriticalDamageBoost", "BackDamageBoost", "FrontDamageBoost",
  "MultiHitChance", "DoubleChance", "PerfectChance", "CombatSpeed", "CooldownReduction", "MPCostReduction",
  "EndurancePenetration", "RestorationPenetration", "StatusEffectChance", "HPIncrease", "MPIncrease",
  "DefenseIncrease", "EvasionIncrease", "BlockIncrease", "CriticalHitResistIncrease", "DamageTolerance",
  "PvEDamageTolerance", "BossDamageTolerance", "WeaponDamageTolerance", "CriticalDamageTolerance",
  "Endurance", "MultiHitResist", "DoubleResist", "PerfectResist", "StatusEffectResist", "Restoration",
  "HPPotionRecovery", "MoveSpeed", "PvPDamageBoost", "PvPDamageTolerance",
]);

export const BASE_STATS = ["STR", "DEX", "INT", "CON", "AGI", "WIS"] as const;
export const DEITY_STATS = [
  "Justice", "Freedom", "Illusion", "Life", "Time", "Destruction", "Death", "Wisdom", "Destiny", "Space",
] as const;

/**
 * What each base or deity stat point grants, read from the official API's stat effect text.
 * Every effect observed so far is 0.1% per point (e.g. Might 107 → Attack increase +10.7%).
 */
export const POINT_EFFECTS: Record<string, StatId[]> = {
  STR: ["AttackIncrease"],
  DEX: ["EvasionIncrease", "BlockIncrease", "CriticalHitResistIncrease"],
  INT: ["StatusEffectChance"],
  CON: ["HPIncrease"],
  AGI: ["AccuracyIncrease", "CriticalHitIncrease"],
  WIS: [], // no effect text seen yet on a Templar; MP-related
  Justice: ["DefenseIncrease", "PerfectChance"],
  Freedom: ["AccuracyIncrease", "EvasionIncrease"],
  Illusion: ["CooldownReduction", "EndurancePenetration"],
  Life: ["HPIncrease", "Restoration"],
  Time: ["CombatSpeed", "DoubleResist"],
  Destruction: ["AttackIncrease", "PerfectResist"],
  Death: ["CriticalHitIncrease", "RestorationPenetration"],
  Wisdom: ["MPCostReduction", "DoubleChance"],
  Destiny: ["MPIncrease", "Endurance"],
  Space: ["MoveSpeed", "BlockIncrease"],
};
export const POINT_EFFECT_PER_POINT = 0.001;
