# Findings rem-194

## F1 — the spice lines have no weight (2026-12-01)

- Q2 makes each profile spice an ingredient with no quantity and no grams.
- `computeRecipeNutrients` over all lines of the recipe gives `weight_unknown` for each component.
- The assembler sums the nutrients over the weighed lines only. A caller that reads the nutrients of the stored recipe (REM-195, REM-91) must do the same, or skip the lines with no `foodCode`.
- Owner: REM-195 (the check) and REM-91 (the store). Written in the shared notes of the wave.

## F2 — no `coreTemperatureC` on an assembled step (2026-12-01)

- REM-195 asks for `coreTemperatureC` on a step that cooks egg, meat or fish.
- The skeletons of REM-193 have no such field, so the assembler cannot set it. The omelette steps have none.
- Owner: a skeleton change (REM-193 data) or the check of REM-195. Not in the scope of REM-194.

## F3 — the flow step is not added (2026-12-01)

- REM-198 proposes a step `generation/04-assembler`. The spec of REM-194 puts the flow step out of scope.
- REM-198 or REM-91 calls `assembleRecipe` of `@remi/services/shared` as a plain function.
