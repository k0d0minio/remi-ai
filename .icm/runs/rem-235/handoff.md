# Handoff rem-235

## Next action

L'opérateur teste la page d'une recette sur la preview de l'app, coche **Ready to merge** sur la
pull request #271, puis dit `release REM-235`.

Réponses aux questions (Jamie, 2026-12-01, dans le chat) : « < x » compte x / 2 ; seuil de 95 %
du poids pour les cinq nutriments ; la couverture est dite sous le tableau.

## Critères d'acceptation

- Les états « traces », « < x » et manquante sont gardés après l'import et lus par le calcul : met
  (CI vert, `shared/recipe-nutrients.test.ts`, `foods/recipe-nutrients.test.ts`, `ciqual.test.ts`).
- Le total d'un nutriment donne sa couverture : met (CI vert).
- Une valeur manquante ne compte jamais 0 et baisse la couverture : met (CI vert).
- Le contrôle refuse un total sous le seuil et accepte un total au seuil : met (CI vert,
  `coverageAccepted`, test « at the threshold »).
- Les tests couvrent les trois états, un ingrédient sans code et un ingrédient sans poids : met
  (CI vert).
- La page d'une recette dit la couverture sous 100 % : à vérifier par l'opérateur.

## How to test

Ouvrez une recette dont un petit ingrédient n'a pas d'aliment CIQUAL, par exemple 5 g de sel.
Le tableau donne les totaux, et une ligne dessous dit « Données CIQUAL pour 98 % du poids des
ingrédients ». Ajoutez 100 g d'un ingrédient sans aliment CIQUAL : les totaux disent « Non
calculé ».

## Blockers

- none

## Do not touch

- none
