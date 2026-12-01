# Handoff rem-237

## Next action

Jamie reads the change and the docs preview, ticks Ready to merge, then says `release REM-237`.

## Acceptance criteria

- Each constant has a source, an address and a date. Test `food-safety.test.ts`: met (CI green).
- The tests cover each constant: its value, its unit and its source. Met (CI green).
- Each pregnancy exclusion gives its food names, its source and its date. The gate knows each name. Met (CI green).
- Each raw exclusion says what makes the food raw (`when: "raw"`, `RAW_WORDS`). Met (CI green).
- The stricter 70 °C applies to the pregnancy profile only. Met (CI green).
- A cooking step accepts a core temperature. A library recipe keeps its keys (old REM-192 test) and the form keeps the value (`carryRecipeData`). Met (CI green).
- The docs technical page lists the constants and their sources: operator check.

## How to test

Open the documentation preview of the pull request. Go to Technique, then Sécurité sanitaire. See each rule with its value and its source, and the source links at the bottom.

## Blockers

- none

## Do not touch

- The compatibility gate (`ai/compatibility.ts`, REM-57).
- The risk-profile entry (REM-239). The pregnancy flag `grossesse` comes from its spec.

## Notes for the next tickets

- REM-195 reads `coreTemperatureRules`, `minCoreTemperatureFor`, `pregnancyExclusions` and `RAW_WORDS`. The gate drops « cru » and « entier » as filler words: REM-195 reads them in the ingredient name and note.
- REM-91 reads `cookedRiceRule`.
- Health Canada gives stricter values than the research annex: pork whole cut 71 °C (not 63), egg dish 74 °C (not 71), whole poultry 82 °C. The strictest value wins (Q1).
- The ANSES page asked for a bot check. Its 70 °C value is from a search summary. The source entry says so.
