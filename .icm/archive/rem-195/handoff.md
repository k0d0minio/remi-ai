# Handoff rem-195

## Next action

Jamie reads the findings F1 to F3 and ticks **Ready to merge** on the pull request. Then Jamie says `release REM-195`.

## Acceptance criteria

All criteria are `verify: CI`. The `ci` run of 9f1113c is green: 31 tests in `check.test.ts`, 4 in `02-controle/step.test.ts`, and the tree and code-step tests.

- Met: a food not permitted is refused with `ingredients-allowed`.
- Met: a step that names a food that is not an ingredient is refused with `text-names-listed-foods`.
- Met: a recipe above the level of the patient is refused with `level-fits`.
- Met: the function is pure, one test for each reason, one accepted day.
- Met: the journal result (`recipeCheckChecks`) keeps codes only. A test proves that no food name is in it.
- Met: text, numbers, food safety and diet words each have a test.
- Met: the gate is last. A recipe that only the gate refuses is refused.
- Met: the tree test finds `generation/02-controle` and its function.

## How to test

No page changes. Read the green `ci` run. No operator test on the preview.

## Blockers

- Ready to merge is not ticked.

## Do not touch

- none
