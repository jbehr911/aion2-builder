// Client for NCSOFT's public AION 2 character lookup (global service).
// Endpoint paths follow github.com/nuriland/aion2-api and were checked live on 2026-12-17.

export type Region = "nae" | "naw" | "eu" | "la" | "as";

const SITE = "https://aion2.plaync.com";
const SEARCH = "https://api-search.plaync.com/aion2global/search/v2/character";
const LANG = "en-US";
const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36",
  Accept: "application/json",
  Referer: `${SITE}/`,
};
/** Minimum gap between upstream calls, to stay polite to the official site. */
const GAP_MS = 250;

export interface SearchHit {
  characterId: string;
  name: string;
  serverId: number;
  serverName: string;
  pcId: number;
  level: number;
  race: number;
  region: Region;
}

export interface CharacterRef {
  region: Region;
  serverId: number;
  characterId: string;
}

/** Everything one import needs, as the official API returns it. */
export interface RawCharacter {
  ref: CharacterRef;
  fetchedAt: string;
  info: any;
  equipment: any;
  items: Record<string, any>;
  boards: Record<string, any>;
}

let lastCall = 0;
async function getJson(url: string): Promise<any> {
  const wait = Math.max(0, lastCall + GAP_MS - Date.now());
  lastCall = Date.now() + wait;
  if (wait) await new Promise((r) => setTimeout(r, wait));
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`Official API answered ${res.status} for ${url}`);
  return res.json();
}

function siteUrl(path: string, params: Record<string, string | number>): string {
  const q = new URLSearchParams({ lang: LANG });
  for (const [k, v] of Object.entries(params)) q.set(k, String(v));
  return `${SITE}${path}?${q}`;
}

export async function searchCharacters(name: string, region: Region): Promise<SearchHit[]> {
  const q = new URLSearchParams({ keyword: name, page: "1", size: "40", region, localeInfo: LANG });
  const data = await getJson(`${SEARCH}?${q}`);
  return (data.list ?? []).map((r: any) => ({
    ...r,
    characterId: decodeURIComponent(r.characterId),
    name: String(r.name).replace(/<[^>]*>/g, ""), // search wraps the match in <strong>
  }));
}

/** Finds one character by exact name and server name (case-insensitive). */
export async function findCharacter(name: string, serverName: string, region: Region): Promise<CharacterRef> {
  const hits = await searchCharacters(name, region);
  const hit = hits.find(
    (h) => h.name.toLowerCase() === name.toLowerCase() && h.serverName.toLowerCase() === serverName.toLowerCase(),
  );
  if (!hit) throw new Error(`No character named ${name} on ${serverName} (${region})`);
  return { region, serverId: hit.serverId, characterId: hit.characterId };
}

export async function fetchCharacter(ref: CharacterRef): Promise<RawCharacter> {
  const base = { region: ref.region, serverId: ref.serverId, characterId: ref.characterId };
  const info = await getJson(siteUrl("/api/character/info", base));
  const equipment = await getJson(siteUrl("/api/character/equipment", base));

  const items: Record<string, any> = {};
  for (const slot of equipment.equipment?.equipmentList ?? []) {
    items[slot.slotPos] = await getJson(
      siteUrl("/api/character/equipment/item", {
        ...base,
        id: slot.id,
        enchantLevel: slot.enchantLevel,
        slotPos: slot.slotPos,
      }),
    );
  }

  const boards: Record<string, any> = {};
  for (const board of info.daevanion?.boardList ?? []) {
    boards[board.id] = await getJson(siteUrl("/api/character/daevanion/detail", { ...base, boardId: board.id }));
  }

  return { ref, fetchedAt: new Date().toISOString(), info, equipment, items, boards };
}
