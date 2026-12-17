// Usage: npx tsx scripts/fetch-character.ts <name> <server> [region] [outFile]
// Saves the full raw API data for one character, for tests and offline work.
import { writeFileSync } from "node:fs";
import { fetchCharacter, findCharacter, type Region } from "../src/api/plaync.ts";

const [name, server, region = "naw", out] = process.argv.slice(2);
if (!name || !server) {
  console.error("Usage: npx tsx scripts/fetch-character.ts <name> <server> [region] [outFile]");
  process.exit(1);
}
const ref = await findCharacter(name, server, region as Region);
const raw = await fetchCharacter(ref);
const file = out ?? `fixtures/${name.toLowerCase()}.json`;
writeFileSync(file, JSON.stringify(raw, null, 1));
console.log(`Saved ${file}: ${Object.keys(raw.items).length} items, ${Object.keys(raw.boards).length} boards`);
