# generation/05-controle — one function checks the generated recipes of a day

The checks that D-16 asks for after the generation of the recipes (REM-195, design
`moteur-nutritionnel.md` §7). The function reads the generated recipes of one patient for one
day. It gives « accepted », or the list of the reasons of the refusal, for each recipe and for
the day. A reason is a code. It never holds a text of the patient or of the model.
The code of the step is `packages/services/src/server/remi/recipes/`.

The steps of the choice (`02-choisir`, `03-controle-choix`) and of the writing (`04-rediger`)
come before it (REM-198). The assembler (REM-194) is a function of the caller between `03` and
`04`, not a step.

## Kind

`code`

## Inputs

A call gives these inputs and no other.

- `date`: the day, `YYYY-MM-DD` at the practice.
- `protocol`: the resolved protocol of the patient for the day (`ResolvedProtocol`). The step
  reads the risk flags, the validated energy and protein targets, the cooking level and the
  equipment.
- `safety`: level 1 and the diet, in the form that the compatibility gate reads.
- `allowed`: the output of `generation/01-aliments-permis` for the same day.
- `foods`: the food record of each CIQUAL code of the recipes, as the gate reads it.
- `values`: the CIQUAL values of each food of the recipes, for 100 g.
- `recipes`: the generated recipes of the day. Each one has its title, its structured recipe
  and the slot of the skeleton of each ingredient.

## Output

- `date`: the day of the check.
- `status`: `accepted` when each recipe and the day pass, `refused` otherwise.
- `recipes`: for each recipe, in the order of the input, its status and its reasons.
- `day`: the status and the reasons of the day: the energy and the protein targets.

## Checks

- `ingredients-allowed`: each ingredient is a food of the list of the day.
- `text-names-listed-foods`: the title, the description and each step name no food that is
  not an ingredient. The parser of the lexicon of the gate reads the text.
- `text-numbers-match`: each number with a unit in the text (g, ml, °C, min, h) is a value of
  the recipe: a quantity, or the temperature or the duration of the step.
- `ingredients-used`: each ingredient is used by one step at least.
- `quantities-in-ranges`: the grams of each slot, for one portion, are in the range of the
  skeleton, and the ratios of the skeleton hold.
- `day-targets`: for the day, protein at the validated target or above, energy within 10 %
  of the validated target, with a data coverage of 95 % of the mass at least.
- `cooking-steps-complete`: a step that heats has a duration. A step in the oven has a
  temperature.
- `food-safety`: the core temperatures of `food-safety.ts`, no rice reheated twice, and no
  pregnancy exclusion for the flag `grossesse`.
- `level-fits`: the level of the recipe and of each technique is at the level of the patient
  or below.
- `equipment-fits`: the recipe and each technique need only the equipment of the patient.
- `no-diet-words`: for the flag `trouble-alimentaire`, no word of the list of diet words.
- `gate-passes`: the compatibility gate (REM-57), as it is, called last. Each recipe is
  `compatible`. Not `incompatible`, and not `uncertain`.

## Validated by

`automatic`

## On failure

`retry-once` — the caller makes a refused recipe again one time (REM-198). A second refusal is
final. This step repairs nothing. For one recipe of one meal, the caller reads the verdict of the
recipe only: the day is judged when all the recipes of the day are made (REM-91, Jamie,
2026-12-01).

## Rules

- The gate is the last check and it decides alone on a food (D-16, D-30). No other check can
  accept a recipe that the gate refuses.
- An unknown is never safe: a missing value, a missing technique or a missing target refuses.
- The patient with no cooking level has level 1. The patient with no equipment has the hob
  only (Jamie, 2026-12-01, Q2).
- The energy and the protein are judged on the day, never on one recipe (Jamie, 2026-12-01,
  Q1). The day can be refused while each recipe is accepted.
- A reason is a code, the place (title, description, ingredient, step, recipe, day) and an
  index. The journal keeps it. It never keeps a text.
