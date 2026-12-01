# Spec: Le patient indique son niveau en cuisine, son équipement et ses goûts dans ses réglages

- ticket: REM-199
- requests: none
- touches: packages/services/src/db/schema.ts, packages/services/src/db/migrations/, packages/services/src/db/services/patient-cooking-profile/, packages/services/src/shared/cooking-profile.ts, packages/services/src/shared/index.ts, packages/services/src/server/index.ts, packages/services/src/ai/context.ts, apps/web/app/[locale]/(patient)/profil/, packages/practice/src/components/patients/file/, packages/practice/src/pages/patients/file.tsx, .icm/docs/research/recipe-generation.md
- complexity: standard

## Problem

Une recette facile convient à tout le monde, une recette difficile non. REMI ne connaît ni le
niveau du patient en cuisine, ni son équipement, ni les cuisines qu'il aime. La génération des
recettes (REM-194, REM-198, REM-91) ne peut donc pas s'adapter au patient.

## Proposed change

Le profil du patient a un lien discret « Mes réglages en cuisine ». Il ouvre une page avec
trois parties :

- **Mon niveau.** Trois questions, chacune avec « Oui », « Non » ou sans réponse :
  « Sais-tu faire revenir des légumes à la poêle ? », « Sais-tu cuire une viande ou un poisson
  cru ? », « Sais-tu préparer une sauce ? ». Sous les questions, le patient lit son niveau :
  « Je débute », « Je me débrouille » ou « Je cuisine avec plaisir ». Le nombre de « Oui » donne le niveau : 0 ou 1 donne « Je débute », 2 donne « Je me débrouille », 3 donne « Je cuisine avec plaisir » (Q2). Sans
  réponse, il lit « Je débute » et une courte phrase : REMI propose des recettes simples.
- **Mon équipement.** Cinq cases : four, plaques, micro-ondes, mixeur, cuit-vapeur. Sans
  réponse, REMI utilise l'équipement de base : les plaques seules (Q3).
- **Mes cuisines préférées.** Facultatif. Le patient coche des cuisines dans une liste : du quotidien belge et français, méditerranéenne, italienne, asiatique, orientale, latino-américaine (Q4).

Le patient enregistre. Le changement s'applique tout de suite.

Le code a un seul lecteur de ces réglages pour la génération. Il rend toujours un niveau (1,
2 ou 3), une liste d'équipement et une liste de cuisines, avec les valeurs par défaut quand le
patient n'a pas répondu. Les tickets de génération lisent ce lecteur, jamais la base (Q1).

Le dossier du patient, côté praticien, montre une partie « En cuisine » : le niveau,
l'équipement et les cuisines préférées, ou « Non renseigné (valeur par défaut) ». Le praticien
lit ces réglages. Il ne les change pas.

Les réponses « Aime cuisiner » et « Temps disponible pour cuisiner » du questionnaire restent
comme elles sont.

## Acceptance criteria

- [ ] Sur `/profil`, le patient ouvre « Mes réglages en cuisine », répond « Oui » aux trois questions et lit « Je cuisine avec plaisir ». Il recharge la page : ses réponses et son niveau restent. (verify: operator)
- [ ] Le patient coche « Four » et « Micro-ondes » et la cuisine « Méditerranéenne », enregistre, recharge : les cases restent cochées. Il décoche tout, enregistre : la page montre l'équipement de base. (verify: operator)
- [ ] Un test montre que le lecteur rend le niveau 1, l'équipement de base et aucune cuisine pour un patient sans réponse. (verify: CI)
- [ ] Un test montre la règle des trois réponses vers le niveau (Q2), pour chaque nombre de « Oui ». (verify: CI)
- [ ] Un test montre que le lecteur rend l'équipement coché quand le patient en a coché, et l'équipement de base sinon. (verify: CI)
- [ ] Le contexte que REMI reçoit pour un patient contient son niveau, son équipement et ses cuisines préférées. (verify: CI)
- [ ] Sur le dossier d'un patient, le praticien voit la partie « En cuisine » avec le niveau, l'équipement et les cuisines du patient, ou « Non renseigné » et la valeur par défaut. (verify: operator)
- [ ] Toute la page et la partie du dossier sont en français. (verify: agent)

## Out of scope

- Une question de niveau dans le questionnaire de préparation (le ticket le dit).
- Le contrôle qu'une recette générée ne dépasse pas le niveau et n'utilise pas un équipement absent. La génération (REM-194, REM-198, REM-91) lit le lecteur de ce ticket et applique la limite (Q1).
- La table des techniques et de leur niveau (recherche, §7.3) et le calcul de la difficulté d'une recette.
- Le changement de ces réglages par le praticien.

## Open questions

- Jamie answered Q1 to Q4 in the chat on 2026-12-01: each default. Jamie changed Q3 the same day to « Plaques seules », to match the check of REM-195 ("Hob only stays").

- La migration prend le numéro suivant de `main`. Une autre session de la vague 1 peut aussi ajouter une migration : le numéro peut changer au moment de la fusion.
