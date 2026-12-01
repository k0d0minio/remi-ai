# Handoff rem-239

## Next action

Jamie coche Spec approved à nouveau (la révision de l'audit du 2026-12-01 l'a décoché), teste sur la préversion, coche Ready to merge, puis dit `release REM-239`.

## How to test

Sur la préversion admin, ouvre un dossier patient : sous « Sécurité », le bloc « Profil à risque » montre quatre lignes. Active « Maladie rénale », recharge : la case reste active, puis désactive-la. Dans « Calculs », valide l'objectif calorique avec la situation « Grossesse, 2e trimestre » : la ligne « Grossesse » passe à « Oui ».

## Criteria

- AC1 (operator) : à tester sur la préversion.
- AC2 (operator) : à tester sur la préversion.
- AC3 (operator) : à tester sur la préversion.
- AC4 (CI) : met. `load.test.ts` et `risk-profile.test.ts`, run vert sur d18504c.
- AC5 (CI) : met. `load.test.ts`, sans nouvelle validation.
- AC6 (CI) : met. `patient-risk-profile/index.test.ts` refuse le patient, REMI et un autre praticien.
- AC7 (CI) : met. Le test lit le nom de la case dans l'événement, jamais sa valeur.
- AC8 (agent) : met par le code. Aucune page de `apps/web` hors `/praticien` n'importe le bloc ni le service.
- AC9 (agent) : met par le code. La vue de diagnostic montre les drapeaux en français. Non vu sur la préversion : la console demande une connexion.

## Blockers

- `main` est rouge (REM-242, le tartare). Jamie lance le correctif. Après sa fusion : fusionner `main` dans la branche, puis `release REM-239`.

## Do not touch

- La situation particulière et l'objectif calorique : REM-211.
- La relecture des recettes : REM-202.
