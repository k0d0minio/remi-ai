# Handoff rem-193

## Next action

L'opérateur teste sur l'aperçu de la console, coche Ready to merge dans la pull request #266,
puis dit `release REM-193`.

## How to test

Dans la console de l'aperçu, ouvrir « Canevas », puis « Lire » sur « Soupe-repas ». Cocher la
case de relecture et cliquer « Marquer comme vérifié » : la liste montre « vérifié », votre nom
et la date, et le Journal montre « canevas vérifié ».

## Critères

- AC1 schémas et intégrité : CI (`integrity.test.ts`).
- AC2 trois canevas, étapes par niveau, canevas sans niveau 1 : CI (`integrity.test.ts`, `choice.test.ts`).
- AC3 règle niveau et production : CI (`choice.test.ts`).
- AC4 test et aperçus : CI (`choice.test.ts`, `recipe-skeletons/index.test.ts`).
- AC5 marquage dans la console : opérateur (How to test).
- AC6 événement d'audit : CI (`recipe-skeletons/index.test.ts`).
- AC7 modification remet à « non vérifié » : CI (empreinte, `recipe-skeletons/index.test.ts`).
- AC8 recette générée enregistre le canevas et son état : CI (`generated-recipes/index.test.ts`).
- AC9 la console montre le canevas d'une recette générée : opérateur. Dossier du patient, section
  « Recettes », pli « Recettes générées par REMI ». Aucune génération n'existe encore : le pli
  apparaît après REM-194.
- AC10 texte en français : agent, relu dans le code. L'aperçu demande une connexion : non relu
  sur l'aperçu.

## Écarts avec la spec

- Aucune migration. La marque « vérifié » est une ligne de `app_settings` avec l'empreinte du
  canevas. Le canevas et son état d'une recette générée sont dans `content` (jsonb) :
  `skeleton` (REM-192) et `skeletonVerified`.
- Le chemin est `/skeletons` (un chemin est un identifiant anglais), le libellé est « Canevas ».
- L'écriture d'une recette générée ne contrôle pas le niveau du patient : elle n'a pas ce
  niveau. Le planificateur (REM-91) le contrôle avec `skeletonUseFor`.

## Blockers

- none

## Do not touch

- none
