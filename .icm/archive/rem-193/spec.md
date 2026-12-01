# Spec: REMI part de canevas de plats : une structure, des fourchettes de quantités, des étapes

- ticket: REM-193
- requests: none
- touches: packages/services/src/shared/recipe-skeletons/, packages/services/src/shared/structured-recipe.ts, packages/services/src/shared/audit.ts, packages/services/src/db/schema.ts, packages/services/src/db/migrations/, packages/services/src/db/services/recipe-skeletons/, packages/services/src/db/services/generated-recipes/, apps/admin/app/(admin)/canevas/, apps/admin/app/(admin)/layout.tsx, .icm/docs/design/moteur-nutritionnel.md
- complexity: complex

## Problem

Un modèle qui écrit une recette librement se trompe sur les quantités et les associations.
Vingt recettes fixes ne suffisent pas pour varier pendant des semaines. Il faut une matière
vérifiable entre les deux. D-34 change (Jamie, 2026-11-20) : le point de départ vérifié d'une
génération est un canevas et des aliments confirmés, plus une recette modèle.

## Proposed change

REMI a trois matières de données, chacune avec un schéma et des tests d'intégrité :

- **Le canevas** décrit un type de plat. Il a ses emplacements (protéine, féculent, légumes,
  matière grasse, aromates), avec pour chacun le rôle, les aliments ou les étiquettes acceptés,
  une fourchette de grammes pour une portion et l'obligation. Il a ses rapports fixes, les repas
  et les orientations auxquels il convient, les profils de saveur qui lui vont, et ses étapes
  pour chaque niveau de cuisine qu'il permet. Une étape nomme ses emplacements et ses techniques.
  Un canevas qui ne peut pas se faire au niveau 1 le dit.
- **Le profil de saveur** décrit un assaisonnement cohérent : aromates, herbes, épices, acide,
  matière grasse. Profils de départ : cuisine belge et française de tous les jours,
  méditerranéenne, et trois profils du monde, doux.
- **La table des techniques** donne le niveau (1, 2 ou 3) et l'équipement de chaque geste.

REMI rédige les trois premiers canevas (Jamie, 2026-12-01, Q2) : poêlée de légumes,
légumineuse et céréale ; soupe-repas ; omelette ou frittata. Ils sont « non vérifié ». Dans la console, la page
« Canevas » liste les canevas avec leur état. Le praticien ouvre un canevas, le lit en entier
(emplacements, fourchettes, rapports, profils, étapes par niveau, techniques et leur niveau) et
le marque « vérifié ». Il ne modifie pas le canevas dans la console : il demande une correction
avec le bouton de demande (Q1). Les profils et les techniques que le canevas nomme sont vérifiés
avec lui, sur la même page (Q3). Il peut retirer la marque. Chaque acte écrit un événement d'audit. Une
modification du canevas dans le code remet son état à « non vérifié ».

Une règle unique dit si un canevas peut servir à une génération pour un patient : en
production, seulement un canevas vérifié ; sur l'environnement de test et les aperçus, aussi un
canevas non vérifié, pour des patients fictifs. Tout patient de l'environnement de test et des
aperçus est fictif : ces bases ne contiennent aucun vrai patient (Q5) ; jamais un canevas dont le niveau minimal
dépasse le niveau du patient. L'assembleur (REM-194) et le plan de la semaine (REM-91)
appellent cette règle.

Une recette générée enregistre le canevas dont elle vient et s'il était vérifié. La console le
montre. Le patient ne le voit pas (Q4).

## Acceptance criteria

- [ ] Le canevas, le profil de saveur et la table des techniques ont chacun un schéma. Un test d'intégrité refuse : une fourchette dont le minimum dépasse le maximum, un rapport ou une étape qui nomme un emplacement absent, une technique ou un profil inconnu, une étape d'un niveau plus bas que sa technique la plus difficile, un niveau déclaré sans ses étapes, un repas inconnu. (verify: CI)
- [ ] Trois canevas existent dans les données : poêlée de légumes, légumineuse et céréale ; soupe-repas ; omelette ou frittata. Chacun a ses étapes pour chaque niveau qu'il permet. Un canevas sans niveau 1 le déclare, et un test le prouve sur un canevas d'essai. (verify: CI)
- [ ] La règle de choix refuse un canevas sans niveau 1 pour un patient de niveau 1, et refuse un canevas non vérifié en production. (verify: CI)
- [ ] Sur l'environnement de test et les aperçus, un canevas « non vérifié » sert à une génération. En production, jamais (Q5). (verify: CI)
- [ ] Dans la console, le praticien ouvre la page « Canevas », lit un canevas en entier et le marque « vérifié ». La liste montre ensuite « vérifié », son nom et la date. (verify: operator)
- [ ] Le marquage et son retrait écrivent chacun un événement d'audit, visible sur la page « Audit » de la console. (verify: CI)
- [ ] Une modification du contenu d'un canevas vérifié remet son état à « non vérifié ». (verify: CI)
- [ ] Une recette générée enregistre l'identifiant du canevas et son état « vérifié » ou « non vérifié » au moment de la génération. Une recette d'avant ce changement reste lisible. (verify: CI)
- [ ] Dans la console, une recette générée nomme son canevas et dit s'il est vérifié (Q4). (verify: operator)
- [ ] Tout texte nouveau que lit un utilisateur est en français. (verify: agent)

## Out of scope

- L'assemblage d'une recette : choisir les aliments, calculer les grammes (REM-194).
- Le choix d'un canevas pour chaque repas de la semaine (REM-91) et l'appel au modèle (REM-198).
- La saisie du niveau de cuisine et de l'équipement du patient (REM-199). Sans réponse, la règle prend le niveau 1.
- La modification d'un canevas dans la console (Q1).
- Une marque « vérifié » propre à un profil de saveur ou à une technique (Q3).
- Le canevas et son état dans l'application du patient (Q4).
- Le calcul de la difficulté d'une recette entière.
- Plus de trois canevas.

## Open questions

- Q1 à Q5 ont leur réponse (Jamie, 2026-12-01, dans le chat). Q2 n'est pas le défaut : soupe-repas et omelette remplacent plaque au four et curry doux.

- Les canevas, les profils et la table des techniques sont des données du code, dans `@remi/services` (module isomorphe, lu par la console). L'état « vérifié » est en base, avec l'empreinte du contenu vérifié.
- La migration ajoute une table de vérification des canevas et deux colonnes optionnelles à `patient_recipes`. La branche est rebasée sur `main` avant la poussée.
- Le contenu des trois canevas et des profils est une ébauche de REMI. Morgane le relit à la vérification.
