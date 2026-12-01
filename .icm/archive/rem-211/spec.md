# Spec: Calculs – Simplifier la gestion de l'objectif calorique

- ticket: REM-211
- requests: none
- touches: packages/practice/src/components/patients/energy-target-fields.tsx, packages/practice/src/components/patients/calculation-detail.tsx, packages/practice/src/components/patients/calculations-summary.tsx, packages/practice/src/lib/patients/energy-target.ts, packages/services/src/shared/energy.ts, packages/services/src/shared/energy.test.ts
- complexity: standard

## Problem

Morgane a testé REM-52. Le formulaire de l'objectif calorique demande un mode de saisie et une différence en kcal. Le praticien doit calculer lui-même. Le formulaire a trop de texte. Le ticket demande un formulaire plus simple : le praticien tape la valeur, et REMI calcule l'écart.

## Proposed change

Dans le dossier du patient, rubrique « Calculs », « Modifier l'objectif calorique » ouvre un formulaire simple, dans cet ordre :

1. Le titre « Objectif calorique ».
2. Les listes « Objectif » et « Situation particulière (facultatif) », côte à côte, avec leurs options actuelles.
3. Une ligne de séparation.
4. « Besoins énergétiques journaliers estimés » : la valeur de REMI, en grand, en kcal/jour.
5. Le champ « Objectif calorique journalier (kcal) ». À la première ouverture, il contient les besoins estimés. Après une validation, il contient l'objectif validé.
6. L'encadré « Écart par rapport aux besoins estimés » : l'écart en kcal/jour et en %, et la mention « Déficit calorique », « Surplus calorique » ou « Équilibre calorique ». L'encadré change à chaque frappe.
7. Les alertes de cohérence, quand elles s'appliquent. Elles informent et ne bloquent pas.
8. La phrase : « L'objectif calorique validé par le praticien sera utilisé par REMI pour personnaliser les recettes et leurs portions. »
9. Le lien « Voir le détail du calcul ».
10. Le bouton « Valider ». Le formulaire n'a plus de bouton « Annuler ».

Le formulaire perd : la liste « Saisie de l'objectif calorique », le champ « Différence (kcal/jour) », son texte d'aide, la phrase qui reprend l'estimation et l'objectif, et les deux paragraphes « REMI n'applique aucune restriction calorique… » et « Pour corriger le niveau d'activité… ». Aucun bouton « Réinitialiser à l'estimation ».

Après « Valider », le formulaire se ferme. La rubrique affiche « Objectif calorique validé : 1 700 kcal/jour », garde les besoins estimés comme référence, et affiche une confirmation de l'enregistrement. « Modifier » reste disponible.

Quand une donnée du patient change, REMI recalcule les besoins estimés et ne change pas l'objectif validé. La rubrique dit alors qu'une réévaluation de l'objectif calorique peut être nécessaire.

L'objectif validé est la valeur de référence du moteur. Le protocole résolu (REM-212, niveau 3) lit déjà la valeur validée, jamais l'estimation. Ce run garde ce comportement et le prouve par un test.

## Acceptance criteria

- [ ] Le formulaire montre les dix éléments dans l'ordre de « Proposed change », et les deux listes sont côte à côte sur un écran large. (verify: operator)
- [ ] Le formulaire ne montre plus « Saisie de l'objectif calorique », « Différence (kcal/jour) », le texte « Par exemple −300 ou +200… », les deux paragraphes supprimés, ni le bouton « Annuler ». (verify: operator)
- [ ] Sans objectif validé, le champ s'ouvre avec les besoins estimés arrondis. Avec un objectif validé, le champ s'ouvre avec cet objectif. (verify: CI)
- [ ] Avec des besoins de 1 778 kcal/jour et un objectif tapé de 1 700, l'encadré affiche « −78 kcal/jour (−4,4 %) » et « Déficit calorique ». Un écart au-dessus de +2 % affiche « Surplus calorique ». Un écart de −2 % à +2 % (bornes comprises) affiche « Équilibre calorique » (Q2). (verify: CI)
- [ ] L'objectif « Perte de poids » avec un surplus affiche une alerte. L'objectif « Prise de poids » avec un déficit affiche une alerte. L'objectif « Prise de masse musculaire » avec un déficit n'affiche pas cette alerte (Q3). Un déficit de plus de 20 % sous les besoins estimés affiche une alerte de vigilance (Q1). Aucune alerte ne change la valeur tapée ni ne bloque « Valider ». (verify: CI)
- [ ] Un champ vide, 0, une valeur négative ou un texte non numérique empêche la validation, avec un message en français sous le champ. (verify: CI)
- [ ] Après « Valider », le formulaire se ferme, la rubrique affiche « Objectif calorique validé : <valeur> kcal/jour » et une confirmation de l'enregistrement. (verify: operator)
- [ ] Après une modification du poids ou de l'activité, les besoins estimés changent, l'objectif validé ne change pas, et la rubrique dit qu'une réévaluation de l'objectif calorique peut être nécessaire. (verify: operator)
- [ ] Le protocole résolu donne l'objectif validé comme énergie, et jamais les besoins estimés. (verify: CI)

## Out of scope

- Le code de la génération des recettes et la répartition des macronutriments : REM-110 et les tickets de la génération lisent la valeur du protocole résolu.
- Un changement du schéma de la base. Les objectifs déjà validés par une différence restent lisibles.
- Le formulaire des protéines. Il garde son bouton « Annuler ».
- Les bornes de plausibilité actuelles (500 à 6 000 kcal/jour) ne changent pas.
- Le marquage « estimation à revalider » (story 21, REM-79) ne change pas.

## Open questions

- Réponses de Jamie (2026-12-01, dans le chat) : Q1 plus de 20 % ; Q2 de −2 % à +2 % ; Q3 seulement « Prise de poids ». Morgane confirme le seuil de Q1 plus tard : c'est une constante, facile à changer.
- Le ticket remplace une règle de REM-52 : « l'estimation n'est jamais proposée comme objectif ». Le préremplissage avec l'estimation suit le ticket de Morgane. L'objectif reste celui que le praticien valide.
- L'écart en % se calcule sur les besoins estimés arrondis au kcal, avec une décimale.
