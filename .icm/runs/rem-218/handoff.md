# Handoff rem-218

## Next action

Jamie répond aux questions Q1 à Q3 (carte du HUD ou corps de la pull request), coche Spec approved, puis dit `build REM-218`.

## How to test

Ouvrir le dossier d'un patient dans `/fr/praticien`, cliquer « Modifier ». Le praticien voit la barre de progression et « Étape X sur N ». Changer une réponse, puis l'ouvrir dans le questionnaire du patient : la même réponse est là.

## Blockers

- Les questions Q1 à Q3 attendent une réponse.

## Do not touch

- `packages/practice/src/components/patients/patient-form.tsx` et `packages/practice/src/pages/patients/new.tsx` : REM-219 les change en parallèle.
