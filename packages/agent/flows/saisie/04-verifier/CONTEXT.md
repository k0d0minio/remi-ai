# saisie/04-verifier — the choices of the model, checked in code

The checks that D-16 asks for after `saisie/03-choisir` (REM-234, design §5.2). Each choice must
be a candidate of its item. An item with no valid choice stays unknown, and each unknown word
goes to the list that the operator reads in the console.

The code of the step is `packages/services/src/server/saisie/verify.ts`.

## Kind

`code`

## Inputs

- `linked`: the items of `saisie/02-relier`.
- `choices`: the reply of `saisie/03-choisir`, or null when no item was ambiguous or the call
  failed.

## Output

- `items`: each item as REMI understood it, with `ref`, `written`, `quantity`, `dish`, `food` (the
  food of the base, or null for unknown) and `alternatives` (at most three other foods of its
  candidates, for the correction of the patient).

## Checks

- `choice-in-candidates`: each choice names a candidate of its own item. Another reference makes
  the item unknown.
- `each-item-decided`: each ambiguous item has a choice. An item with none is unknown.
- `unknowns-queued`: each unknown item is in the list of unknown words for the operator.

## Validated by

`automatic` — the patient sees the result in the next step, before the suggestion.

## On failure

`queue-review` — an item that fails a check is unknown, and its word goes to the list of the
operator. The list holds the word, the date and a count. It never holds the patient.

## Rules

- An unknown item is never safe. It goes to the gate as an unknown ingredient (D-30).
- The model never adds a food: a choice outside the list is dropped, not repaired.
