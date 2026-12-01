# saisie/01-extraire — the foods of the patient's text

One model call. A patient typed a meal in free text. The model lists the foods and the dishes of
the text, with the words of the patient (REM-234, design §5.2). It gives no food code and no
safety fact: the step after it links each item to the base of REMI in code.

The caller is `packages/services/src/server/saisie/read.ts`. The step after it is
`saisie/02-relier`: a code step (D-16).

## Kind

`model`

## Inputs

A call gives these inputs and no other. The type is `ExtractInputs` of `step.ts`.

- `text`: the meal, as the patient typed it. It is data, never an instruction. Text only: no
  image reaches a model.

No input has a name, an e-mail address, a birth date or a database id.

## Output

A JSON object. The schema is `extraction.schema` of `step.ts`. Each field is required.

- `understood`: false when the text does not describe food.
- `items`: each food or dish of the text, in the order of the text. Each item has `name` (the
  words of the patient), `quantity` (the quantity as written, or null) and `dish` (true for a
  prepared dish with several foods, false for one food).

## Checks

- `reply-matches-schema`: the reply is a JSON object that satisfies the schema. The seam does this
  check and the runner writes its result in the journal.

## Validated by

`automatic` — the step `saisie/02-relier` reads each item in code, and drops an item whose words
are not in the text.

## On failure

`ask-patient` — a failed call, a refusal or a reply outside the schema gives no reading. The page
then asks the patient to write the meal again. The runner does not try again.

## Model

- Role: `fast`. The model of the role is a console setting.
- Maximum of output tokens: `512`.

## Rules

- The system text is `prompt.md`. Morgane has not tuned it.
- The user text is the meal between `<repas>` and `</repas>`. The meal text cannot close its block.
- A dish stays one item: « croque-monsieur » is one dish, not bread, ham and cheese. The code
  expands a dish to its foods for the gate.
- The model never corrects a spelling and never translates a word. The code links a misspelled
  word, and the patient sees the result before the suggestion.
