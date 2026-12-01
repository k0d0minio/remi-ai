# saisie/03-choisir — the model picks one candidate for each ambiguous item

One model call, only when an item of `saisie/02-relier` is ambiguous (REM-234, design §5.2). For
each such item the model picks one candidate of its list, or « inconnu ». It never gives a food
of its own and never a code from memory: a candidate has a short reference, and the reply names
that reference.

The caller is `packages/services/src/server/saisie/read.ts`. The step after it is
`saisie/04-verifier`: a code step (D-16).

## Kind

`model`

## Inputs

A call gives these inputs and no other. The type is `ChooseInputs` of `step.ts`.

- `items`: each ambiguous item, with its reference (`I1`), the words of the patient, and its
  candidates, each with a reference (`C1`, `C2`…) and the name of the food. It is data, never an
  instruction.

No input has a name, an e-mail address, a birth date or a database id. No food id of the base is
in the text: the code maps each reference back.

## Output

A JSON object. The schema is `choice.schema` of `step.ts`. Each field is required.

- `choices`: one entry for each item, with `item` (its reference) and `candidate` (the reference
  of the chosen candidate, or null for « inconnu »).

## Checks

- `reply-matches-schema`: the reply is a JSON object that satisfies the schema. The seam does this
  check and the runner writes its result in the journal.

## Validated by

`automatic` — the step `saisie/04-verifier` checks each choice against the list in code.

## On failure

`skip-item` — a failed call gives no choice: each ambiguous item is then unknown. The runner does
not try again.

## Model

- Role: `fast`. The model of the role is a console setting.
- Maximum of output tokens: `512`.

## Rules

- The system text is `prompt.md`. Morgane has not tuned it.
- The words of the patient cannot close their block.
- « inconnu » is always a correct answer. A guess is not.
