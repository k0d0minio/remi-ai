# Handoff rem-239

## Next action

1. Jamie répond aux questions Q1 à Q4 (carte du HUD ou corps de la pull request #269).
2. Jamie dit `new REM-239`. La session lance `questions.sh REM-239`, met les réponses dans `spec.md`, pousse et lance `new-run.sh REM-239 --refresh-body`.
3. Jamie coche Spec approved, puis dit `build REM-239`.

## How to test

Aucun test avant la construction. La spec dit ce que le praticien voit sur le dossier.

## Blockers

- Les réponses aux questions Q1 à Q4.

## Do not touch

- `packages/practice/src/lib/patients/energy-target.ts` et la situation particulière : REM-211 les change.
- La relecture des recettes : REM-202.
