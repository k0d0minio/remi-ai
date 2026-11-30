# Handoff rem-219

## Next action

L'opérateur répond à Q1 sur le HUD, puis dit `new REM-219`. La session copie la réponse dans `spec.md`. Puis l'opérateur coche « Spec approved » et dit `build REM-219`.

## How to test

Ouvrir « Nouveau patient » sur la preview, dans la console et sous `/fr/praticien`. Remplir chaque étape, essayer « Continuer » avec un champ vide, puis créer le dossier. Refaire sur un téléphone.

## Blockers

- Q1 attend une réponse.

## Do not touch

- Les fichiers du questionnaire praticien (`questionnaire-file.tsx` et ses composants) : REM-218 les change en parallèle.
