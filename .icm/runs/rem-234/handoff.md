# Handoff rem-234

## Next action

1. Jamie répond à Q1, Q2 et Q3 sur la carte du HUD ou dans la pull request #270.
2. Jamie coche « Spec approved » dans la pull request #270.
3. Jamie dit `build REM-234`. La session lance `questions.sh REM-234`, met les réponses dans `spec.md`, puis construit.

## How to test

Après le build : sur la page d'accueil du patient, écrire « un croque monsieur et une salade ». REMI montre « J'ai compris : croque-monsieur, salade verte » avant la suggestion. Un mot inventé s'affiche « inconnu ».

## Blockers

- Les réponses à Q1, Q2 et Q3 (pull request #270).
- La coche « Spec approved » de Jamie.

## Do not touch

- `packages/services/src/server/meals/suggest.ts` au-delà de la lecture de `NormalizedMeal` : REM-213 le change ensuite.
