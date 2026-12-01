# Handoff rem-243

## Next action

Jamie répond aux questions Q1 à Q6 sur le HUD, coche **Spec approved** sur la pull request #277, puis dit `build REM-243`. REM-198 est sur la branche (merge de main, 2026-12-01).

## How to test

Sur l'UAT, confirmer la fiche « cuisinable » de chaque épice sur « Aliments » (la liste des codes est dans la pull request). Puis, en patient, cliquer « Propose-moi une recette » dans Recettes. Une recette s'affiche avec ses épices « selon le goût ».

## Blockers

- Les réponses aux questions Q1 à Q6.

## Do not touch

- Le contrôle de REM-195 (`check.ts`, contrôle `ingredients-allowed`) : il refuse toujours une ligne sans code.
