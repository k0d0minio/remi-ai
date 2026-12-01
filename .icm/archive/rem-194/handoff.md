# Handoff rem-194

## Next action

Jamie lit la pull request #275 et coche **Ready to merge**, puis dit `release REM-194`.

## How to test

Rien à tester dans un navigateur : l'assemblage est une fonction sans écran. Le run `ci` est vert : les tests des trois canevas, à chaque niveau, passent.

## Criteria

- Mêmes entrées, même recette : met (CI, `assemble.test.ts`).
- Quantités dans les fourchettes, rapports tenus : met (CI).
- Protéines atteintes, énergie à moins de 10 %, bornes hors d'atteinte : met (CI).
- Chaque ingrédient dans une étape, aucun ingrédient absent : met (CI).
- Recette valide pour `structuredRecipeSchema`, nutriments calculés : met (CI).
- Une raison nommée pour chaque entrée impossible : met (CI).
- Trois canevas, chaque niveau : met (CI).

## Blockers

- Ready to merge n'est pas coché.

## Do not touch

- Les types partagés : aucun n'a changé.
