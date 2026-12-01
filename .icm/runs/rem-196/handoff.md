# Handoff rem-196

## Next action

Jamie répond à Q1, Q2 et Q3 sur le HUD ou dans la pull request #268. Ensuite, Jamie dit
`new REM-196`. La session lance `questions.sh REM-196`, met les réponses dans `spec.md`, puis
`new-run.sh REM-196 --refresh-body`. Jamie coche Spec approved, puis dit `build REM-196`.

## How to test

Dans la console, ouvrir la fiche d'un patient de test qui a une allergie et une éviction.
Lire la section « Aliments permis » : aucun aliment exclu n'y figure, et les aliments à
favoriser et à limiter portent leur marque.

## Blockers

- Q1 à Q3 attendent une réponse de Jamie.
- Spec approved n'est pas coché.

## Do not touch

- Les types des valeurs CIQUAL (REM-235).
- Le contrôle de compatibilité `packages/services/src/ai/compatibility.ts`, sauf si Q1 le demande.
