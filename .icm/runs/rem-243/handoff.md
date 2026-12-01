# Handoff rem-243

## Next action

Jamie coche **Spec approved** sur la pull request #277, puis dit `build REM-243`. REM-198 est sur la branche (merge de main, 2026-12-01).

## How to test

Sur l'UAT, confirmer la fiche « cuisinable » de chaque épice sur « Aliments » (la liste des codes est dans la pull request). Puis, en patient, cliquer « Propose-moi une recette » dans Recettes. Une recette s'affiche avec ses épices « selon le goût ».

## Blockers

- none

## Do not touch

- Le contrôle de REM-195 (`check.ts`, contrôle `ingredients-allowed`) : il refuse toujours une ligne sans code.

## Decisions

- Jamie, 2026-12-01, dans le chat : Q1 à Q6 prennent l'option par défaut. Q1 permet à la build de télécharger l'export public CIQUAL 2025 (ANSES).
