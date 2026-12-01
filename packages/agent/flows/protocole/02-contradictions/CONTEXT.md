# protocole/02-contradictions — the contradictions of the protocol

A function that reads the working copy or the validated version and lists the contradictions of
the section 6 of the design (`.icm/docs/design/moteur-nutritionnel.md`). It runs on the working
copy before the validation, and on the validated version before each flow. REMI never changes a
validated value: it lists, and a person decides (REM-212).

## Kind

`code`

## Inputs

- `protocol`: the resolved protocol (`protocole/01-resoudre`), or the same value built from the
  working copy by the same function. Each contradiction is read from this value alone: the terms
  that a stronger term removed are in `overridden`, and the preferences that were ignored are in
  `preferences.ignored`.

## Output

- `contradictions`: the list. Each item has `id`, `severity` (`blocking` or `flagged`), `blocks`
  (`activation`, `generation`, or none) and `subjects` (the terms or the meals that it concerns).

## Checks

Each check is one contradiction. A check `fail` means that REMI found the contradiction.

- `protein-vs-split`: the protein in g/day disagrees with the protein percentage of the
  breakdown. Flagged.
- `split-incoherent`: a percentage is out of bounds, or the sum is far from 100 %. Flagged.
- `orientation-vs-diet`: the orientation of a meal is not compatible with the diet. Flagged:
  the meal is adapted to the diet.
- `favour-and-eviction`: a food to favour is also a total eviction. Blocking for the activation
  (Jamie, 2026-11-30, Q5).
- `preference-vs-allergy`: a preference of the patient conflicts with an allergy. Flagged: the
  preference is ignored (Q7).
- `targets-infeasible`: the targets cannot be reached with the meals that are on. Flagged.
- `calorie-target-missing`: no validated calorie target. Blocking for the generation of recipes
  only: the suggestion of a meal still works (Q6).
- `risk-profile-without-review`: a risk profile with no review chosen. Blocking for the
  generation.

## Validated by

`practitioner` — a blocking contradiction is in the recap of the activation, and the practitioner
reads it before the click.

## On failure

`stop` — the step has no failure of its own: a contradiction is a result, not an error.

## Rules

- REMI changes no value. It names the contradiction and the terms.
- A contradiction that blocks the activation is in the recap of the activation (REM-72). A
  contradiction that blocks the generation is shown there too, and does not block the activation.
- A check that cannot be done (the data is not there) passes: REMI invents no contradiction.
