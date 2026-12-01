# Spec: La saisie du patient est relue : extraction, liaison aux aliments, « J'ai compris », termes inconnus

- ticket: REM-234
- requests: none
- touches: packages/agent/flows/saisie/, packages/agent/src/, packages/services/src/server/saisie/, packages/services/src/server/meals/suggest.ts, packages/services/src/ai/compatibility-lexicon.ts, packages/services/src/db/schema.ts, packages/services/src/db/migrations/, apps/web/lib/meals/, apps/web/components/patient-home/, apps/web/lib/content/fr.ts, apps/admin/app/
- complexity: complex

## Problem

Le texte libre du patient (un repas, un goût, un aliment) va au modèle sans étape de relecture.
Un aliment mal compris peut passer un contrôle d'éviction. REMI ne montre pas au patient ce
qu'il a compris. Un mot que REMI ne connaît pas n'a pas de traitement propre.

## Proposed change

Le patient écrit son repas comme aujourd'hui. Avant la suggestion, REMI affiche une ligne
« J'ai compris : croque-monsieur, salade verte ». Le patient confirme d'un geste, ou corrige un
aliment (Q2). Un mot que REMI ne relie à aucun aliment de sa base s'affiche « inconnu ». La
suggestion le traite comme non sûr et le dit. L'opérateur voit les mots inconnus (Q1).

Le flux `saisie` suit le §5.2 de `.icm/docs/design/moteur-nutritionnel.md`. Chaque étape est un
dossier de `packages/agent/flows/saisie/` avec son contrat. Le code des étapes `code` est dans
`packages/services/src/server/saisie/`.

| # | Étape | Nature | Rôle |
| --- | --- | --- | --- |
| 01 | `extraire` | model | du texte aux items : nom tel qu'écrit, quantité si écrite, plat ou aliment |
| 02 | `relier` | code | chaque item vers ses candidats : lexique de la porte (noms, synonymes belges), `food_records` confirmés, puis CIQUAL. Un plat composé vers sa ligne composite du lexique, avec les allergènes possibles de toutes ses variantes |
| 03 | `choisir` | model | pour chaque item ambigu, un candidat de sa liste ou « inconnu » |
| 04 | `verifier` | code | chaque identifiant est dans les candidats de son item. Un inconnu reste inconnu et part dans la liste à relire |
| 05 | `relire` | person | « J'ai compris : … ». Le patient confirme ou corrige |

Règles de construction :

- L'étape 02 ne fait aucun appel au modèle. Un item avec un seul candidat exact (après
  normalisation des accents, de la casse et du pluriel) est relié sans l'étape 03.
- L'étape 03 reçoit seulement les items ambigus et leurs candidats (identifiant et nom).
  Elle ne reçoit pas l'identité du patient.
- Une marque (« Nutella », « Boursin ») se relie à l'aliment générique que le lexique nomme. Une
  marque absente du lexique est inconnue.
- Une faute de frappe se relie par une distance d'édition bornée sur les noms du lexique. Une
  distance trop grande donne des candidats, jamais un lien direct.
- La sortie du flux est `NormalizedMeal` : les items reliés (identifiant, nom affiché, quantité
  écrite), les inconnus (le mot écrit). La suggestion (`meal`) lit cette sortie confirmée, et
  passe à la porte de compatibilité les noms reliés et les inconnus.
- Le journal des exécutions garde la sortie structurée de chaque étape, sans le texte du patient
  (§4 du design).

## Acceptance criteria

- [ ] Chaque aliment extrait est lié à un aliment de la base, ou marqué inconnu. (verify: CI)
- [ ] Le patient voit « J'ai compris : … » et peut corriger avant la suggestion. (verify: operator)
- [ ] Un terme inconnu n'est jamais considéré comme sûr par la porte de compatibilité. (verify: CI)
- [ ] Aucune image n'atteint un modèle. (verify: CI)
- [ ] Les tests couvrent les fautes de frappe, les marques et les plats composés. (verify: CI)
- [ ] Le flux `saisie` a cinq dossiers d'étape avec un contrat, et le test de l'arbre les accepte : chaque étape `model` est suivie d'une étape `code`. (verify: CI)
- [ ] Un identifiant que le modèle donne hors de la liste des candidats est refusé par l'étape `verifier`, et l'item devient inconnu. (verify: CI)
- [ ] Un plat composé (« croque-monsieur ») porte les allergènes possibles de toutes ses variantes à la porte. (verify: CI)
- [ ] Un patient allergique qui écrit un mot inconnu voit que cet aliment n'a pas pu être vérifié. (verify: operator)
- [ ] L'opérateur voit le mot inconnu, sa date et son nombre d'occurrences, sans le patient (Q1). (verify: operator)
- [ ] Aucune calorie et aucun gramme calculé ne sont montrés au patient. (verify: agent)
- [ ] Le texte de la page est en français (`fr-BE`) et suit la charte graphique. (verify: agent)

## Out of scope

- La suggestion sur tout le protocole (REM-213) et l'amélioration choisie dans la liste permise (REM-200).
- L'ajout d'un mot inconnu au lexique depuis la console : l'opérateur passe par un ticket.
- Le journal alimentaire du patient. Le flux sort `NormalizedMeal`, que ce journal lira plus tard.
- Une question de précision au patient (portion, préparation) avant « J'ai compris ».
- La saisie par photo ou par la voix.
- Le contenu du lexique : il reste une dette de REM-57, que Morgane n'a pas validée.

## Open questions

- Réponses de Jamie dans le chat, 2026-12-01 :
  - Q1 : une liste à relire dans la console, pour l'opérateur. Une nouvelle table garde le mot, la date et le nombre d'occurrences, jamais le patient.
  - Q2 : les deux. Toucher un aliment montre au plus trois autres propositions et « Retirer ». Le lien « Modifier mon texte » rouvre le champ.
  - Q3 : oui, les quantités telles que le patient les a écrites. Aucune calorie et aucun gramme calculé.
