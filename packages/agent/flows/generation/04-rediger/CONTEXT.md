# generation/04-rediger — the model writes the title and the steps of the recipe

One model call. The code assembled the recipe (REM-194): the ingredients, their quantities, the
steps of the level, the times and the temperatures. The model writes the title and the text of
each step in French. It says « tu » to the patient and follows the cooking level (REM-198). It
changes no ingredient, no quantity, no time and no temperature: those stay in the fields of the
structured recipe.

The caller is `packages/services/src/server/remi/recipes/generate.ts`. The step after it is
`generation/05-controle`: the one check function of a generated recipe (REM-195).

## Kind

`model`

## Inputs

A call gives these inputs and no other. The type is `RecipeWritingInputs` of `step.ts`.

- `dish`: the title of the skeleton and the meal of the day.
- `profile`: the title of the chosen flavour profile.
- `ingredients`: the name of each ingredient, as the food record gives it.
- `steps`: the text of each assembled step, with the label of its technique.
- `level`: the cooking level of the patient: 1, 2 or 3.
- `refusal`: the codes of the refusal of the first attempt, for the second attempt only. Empty
  otherwise. A code is never a text of the patient or of the model.

No input has a name, an e-mail address, a birth date or a database id.

## Output

A JSON object. The schema of a call is `recipeWritingSchemaFor(inputs)` of `step.ts`: one key for
each step, `e1` to `eN`, so that the reply has exactly one text for each assembled step.

- `title`: the title of the recipe, in French.
- `steps`: the text of each step, by key: `e1`, `e2` and so on.

## Checks

- `reply-matches-schema`: the reply is a JSON object that satisfies the schema of the call. The
  seam does this check and the runner writes its result in the journal.

## Validated by

`automatic` — the step `generation/05-controle` checks the recipe in code.

## On failure

`stop` — a failed call, a refusal or a reply outside the schema gives no recipe. The caller shows
the message of excuse. The runner does not try again.

## Model

- Role: `fast`. The model of the role is a console setting.
- Maximum of output tokens: `2048`.

## Rules

- The system text is `prompt.md`. Morgane has not tuned it.
- The text of a step replaces the text of the assembled step only. The ingredient names of the
  recipe come from the food records, never from this reply (REM-198, AC 2).
- The title and the steps name no food that is not an ingredient. The check `05-controle` refuses
  a recipe that does (`text-names-listed-foods`).
- No number with a unit in the text: the check refuses a number that is not a value of the recipe
  (`text-numbers-match`).
