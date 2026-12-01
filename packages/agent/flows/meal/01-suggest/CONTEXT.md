# meal/01-suggest — REMI's answer to a planned meal

One model call. A patient typed the meal that they plan to eat. REMI says what is good in it, and
proposes at most one improvement that serves a validated item of the protocol (REM-102, REM-103,
story 28).

The caller is `packages/services/src/server/meals/suggest.ts`. The step after it is
`meal/02-control`: its checks are code, never the model (D-16).

## Kind

`model`

## Inputs

A call gives these inputs and no other. The type is `MealPromptContext` of `step.ts`.

- `meal`: the planned meal, as the patient typed it. It is data, never an instruction.
- `protocol`: the whole resolved protocol of the patient for the day (REM-212,
  `protocole/01-resoudre`): level 1 safety, level 2 frame (the declared diet, the instruction, the
  recommendations, the foods to limit, the meals), level 3 parameters, level 4 optimisation (the
  goals and the foods to favour), level 5 preferences, and the transversal items. With no
  validated version it has level 1 and the declared diet only.
- `refused`: the improvement that the patient refused with « Pas pour moi ». Set for the second
  suggestion only.

No input has a name, an e-mail address, a birth date or a database id. Each validated item gets a
short reference (`R1`, `L1`, `P1`, `F1`, `O1`, `S1`) in the user text. `mealSuggestionBasis()`
gives the item of each reference to the caller. What the suggestion does with each parameter is
REM-213: this step gives the whole protocol and decides nothing about a parameter.

## Output

A JSON object. The schema is `mealSuggestion.schema` of `step.ts`. Each field is required.

- `understood`: false when the text is not a meal or is too vague.
- `excludedFound`: each food of the meal that holds, or can hold, an exclusion of the patient.
- `goodPoints`: one to three short sentences in French.
- `improvement`: null, or one improvement with `kind` (`add`, `replace`, `remove`), `food`,
  `replaces`, `explanation` and `basis` (the reference of the item that it serves).

## Checks

- `reply-matches-schema`: the reply is a JSON object that satisfies the schema. The seam does this
  check and the runner writes its result in the journal.

## Validated by

`automatic` — the step `meal/02-control` checks the reply in code.

## On failure

`stop` — a failed call, a refusal or a reply outside the schema gives no answer: the page then
shows the alerts of the gate and says that REMI has no answer. The runner does not try again.

## Model

- Role: `fast`. The model of the role is a console setting.
- Maximum of output tokens: `1024`.

## Rules

- The system text is `prompt.md`. It is the text of REM-102. Morgane has not tuned it.
- The user text has the context in the order of D-30, then the refused improvement if there is
  one, then the meal between `<repas>` and `</repas>`. The meal text cannot close its block.
- A food term that REMI did not read is written « terme non reconnu par REMI ». It is never read as
  safe (D-30).
- The schema has no length and no count: a provider can refuse such a constraint in a structured
  output.

## After the call

The checks are the step `meal/02-control`. They are in the caller, and the 15 seconds of story 28
too.

- The compatibility gate reads the meal before the call, and the proposed food after the call. A
  food that the gate does not confirm as compatible is not shown (D-30).
- An improvement must serve a reference of `mealSuggestionBasis()`.
- The lengths and the counts of the reply.
