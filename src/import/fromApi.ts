// Turns the official API's raw character data into a Build: a flat list of stat modifiers,
// each tagged with where it came from, plus skills and anything we cannot model yet.
import type { RawCharacter } from "../api/plaync.ts";
import { BASE_STATS, DEITY_STATS, type StatId } from "../stats/catalog.ts";
import { apiStat, isRating, parseAmount, parseEffectText } from "../stats/parse.ts";
import type { Build, Modifier, SkillState, Source, Unmodeled } from "../model/types.ts";

export function buildFromApi(raw: RawCharacter): Build {
  const { info, equipment } = raw;
  const modifiers: Modifier[] = [];
  const unmodeled: Unmodeled[] = [];

  /** Adds one API stat entry, or records it as unmodeled when we cannot read it. */
  const addApiStat = (s: { id: string; name: string; value: string; extra?: string }, source: Source): number | undefined => {
    const stat = apiStat(s.id);
    if (!stat) { unmodeled.push({ source, text: `${s.name} ${s.value}`, reason: `unknown stat id ${s.id}` }); return; }
    if (isRating(s.value, stat)) { unmodeled.push({ source, text: `${s.name} ${s.value}`, reason: "shown as a plain number; conversion to % unknown" }); return; }
    // Assumption to verify against the in-game sheet: total = value + extra (extra = enchant bonus).
    const extra = s.extra && !isRating(s.extra, stat) ? parseAmount(s.extra, stat) : 0;
    const total = parseAmount(s.value, stat) + extra;
    modifiers.push({ stat, value: total, source });
    return total;
  };

  const addText = (desc: string, source: Source) => {
    const p = parseEffectText(desc);
    if (p) modifiers.push({ stat: p.stat, value: p.value, source, ...(p.condition ? { condition: p.condition } : {}) });
    else if (desc.trim()) unmodeled.push({ source, text: desc, reason: "effect text not recognised" });
  };

  // Gear: main stats (base + enchant bonus), random sub stats, manastones, godstones.
  const seenSets = new Set<string>();
  let weapon: Build["weapon"];
  for (const slot of equipment.equipment?.equipmentList ?? []) {
    const item = raw.items[slot.slotPos];
    if (!item) continue;
    const label = slot.enchantLevel ? `${item.name} +${slot.enchantLevel}` : item.name;
    const gear: Source = { type: "gear", name: label, slot: slot.slotPos };

    for (const s of item.mainStats ?? []) {
      const total = addApiStat(s, gear);
      if (total !== undefined && slot.slotPosName === "MainHand" && s.id === "WeaponFixingDamage" && s.minValue) {
        weapon = { min: parseAmount(s.minValue, "Attack") + parseAmount(s.extra ?? "0", "Attack"), max: total };
      }
    }
    for (const s of item.subStats ?? []) addApiStat(s, gear);
    const stone: Source = { type: "manastone", name: `${item.name} manastone`, slot: slot.slotPos };
    for (const s of item.magicStoneStat ?? []) addApiStat(s, stone);
    for (const g of item.godStoneStat ?? []) {
      unmodeled.push({ source: gear, text: `${g.name}: ${g.desc}`, reason: "godstone proc damage not modelled yet" });
    }
    // Arcana set bonuses: counted once per set.
    const set = item.set;
    if (set && !seenSets.has(set.id)) {
      seenSets.add(set.id);
      for (const bonus of set.bonuses ?? []) {
        if (set.equippedCount < bonus.degree) continue;
        const src: Source = { type: "arcana-set", name: `${set.name} (${bonus.degree} pieces)` };
        for (const desc of bonus.descriptions ?? []) addText(desc, src);
      }
    }
  }

  // Equipped titles.
  for (const t of info.title?.titleList ?? []) {
    const src: Source = { type: "title", name: `Title: ${t.name}` };
    for (const e of t.equipStatList ?? []) addText(e.desc, src);
  }

  // Daevanion boards: every open node. Skill level nodes are tracked separately.
  const skillLevelBonus: Record<string, number> = {};
  for (const board of info.daevanion?.boardList ?? []) {
    const detail = raw.boards[board.id];
    const src: Source = { type: "daevanion", name: `Daevanion: ${board.name}`, slot: board.id };
    for (const node of detail?.nodeList ?? []) {
      if (!node.open) continue;
      for (const e of node.effectList ?? []) {
        if (node.type === "SkillLevel") {
          const m = /^(.+?)\s*\+(\d+)$/.exec(e.desc);
          if (m) skillLevelBonus[m[1]] = (skillLevelBonus[m[1]] ?? 0) + Number(m[2]);
          continue;
        }
        addText(e.desc, src);
      }
    }
  }

  // Wings and pet: the API gives names only, so their stats are unknown for now.
  const pw = equipment.petwing ?? {};
  if (pw.wing?.name) unmodeled.push({ source: { type: "wing", name: pw.wing.name }, text: `${pw.wing.grade} +${pw.wing.enchantLevel}`, reason: "wing stats are not in the API; needs a wing table" });
  if (pw.pet?.name) unmodeled.push({ source: { type: "pet", name: pw.pet.name }, text: `level ${pw.pet.level}`, reason: "pet stats are not in the API; needs a pet table" });

  // Base and deity points as the API reports them. Whatever our modifiers don't explain becomes
  // a "base" modifier, so totals match the game at import and still move when gear changes.
  const reportedPoints: Partial<Record<StatId, number>> = {};
  let itemLevel = 0;
  for (const s of info.stat?.statList ?? []) {
    if (s.type === "ItemLevel") { itemLevel = s.value; continue; }
    if ((BASE_STATS as readonly string[]).includes(s.type) || (DEITY_STATS as readonly string[]).includes(s.type)) {
      reportedPoints[s.type as StatId] = s.value;
    }
  }
  for (const [stat, reported] of Object.entries(reportedPoints) as [StatId, number][]) {
    const explained = modifiers.filter((m) => m.stat === stat && !m.condition).reduce((a, m) => a + m.value, 0);
    const rest = reported - explained;
    if (rest !== 0) modifiers.push({ stat, value: rest, source: { type: "base", name: "Character base and unlisted sources" } });
  }

  const kindOf = (c: string): SkillState["kind"] => (c === "Dp" ? "stigma" : c === "Passive" ? "passive" : "active");
  const skills: SkillState[] = (equipment.skill?.skillList ?? []).map((s: any) => ({
    id: s.id, name: s.name, kind: kindOf(s.category), level: s.skillLevel, equipped: s.equip === 1,
  }));

  const p = info.profile ?? {};
  return {
    name: p.characterName, className: p.className, server: p.serverName, level: p.characterLevel,
    combatPower: p.combatPower, itemLevel, weapon, modifiers, skills, skillLevelBonus, unmodeled, reportedPoints,
  };
}
