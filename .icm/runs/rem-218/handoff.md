# Handoff rem-218

## Next action

Jamie a coché Ready to merge et a dit « ignore the code job, release 218 » (2026-11-30). La session lance `release.sh 260`.

## How to test

Ouvrir le dossier d'un patient dans `/fr/praticien`, section Profil, cliquer « Modifier ». Une page à part s'ouvre. Le praticien voit la barre de progression et « Étape X sur N ». Changer une réponse, puis l'ouvrir dans le questionnaire du patient : la même réponse est là.

## Blockers

- none

## Do not touch

- `packages/practice/src/components/patients/patient-form.tsx` et `packages/practice/src/pages/patients/new.tsx` : REM-219 les change en parallèle.

## Critères

- Parcours par étapes et barre de progression, dans les deux apps : construit. Non vérifié sur la preview par l'agent.
- Mêmes étapes et questions, sans le consentement génétique ni la question libre du praticien : construit.
- Réponse visible des deux côtés : un seul dossier, les mêmes services d'écriture (`questionnaire/writes.ts`). Vérification : Jamie.
- Aller à une étape, quitter à tout moment : l'URL porte l'étape, chaque réponse s'enregistre seule.
- Questionnaire du patient inchangé : mêmes composants, déplacés dans `@remi/practice`.
- Le job `code` du dernier commit n'était pas fini quand Jamie a dit de l'ignorer.
