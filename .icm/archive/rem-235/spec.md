# Spec: Les valeurs CIQUAL portent leur état (traces, inférieur à, manquante) et un total porte sa couverture

- ticket: REM-235
- requests: none
- touches: packages/services/src/shared/recipe-nutrients.ts, packages/services/src/shared/recipe-nutrients.test.ts, packages/services/src/db/services/foods/recipe-nutrients.ts, packages/services/src/db/services/foods/ciqual.test.ts, packages/practice/src/components/recipes/recipe-nutrients.tsx
- complexity: standard

## Problem

CIQUAL donne des valeurs « traces », « < x » ou absentes (« - »). L'import garde déjà cet état
dans `food_nutrients.marker` (REM-191). Le calcul d'une recette perd cet état : une valeur
devient un nombre ou rien. Une seule valeur absente rend le nutriment « Non calculé », même pour
un aliment de 2 g. Un total ne dit pas quelle part de la recette il couvre.

## Proposed change

Chaque valeur du calcul garde son état : mesurée, traces, inférieure à x, manquante. Le calcul
d'une recette rend, pour chaque nutriment, le total, la couverture et les états rencontrés. La
couverture est la part du poids des ingrédients qui a une valeur utilisable pour ce nutriment.

Les règles du calcul (annexe B de la recherche, règle 3, et `moteur-nutritionnel.md` §7.7) :

- Une valeur mesurée compte telle quelle.
- « traces » compte 0. Le poids de l'aliment est couvert. Le total porte le signal « traces ».
- « < x » compte x / 2. Le poids de l'aliment est couvert. Le total porte le signal « inférieur à »
  (Q1, Jamie, 2026-12-01).
- Une valeur manquante ne compte jamais 0. Le poids de l'aliment n'est pas couvert.
- Un ingrédient sans code CIQUAL, ou avec un code inconnu, n'est pas couvert.
- Un ingrédient sans poids en grammes rend le nutriment « Non calculé » : le poids total est
  inconnu, donc la couverture aussi.

Un contrôle compare la couverture au seuil : 95 % du poids, pour les cinq nutriments (Q2, Jamie,
2026-12-01). Sous le seuil, le contrôle refuse le total : le
nutriment est « Non calculé ». Au seuil ou au-dessus, le total est rendu avec sa couverture. Le
contrôle est une fonction pure. L'étape `controle` du moteur (REM-195) l'appellera.

Sur la page d'une recette, quand la couverture d'un nutriment est sous 100 %, une ligne sous le
tableau dit : « Données CIQUAL pour 97 % du poids des ingrédients » (Q3, Jamie, 2026-12-01).

## Acceptance criteria

- [ ] Une valeur « traces », « < x » ou manquante garde son état après l'import, et le calcul la lit avec cet état. (verify: CI)
- [ ] Le total d'un nutriment donne sa couverture en pourcentage du poids des ingrédients. (verify: CI)
- [ ] Une valeur manquante ne compte jamais 0 : elle baisse la couverture. (verify: CI)
- [ ] Un contrôle refuse un total dont la couverture est sous le seuil, et accepte un total au seuil. (verify: CI)
- [ ] Les tests couvrent les trois états, un ingrédient sans code et un ingrédient sans poids. (verify: CI)
- [ ] Sur la page d'une recette, une couverture sous 100 % est dite sous le tableau, et un total sous le seuil reste « Non calculé ». (verify: operator)

## Out of scope

- Emprunter une valeur manquante à une autre table (NUBEL, NEVO, USDA). C'est la règle 9 de l'annexe B.
- Les vitamines et les minéraux. Ils demandent des facteurs de rétention.
- Le total d'une journée (étape `assemblage`, REM-194) et l'étape `controle` du moteur (REM-195). Ils liront ce calcul.
- Un changement du schéma de la base. Aucune migration.

## Open questions

- none
