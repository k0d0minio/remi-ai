# meal/02-control — the checks of the reply, in code

The checks that D-16 and D-30 ask for after the model call of `meal/01-suggest`. The text of the
patient and the reply of the model go through the compatibility gate here, and nothing of the
reply is shown before this step. Until REM-212 these checks were a function of the caller. The
behaviour is the same, and each check now has an id and a result in the journal.

The code of the step is `packages/services/src/server/meals/suggest.ts`.

## Kind

`code`

## Inputs

- `reply`: the reply of the model, checked by the schema of `meal/01-suggest`.
- `meal`: the planned meal, as the patient typed it. Read by the gate only.
- `safety`: the safety data of the patient, as the compatibility gate reads it.
- `basis`: the references of the validated items that the prompt held (`mealSuggestionBasis`).
- `refused`: the improvement that the patient refused, for the second suggestion. Null otherwise.
- `today`: the day, `YYYY-MM-DD` at the practice.

## Output

- `status`: `unclear` when the model did not read the text as a meal, `answered` otherwise.
- `toCheck`: the foods that the model named and that the gate flags too.
- `goodPoints`: zero to three points.
- `improvement`: the improvement and its status (`shown`, `aligned`, `withheld`, `repeated`,
  `no_protocol`, `address_alert`), or null when the status is `unclear`.

## Checks

- `good-points-valid`: each good point is a short text, names no excluded food, and there are at
  most three.
- `to-check-flagged-by-gate`: a food that the model names is kept only when the gate flags it too.
- `improvement-has-basis`: the improvement serves an item that the prompt held.
- `improvement-text-valid`: the food and the explanation are short texts that are present.
- `improvement-passes-gate`: the proposed food is `compatible` for the gate (D-30). Not
  `incompatible`, and not `uncertain`.
- `explanation-adds-no-exclusion`: the sentence names no excluded food that the meal did not name.
- `improvement-is-new`: for the second suggestion, the food is not the refused one.

## Validated by

`automatic` — the gate is the validator. No person reads the reply before the patient.

## On failure

`skip-item` — a check that fails withholds the item that it concerns (the improvement or the good
point). The rest of the answer stays. A failed model call has no reply, and the answer is
`unavailable`.

## Rules

- The gate is the one authority on a food. The model adds no warning of its own.
- A refused improvement is never shown, and its reason is a code in the journal, never a text.
- Level 1 comes first: an alert of the gate on the meal is in the answer when this step fails or
  when the model call fails.
