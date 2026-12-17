// Usage: npx tsx scripts/report.ts [fixtureFile]
// Prints the rebuilt sheet, DPS and eHP for a saved character, plus what is not modelled yet.
import { readFileSync } from "node:fs";
import { buildFromApi } from "../src/import/fromApi.ts";
import { computeSheet } from "../src/calc/sheet.ts";
import { computeDamage } from "../src/calc/damage.ts";
import { computeEhp } from "../src/calc/ehp.ts";
import { statValues } from "../src/calc/values.ts";
import { withModifiers } from "../src/calc/compare.ts";
import { fitUnexplained, stripGear } from "../src/calc/calibrate.ts";
import { existsSync } from "node:fs";

const file = process.argv[2] ?? "fixtures/arcasarray.json";
let build = buildFromApi(JSON.parse(readFileSync(file, "utf8")));
// If a no-gear stat window was saved next to the fixture, fit class base and owned effects from it.
const sheetFile = file.replace(/\.json$/, ".nogear-sheet.json");
if (existsSync(sheetFile)) {
  build = withModifiers(build, fitUnexplained(stripGear(build), JSON.parse(readFileSync(sheetFile, "utf8"))));
  console.log(`Calibrated from ${sheetFile}`);
}
const sheet = computeSheet(build);
const dmg = computeDamage(build);
const ehp = computeEhp(build);
const r = (n: number) => Math.round(n).toLocaleString("en-US");
const pct = (n: number) => `${(n * 100).toFixed(1)}%`;

console.log(`${build.name} · ${build.className} · ${build.server} · item level ${build.itemLevel} · combat power ${r(build.combatPower)}\n`);
console.log("Sheet (rebuilt from parts)");
for (const [k, val] of Object.entries(sheet)) if (k !== "totals") console.log(`  ${k.padEnd(18)} ${r(val as number)}`);
console.log("\nPercent stats");
for (const [k, val] of Object.entries(sheet.totals)) if (Math.abs(val!) < 5 && val !== 0) console.log(`  ${k.padEnd(26)} ${pct(val!)}`);
console.log(`\nDamage vs training dummy: per hit ${r(dmg.perHit)}, DPS index ${r(dmg.dpsIndex)}`);
console.log(`  crit ${pct(dmg.parts.critChance)} x${dmg.parts.critMultiplier.toFixed(2)}, double ${pct(dmg.parts.doubleChance)}, perfect ${pct(dmg.parts.perfectChance)}, rate x${dmg.parts.rateFactor.toFixed(3)}`);
console.log(`eHP vs 10,000 hit: HP ${r(ehp.hp)}, eHP ${r(ehp.ehp)} (takes ${pct(ehp.takenShare)} of each hit)`);
console.log("\nWhat +1% / +N of each stat is worth");
for (const s of statValues(build)) console.log(`  ${s.label.padEnd(26)} DPS ${pct(s.dpsPct).padStart(6)}  eHP ${pct(s.ehpPct).padStart(6)}`);
console.log(`\nNot modelled yet (${build.unmodeled.length})`);
for (const u of build.unmodeled) console.log(`  ${u.source.name}: ${u.text} (${u.reason})`);
