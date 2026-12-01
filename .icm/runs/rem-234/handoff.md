# Handoff rem-234

## Next action

1. Jamie coche « Spec approved » dans la pull request #270.
2. Jamie dit `build REM-234`. Les réponses à Q1, Q2 et Q3 sont dans `spec.md`.

## How to test

Après le build : sur la page d'accueil du patient, écrire « un croque monsieur et une salade ». REMI montre « J'ai compris : croque-monsieur, salade verte » avant la suggestion. Un mot inventé s'affiche « inconnu ».

## Blockers

- La coche « Spec approved » de Jamie.

## Do not touch

- `packages/services/src/server/meals/suggest.ts` au-delà de la lecture de `NormalizedMeal` : REM-213 le change ensuite.
