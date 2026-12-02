# Spec: Le patient ouvre « Recettes » et voit la recette du jour pour chaque repas

- ticket: REM-92
- requests: none
- touches: apps/web/app/[locale]/(patient)/recettes/page.tsx, apps/web/components/patient-recipes/, apps/web/lib/content/, packages/services/src/db/services/generated-recipes/, packages/services/src/server/index.ts
- complexity: standard

## Problem

L'onglet « Recettes » liste toutes les recettes du patient, et un bouton fait une recette pour le prochain repas. La story demande les propositions du jour, par repas, derrière le compte patient, et rien avant l'activation.

## Proposed change

L'onglet « Recettes » du compte patient (`apps/web`) montre le plan d'aujourd'hui, le jour du patient dans le fuseau Europe/Brussels. Les repas suivent un ordre fixe : petit-déjeuner, repas de midi, collation (seulement quand la structure l'active), repas du soir. Chaque repas affiche le nom de la recette, le temps de préparation et la mention « proposé par REMI ». Un appui ouvre la fiche recette (REM-94).

Un jour sans aucune recette affiche « Aucune recette proposée aujourd'hui ». Un repas sans recette, dans un jour qui en a, suit Q3. Avant l'activation, l'écran affiche le message d'attente de la story 22 et aucune recette. La liste de toutes les recettes et le bouton de REM-198 suivent Q4. L'ancienne adresse à jeton suit Q1. L'entrée « Mes favoris » suit Q2.

Ce ticket lit les recettes que REM-91 enregistre. La construction commence quand REM-91 est sur `main`.

## Acceptance criteria

- [ ] Un patient dont le dossier n'est pas « Accompagnement actif » ne voit aucune recette, sur aucune route du compte. (verify: CI)
- [ ] « Aujourd'hui » est le jour du patient dans le fuseau Europe/Brussels : un test à 23:30 UTC le donne. (verify: CI)
- [ ] Les repas apparaissent dans l'ordre fixe, et la collation apparaît seulement quand la structure l'active. (verify: CI)
- [ ] Un jour sans recette affiche « Aucune recette proposée aujourd'hui ». (verify: CI)
- [ ] Chaque recette affiche son nom, son temps de préparation et « proposé par REMI », et ouvre sa fiche. (verify: agent)
- [ ] L'écran est utilisable sur un téléphone avec la barre d'onglets fixe en bas d'écran. (verify: agent)
- [ ] L'ancienne adresse à jeton des recettes suit la réponse à Q1. (verify: CI)
- [ ] Tout texte nouveau que lit un utilisateur est en français. (verify: agent)
- [ ] Sur l'environnement de test, un patient fictif actif ouvre « Recettes » et lit les recettes du jour, par repas. (verify: operator)

## Out of scope

- La fiche recette (REM-94 est fait), les favoris, le partage, la liste de courses.
- La génération des recettes (REM-91).
- La vue du praticien (REM-104).

## Open questions

- Q1 à Q4 sont dans le corps de la pull request. Chaque défaut est écrit ci-dessus.
