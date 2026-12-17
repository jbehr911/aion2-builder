# AION 2 Builder

A Path of Building style character builder for AION 2 (global). Import a character from the
official character lookup, see its full stat sheet, and compare or optimize every power source
(gear, manastones, titles, wings, stigmas, skill levels, Daevanion boards) for DPS and eHP.

Starting class: **Templar**. Region: **global (NA East)**.

## Plan

1. **Map the data and the math** (done): what the official API returns, the damage and
   eHP formulas, and the gaps to fill by testing.
2. **Calculation engine for Templar** (in progress): sum stats from every source, compute DPS and eHP, show
   the delta for any change.
3. **Builder web app**: import by name and server, swap gear, titles, stigmas and skill points.
4. **Optimizer and more classes**: suggest the best choices for DPS or eHP, then add classes.

## Use it

```bash
npm install
npm test                                              # 21 tests on a real Templar
npm run fetch -- ArcasArray Lumiel naw                # save a character to fixtures/
npx tsx scripts/report.ts fixtures/arcasarray.json    # sheet, DPS, eHP, stat weights
```

## How the engine works

- `src/api/plaync.ts` fetches a character from the official API.
- `src/import/fromApi.ts` turns gear, manastones, arcana sets, titles and Daevanion nodes into a flat
  list of stat modifiers, each tagged with its source. Anything it cannot read goes in `unmodeled`.
  Base and deity points the sources don't explain become a "base" modifier, so totals match the game.
- `src/calc/sheet.ts` adds modifiers into the stat sheet. `damage.ts` and `ehp.ts` compute expected
  PvE damage per hit, a DPS index and effective HP. `compare.ts` gives Path of Building style deltas.
- `src/calc/assumptions.ts` holds every number the game doesn't publish, with its confidence.

## Official character API (global)

All endpoints are public JSON. Global needs `region=nae` (or `naw`, `eu`, `la`, `as`) and
`lang=en-US`; send a browser User-Agent and `Referer: https://aion2.plaync.com/`.

| Endpoint | Returns |
| --- | --- |
| `https://api-search.plaync.com/aion2global/search/v2/character?keyword=&region=&localeInfo=en-US` | characterId, serverId, class id (pcId), level |
| `https://aion2.plaync.com/api/character/info?serverId=&characterId=` | profile, base and deity stats, item level, equipped titles, Daevanion summary |
| `https://aion2.plaync.com/api/character/equipment?serverId=&characterId=` | 25 equipment slots, skills and stigmas with levels, wing, pet |
| `https://aion2.plaync.com/api/character/equipment/item?serverId=&characterId=&id=&enchantLevel=&slotPos=` | one item's main and sub stats, manastones, godstone |
| `https://aion2.plaync.com/api/character/daevanion/detail?serverId=&characterId=&boardId=` | every board node with its effect and open flag |

Templar class ids (pcId) seen so far: 9 to 12. Templar Daevanion boards: 21 to 27.

Endpoint paths follow the community reference [nuriland/aion2-api](https://github.com/nuriland/aion2-api)
and were checked live on 2026-12-17.
