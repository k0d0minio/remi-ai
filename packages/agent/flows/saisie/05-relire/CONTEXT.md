# saisie/05-relire — « J'ai compris : … », and the patient confirms

The patient sees the meal as REMI understood it, before the suggestion (REM-234, design §5.2):
« J'ai compris : croque-monsieur, salade verte ». The patient confirms it, or corrects it. A tap on
a food shows its alternatives and « Retirer ». « Modifier mon texte » opens the text again and
starts a new reading. The suggestion reads only a confirmed meal.

The code of the step is `packages/services/src/server/saisie/confirm.ts`. The page is
`apps/web/components/patient-home/meal-understanding.tsx`.

## Kind

`person`

## Inputs

- `understood`: the items of `saisie/04-verifier`, as the server stored them with the meal.
- `answer`: the answer of the patient. For each item: keep it, take one of its alternatives, or
  remove it.

## Output

- `items`: the confirmed meal (`NormalizedMeal`). Each item has `written`, `quantity`, `dish` and
  `food` (the food of the base, or null for unknown). A removed item is absent.

## Checks

- `choices-offered`: each answer names an item that the server stored, and takes its food or
  one of its alternatives. Another food is refused.
- `patient-confirmed`: the patient pressed the button that confirms the meal.

## Validated by

`patient` — the patient confirms the meal. The journal keeps the step with the actor and the date.

## On failure

`ask-patient` — an answer that fails a check is refused, and the page shows the reading again.

## Rules

- The page shows names, and quantities as the patient wrote them (Jamie, 2026-12-01, Q3). It
  shows no calorie and no gram that the code computed.
- An unknown item shows « inconnu ». The patient can remove it, and cannot link it to a food of
  their choice: only the operator adds a word to the base (Jamie, 2026-12-01, Q1).
- The output holds the words of the patient. The journal keeps counts only.
