# Handoff rem-194

## Next action

Jamie répond à Q1-Q4 sur la carte du HUD, coche **Spec approved** sur la pull request #275, puis dit `build REM-194`.

## How to test

Rien à tester dans un navigateur : l'assemblage est une fonction sans écran. Lire le run `ci` : les tests des trois canevas, à chaque niveau, passent.

## Blockers

- Q1-Q4 attendent une réponse (HUD). Spec approved n'est pas coché.

## Do not touch

- Les types partagés (`structuredRecipeSchema`, le schéma des canevas, les nutriments) : REM-198 et REM-195 les lisent aussi.
