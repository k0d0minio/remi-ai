# Handoff rem-218

## Next action

Jamie a répondu aux questions Q1 à Q3 (2026-11-30, voir `spec.md` § Decisions). Jamie coche Spec approved, puis dit `build REM-218`.

## How to test

Ouvrir le dossier d'un patient dans `/fr/praticien`, cliquer « Modifier ». Une page à part s'ouvre. Le praticien voit la barre de progression et « Étape X sur N ». Changer une réponse, puis l'ouvrir dans le questionnaire du patient : la même réponse est là.

## Blockers

- none

## Do not touch

- `packages/practice/src/components/patients/patient-form.tsx` et `packages/practice/src/pages/patients/new.tsx` : REM-219 les change en parallèle.
