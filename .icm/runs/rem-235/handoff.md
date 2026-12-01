# Handoff rem-235

## Next action

L'opérateur répond à Q1, Q2 et Q3 sur la carte du HUD, puis dit `new REM-235`. La session lance
`questions.sh REM-235`, met les réponses dans `spec.md` et rafraîchit le corps de la pull request.
Ensuite l'opérateur coche **Spec approved** et dit `build REM-235`.

## How to test

Ouvrir une recette dont un ingrédient n'a pas de valeur CIQUAL pour un nutriment. Le tableau
montre la couverture sous le total. Sous le seuil, le nutriment reste « Non calculé ».

## Blockers

- Q1, Q2 et Q3 attendent une réponse (corps de la pull request #271).

## Do not touch

- none
