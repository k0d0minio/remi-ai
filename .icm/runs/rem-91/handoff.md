# Handoff rem-91

## Next action

Jamie answers Q1 to Q5 on the HUD or in the pull request, and ticks Spec approved on #278. Then `build REM-91`: run `questions.sh REM-91`, put the answers in `spec.md`, and start the build.

## How to test

Sur la preview, ouvrir l'admin et activer un patient fictif. Appeler la tâche `recipe-plan` avec son secret. Ouvrir l'onglet « Recettes » du patient : chaque repas activé des sept jours a une recette, ou le journal donne la raison de l'échec.

## Blockers

- Jamie: answers to Q1 to Q5, then the tick Spec approved on https://github.com/k0d0minio/remi-ai/pull/278.

## Do not touch

- REM-193 and REM-196 (other sessions). This run calls their code and does not change it.
