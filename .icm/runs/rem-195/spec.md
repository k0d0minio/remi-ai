# Spec: Une seule fonction contrôle une recette générée et donne la liste des raisons

- ticket: REM-195
- requests: none
- touches: packages/agent/flows/generation/07-controle/, packages/services/src/server/remi/recipes/, packages/services/src/server/agent/code-steps.ts, .icm/docs/design/moteur-nutritionnel.md
- complexity: complex

## Problem

Le contrôle de compatibilité (REM-57) vérifie les aliments. Rien ne vérifie le reste d'une
recette générée : quantités plausibles, étapes cohérentes, objectifs respectés, niveau adapté.
Sans ce contrôle, aucune recette générée ne peut atteindre un patient (D-16).

## Proposed change

L'étape `generation/07-controle` du flux de génération existe : un contrat et une fonction pure.
La fonction reçoit les recettes générées d'un jour pour un patient (Q1), avec le protocole
résolu, la liste des aliments permis du jour (REM-196), le canevas de chaque recette (REM-193)
et les valeurs CIQUAL. Elle rend « acceptée » pour chaque recette, ou la liste des raisons du
refus. Chaque raison est un code fixe (par exemple `food-not-allowed`), avec l'endroit concerné
(ingrédient, étape, titre). Aucune raison ne contient de texte libre du patient.

Les contrôles, un identifiant chacun (§7 du design) :

1. `gate-passes` — la porte de compatibilité (REM-57), telle quelle, appelée en dernier.
2. `ingredients-allowed` — chaque ingrédient est un aliment confirmé et permis ce jour.
3. `text-names-listed-foods` — le titre et chaque étape ne nomment aucun aliment hors de la
   liste des ingrédients. Le parseur du lexique de la porte lit le texte.
4. `text-numbers-match` — un nombre suivi d'une unité dans le texte (g, ml, °C, min, h) est
   égal à une valeur de la recette : une quantité d'ingrédient, la température ou la durée de
   l'étape. Un nombre sans unité n'est pas lu.
5. `ingredients-used` — chaque ingrédient sert dans au moins une étape (`uses`).
6. `quantities-in-ranges` — les grammes de chaque emplacement sont dans la fourchette du
   canevas, pour une portion, et les rapports du canevas sont tenus.
7. `day-targets` — pour la journée : protéines ≥ objectif validé, énergie à 10 % près de
   l'objectif validé, couverture des données ≥ 95 % de la masse
   (`NUTRIENT_COVERAGE_THRESHOLD`). Ce contrôle refuse la journée, pas une recette.
8. `cooking-steps-complete` — une étape de cuisson a une durée. Une étape au four a une
   température.
9. `food-safety` — avec `food-safety.ts` (REM-237) : une étape qui cuit un aliment d'une règle
   de température à cœur donne une température à cœur ≥ au minimum pour ce patient
   (`minCoreTemperatureFor`) ; aucun texte ne réchauffe le riz deux fois ; pour le drapeau
   `grossesse`, aucune exclusion de grossesse (`always`, ou `raw` quand l'aliment est cru ou
   qu'aucune étape de cuisson ne l'utilise).
10. `level-fits` — la difficulté de la recette et de chaque technique ≤ niveau du patient.
11. `equipment-fits` — l'équipement de la recette et de chaque technique est celui du patient.
12. `no-diet-words` — pour le drapeau `trouble-alimentaire` : aucun mot de la liste (Q3) dans
    le titre, la description et les étapes.

Le niveau et l'équipement viennent du niveau 5 du protocole résolu (REM-199). Sans réponse du
patient : la valeur par défaut de Q2.

## Acceptance criteria

- [ ] Une recette qui contient un aliment non permis au patient est refusée, avec la raison `ingredients-allowed`. (verify: CI)
- [ ] Une recette dont une étape nomme un aliment absent de la liste des ingrédients est refusée, avec la raison `text-names-listed-foods`. (verify: CI)
- [ ] Une recette trop difficile pour le niveau du patient est refusée, avec la raison `level-fits`. (verify: CI)
- [ ] La fonction est pure : aucune lecture de base, aucune horloge, aucun appel au modèle. Un test couvre chaque raison de refus, et un test montre une journée acceptée. (verify: CI)
- [ ] Le résultat de l'étape dans le journal (`remi_stage_records.checks`) garde chaque contrôle, `pass` ou `fail`, et le code de la raison, sans texte du patient. Un test le prouve. (verify: CI)
- [ ] Le contrôle couvre le texte des étapes, les nombres du texte, la sécurité sanitaire et le vocabulaire pour un antécédent de trouble alimentaire : un test pour chacun. (verify: CI)
- [ ] La porte de compatibilité est appelée en dernier, telle quelle. Une recette que la porte refuse est refusée même si tous les autres contrôles passent. (verify: CI)
- [ ] Le test de l'arbre de `@remi/agent` trouve le contrat `generation/07-controle` et son implémentation. (verify: CI)

## Out of scope

- Le goût : la relecture du praticien et les retours du patient le mesurent.
- La réparation d'une recette refusée, et le nouvel essai : le plan de sept jours (REM-91) appelle le contrôle et décide.
- Un titre répété dans les trois dernières semaines (contrôle 10 du §7) : il demande l'historique des recettes, le plan de sept jours (REM-91) le vérifie.
- L'appel du contrôle dans un flux qui tourne : aucun flux de génération ne tourne avant REM-91.
- Les étapes 02 à 06 du flux (REM-194, REM-198, REM-199).
- Une page : le patient et le praticien ne voient rien de nouveau.

## Décisions

- Q1 (Jamie, 2026-12-01) : une fonction reçoit les recettes d'un jour et rend un verdict par recette et pour la journée.
- Q2 (Jamie, 2026-12-01) : sans réponse du patient, le niveau 1 et les plaques de cuisson seulement.
- Q3 (Jamie, 2026-12-01) : une liste fixe dans le code (perte de poids, maigrir, mincir, minceur, régime, calorie, déficit, léger, allégé, brûler, culpabilité, kilo), relue par Morgane plus tard.

## Open questions

- REM-194 (assemblage) et REM-198 (choix et rédaction) sont construits en même temps. L'entrée du contrôle est la recette structurée de `structured-recipe.ts` (avec `skeleton`, `level`, `equipment`, `grams`, `uses`, `technique`) : le format que ces tickets écrivent déjà. Une différence avec leur sortie se corrige dans le premier ticket fusionné après les autres.
