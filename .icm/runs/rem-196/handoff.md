# Handoff rem-196

## Next action

Q1 à Q3 ont leurs réponses (Jamie, chat, 2026-12-01). Jamie coche Spec approved sur la pull
request #268, puis dit `build REM-196`.

## How to test

Dans la console, ouvrir la fiche d'un patient de test qui a une allergie et une éviction.
Lire la section « Aliments permis » : aucun aliment exclu n'y figure, et les aliments à
favoriser et à limiter portent leur marque.

## Blockers

- Spec approved n'est pas coché.

## Do not touch

- Les types des valeurs CIQUAL (REM-235).
- Le contrôle de compatibilité `packages/services/src/ai/compatibility.ts`.
