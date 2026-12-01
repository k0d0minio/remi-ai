# Handoff rem-242

- incident: le contrôle `code` de la branche principale échoue depuis 30c856d (REM-234, #270).
  Le test `food-safety.test.ts > the pregnancy exclusions (Q5)` attend que le contrôle ne
  connaisse pas « tartare ». REM-234 a ajouté « tartare » au lexique (ligne « américain »).
- introduced-by: 30c856d8 (REM-234, #270), avec la liste de 17cc8fc1 (REM-237, #265).
- recovery: fix-forward. « tartare » passe dans l'exclusion « viande-crue », comme le prévoit
  le commentaire de `pregnancyFoodsUnknownToTheGate`. La production n'est pas touchée : seule
  la CI de `main` échoue.

## Next action

Jamie coche Ready to merge sur la pull request #272, puis dit `release REM-242`. Ensuite,
`release REM-196` (#268) reprend.

## How to test

Rien à tester à l'écran. Le contrôle `code` de la pull request #272 est vert, et celui de
`main` le redevient après la fusion.

## Blockers

- Ready to merge n'est pas coché.

## Do not touch

- Le lexique du contrôle de compatibilité.
