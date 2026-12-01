# generation/03-controle-choix — the code checks the choice of the model

The checks that D-16 asks for after the model call of `generation/02-choisir` (REM-198). The
schema of the call already holds each slot to the codes of its options. This step checks it again
in code, so that no choice reaches the assembler on the word of the model or of the seam alone.
The code of the step is `packages/services/src/server/remi/recipes/choice.ts`.

## Kind

`code`

## Inputs

A call gives these inputs and no other.

- `reply`: the reply of the model, checked by the schema of the call of `02-choisir`.
- `slots`: the slots of the skeleton and their options, as `02-choisir` received them.
- `profiles`: the keys of the flavour profiles that the skeleton accepts.

## Output

- `status`: `accepted` when each check passes, `refused` otherwise.
- `reasons`: for a refusal, each reason: the check, a code and the key of the slot, or null.

## Checks

- `codes-allowed`: each chosen code is an option of its own slot. The options are the foods of
  the list of the day (`01-aliments-permis`).
- `slots-known`: the reply names no slot that the skeleton does not have.
- `required-slots-filled`: each required slot has a food.
- `profile-permitted`: the profile is one that the skeleton accepts.

## Validated by

`automatic`

## On failure

`retry-once` — the caller makes the recipe again one time, from the choice, with the codes of the
refusal (REM-198, Q4). A second refusal is final: the patient reads the message of excuse.

## Rules

- A reason is a code. It never holds a text of the patient or of the model.
- The step repairs nothing: it does not take another food in the place of a wrong one.
