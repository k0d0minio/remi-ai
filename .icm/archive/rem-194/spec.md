# Spec: Le code assemble une recette complète à partir d'un canevas et des aliments choisis

- ticket: REM-194
- requests: none
- touches: packages/services/src/shared/recipe-assembly/, packages/services/src/shared/index.ts
- complexity: standard

## Problem

Les quantités d'une recette ne doivent pas dépendre du modèle. Elles doivent venir du canevas
et des objectifs du repas. Aujourd'hui, les canevas existent (REM-193), mais aucun code ne
fait d'un canevas et de ses aliments une recette structurée.

## Proposed change

Une fonction pure, sans appel au modèle, sans base de données et sans horloge, rend une
recette structurée complète. Elle reçoit :

- un canevas (REM-193) ;
- un aliment pour chaque emplacement rempli : code CIQUAL, nom français et valeurs pour 100 g ;
- un profil de saveur du canevas ;
- un niveau de cuisine (1, 2 ou 3) ;
- les objectifs du repas : énergie (kcal) et protéines (g), la part du jour de REM-197 ;
- le nombre de portions.

Elle rend la recette au format existant (`structuredRecipeSchema`) et ses nutriments :

- **Quantités.** Le code choisit les grammes de chaque emplacement dans sa fourchette, en
  respectant les rapports du canevas. Les protéines atteignent l'objectif si les fourchettes le
  permettent. L'énergie s'approche de l'objectif (décision M4 : ± 10 % sur la journée). Les
  grammes sont arrondis à une valeur qu'une personne peut peser (5 g, et 1 g pour un
  emplacement de moins de 20 g). Chaque ingrédient a son code CIQUAL, ses grammes, l'unité `g`.
  L'affichage en unités de cuisine reste celui de REM-190.
- **Étapes.** Les étapes du niveau demandé (Q1). Chaque `{emplacement}` devient le nom de
  l'aliment. Chaque étape porte sa technique, sa durée et les ingrédients qu'elle utilise
  (`uses`). Les épices du profil suivent Q2, un emplacement facultatif vide suit Q3.
- **Le reste de la recette.** Le canevas (`skeleton`), le niveau, l'équipement des techniques,
  les repas du canevas, les temps de préparation et de cuisson (somme des durées maximales des
  étapes : une étape qui chauffe compte en cuisson, les autres en préparation).
- **Nutriments.** Énergie, protéines, glucides, lipides, fibres, calculés par le code de
  REM-191 et REM-235, avec leur couverture.
- **Refus.** Une entrée impossible rend une raison, pas une exception : un emplacement
  obligatoire sans aliment, un aliment pour un emplacement inconnu, un profil que le canevas
  n'accepte pas, un niveau que le canevas ne permet pas, un canevas qui a un problème
  d'intégrité.

L'état « vérifié » du canevas n'est pas lu ici : le service qui enregistre la recette le
pose (REM-193).

## Acceptance criteria

- [ ] Pour les mêmes entrées, la fonction rend toujours la même recette. Un test appelle la fonction deux fois et compare les résultats. (verify: CI)
- [ ] Les quantités restent dans les fourchettes du canevas, multipliées par le nombre de portions, et respectent ses rapports. Un test le prouve pour chaque canevas et chaque niveau. (verify: CI)
- [ ] Les quantités s'approchent des objectifs du repas : avec des objectifs atteignables dans les fourchettes, les protéines atteignent l'objectif et l'énergie est à moins de 10 % de l'objectif. Avec des objectifs hors d'atteinte, chaque quantité est à la borne de sa fourchette la plus proche de l'objectif. (verify: CI)
- [ ] Chaque ingrédient apparaît dans au moins une étape, et aucune étape ne nomme un ingrédient absent : aucune étape ne garde un `{emplacement}`, et chaque `uses` pointe vers un ingrédient présent. (verify: CI)
- [ ] La recette passe `structuredRecipeSchema`, avec le canevas, le niveau, l'équipement et des nutriments calculés. (verify: CI)
- [ ] Une entrée impossible rend une raison nommée, sans exception. Un test couvre chaque raison. (verify: CI)
- [ ] Des tests couvrent les trois premiers canevas, à chaque niveau qu'ils permettent. (verify: CI)

## Out of scope

- Le choix des aliments, du profil, du titre et de la rédaction des étapes par le modèle (REM-198). Le titre n'est pas dans la recette structurée : l'assemblage ne le rend pas.
- Le contrôle d'une recette générée (REM-195) et le contrôle de compatibilité : l'assemblage fait confiance aux aliments reçus, qui viennent de la liste des aliments permis (REM-196).
- Le choix d'un canevas pour un repas et l'enregistrement de la recette (REM-91).
- Une étape du flux `generation` de `packages/agent` : REM-91 branche l'assemblage dans le flux.
- Une recette de secours : si la génération échoue, le patient lit un message (décision du 2026-11-20).
- Un changement des types partagés (`structuredRecipeSchema`, canevas, nutriments).
- Les facteurs de rendement et de rétention (dette de REM-191).

## Open questions

- Q1 à Q4 ont leur réponse (Jamie, 2026-12-01, dans le chat). Chaque réponse est le défaut :
  - Q1 : le niveau le plus haut sous le niveau demandé. Un niveau sous le niveau minimal du canevas est refusé.
  - Q2 : chaque épice du profil devient un ingrédient sans quantité (« selon le goût »), nommé dans l'étape.
  - Q3 : la mention d'un emplacement facultatif vide disparaît de la phrase. Une étape qui ne nomme plus aucun ingrédient disparaît.
  - Q4 : le nombre de portions donné en entrée, une par défaut. Les grammes sont multipliés.
- Le calcul des grammes est une recherche déterministe dans les fourchettes (pas de 5 g), sans solveur externe. Avec cinq à sept emplacements, le calcul reste petit.
