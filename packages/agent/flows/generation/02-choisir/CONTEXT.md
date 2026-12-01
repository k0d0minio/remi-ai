# generation/02-choisir — the model chooses the foods of a dish and its flavour profile

One model call. For one dish skeleton, the model chooses one food for each slot, from the foods
that the patient can use on the day (`01-aliments-permis`), and one flavour profile of the
skeleton (REM-198). The code then assembles the recipe and writes the names of the ingredients
(REM-194). The model writes no food name.

The caller is `packages/services/src/server/remi/recipes/generate.ts`. The step after it is
`generation/03-controle-choix`: its checks are code, never the model (D-16).

## Kind

`model`

## Inputs

A call gives these inputs and no other. The type is `RecipeChoiceInputs` of `step.ts`.

- `dish`: the title and the description of the skeleton, and the meal of the day.
- `slots`: each slot of the skeleton, with its role, whether it is required, and its options: the
  CIQUAL code, the CIQUAL name and the marks of each allowed food of the role of the slot.
- `profiles`: the flavour profiles that the skeleton accepts: the key, the title and the
  description.
- `refusal`: the codes of the refusal of the first attempt, for the second attempt only. Empty
  otherwise. A code is never a text of the patient or of the model.

No input has a name, an e-mail address, a birth date or a database id. A CIQUAL code names a
food, not a person.

## Output

A JSON object. The schema of a call is `recipeChoiceSchemaFor(inputs)` of `step.ts`: each slot is
a key, and its value is an enumeration of the codes of its options. The model cannot give another
code, because the schema has no other value.

- `foods`: for each slot, the CIQUAL code of the chosen food, or null for an optional slot that
  stays empty.
- `profile`: the key of the chosen flavour profile.

## Checks

- `reply-matches-schema`: the reply is a JSON object that satisfies the schema of the call. The
  seam does this check and the runner writes its result in the journal.

## Validated by

`automatic` — the step `generation/03-controle-choix` checks the reply in code.

## On failure

`stop` — a failed call, a refusal or a reply outside the schema gives no recipe. The caller shows
the message of excuse. The runner does not try again.

## Model

- Role: `fast`. The model of the role is a console setting.
- Maximum of output tokens: `1024`.

## Rules

- The system text is `prompt.md`. Morgane has not tuned it.
- The output has no free text for a food: only the codes of the options (research report, 7.4).
- A food marked « à favoriser » is a good choice. A food marked « à limiter » is a poor choice.
  The marks guide, and the list already holds only the foods that the gate lets through.
- The schema has no length and no count: a provider can refuse such a constraint in a structured
  output.
