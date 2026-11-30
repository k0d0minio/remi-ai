# Handoff rem-219

## Next action

L'opérateur teste « Nouveau patient » sur la preview, coche « Ready to merge », puis dit `release REM-219`.

## How to test

Ouvrez « Nouveau patient » sur la preview admin, sur un téléphone. Touchez « Continuer » sans pseudonyme : l'erreur s'affiche sous le champ. Remplissez les trois étapes, puis « Créer le dossier » ouvre le nouveau dossier.

## Acceptance criteria

- CI vert sur `fb5250c` : fait.
- Les critères `agent` ne sont pas vérifiés : la preview demande une connexion, et la session n'a pas de compte. L'opérateur les teste.
- Écart avec le critère 5 : à la création, une adresse déjà sur un de vos dossiers ouvre ce dossier (`?exists=1`), comme aujourd'hui. Il n'y a pas de refus avec un lien. La règle du serveur ne change pas (Out of scope).

## Blockers

- none

## Do not touch

- Les fichiers du questionnaire praticien de REM-218.
