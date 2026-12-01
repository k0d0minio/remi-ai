# Spec: REMI connaît, pour un patient et un jour, les aliments qu'il peut utiliser

- ticket: REM-196
- requests: none
- touches: packages/agent/flows/generation/01-aliments-permis/, packages/services/src/server/remi/foods/, packages/services/src/shared/food-seasons.ts, packages/services/src/index.ts, apps/admin/app/(admin)/patients/[id]/
- complexity: standard

## Problem

Aujourd'hui le modèle propose un aliment, puis le contrôle de compatibilité le refuse. Il faut
l'inverse : retirer d'abord ce que le patient ne peut pas manger. Sans cette liste, la génération
des recettes (vague 2 et 3 du moteur, `.icm/docs/design/moteur-nutritionnel.md` §5.4) n'a pas de
base sûre.

## Proposed change

L'étape `generation/01-aliments-permis` (nature `code`) donne, pour un patient et une date, sa
liste d'aliments permis :

- Elle part des aliments CIQUAL confirmés et « cuisinables » de la page Aliments.
- Elle lit le protocole résolu (REM-212) pour le patient et la date, jamais les données du
  patient en base directement.
- Elle garde un aliment seulement si le contrôle de compatibilité (REM-57) le déclare
  `compatible` pour ce patient et ce jour. Un aliment `incompatible` ou `uncertain` est retiré,
  avec la raison du contrôle. La liste ne peut donc pas contredire le contrôle.
- Elle marque chaque aliment permis : « à favoriser » et « à limiter » (avec le niveau) du
  protocole validé, « de saison » pour le mois (calendrier fixe des fruits et légumes de saison en Belgique, dans le code, avec sa source : Q2), et « repère belge » là où le protocole ne
  dit rien (poisson, légumineuses, céréales complètes à favoriser ; viande rouge et viande
  transformée à limiter). Le repère belge est une préférence souple : il ne retire rien.
- Les conserves sans sel ajouté, les légumes surgelés nature et les aliments prédécoupés
  confirmés restent dans la liste. Aucune règle ne les retire.
- Un patient qui a une intolérance que le contrôle ne sait pas lire (pas de table d'aliments,
  D-33) n'a aucune liste. L'étape donne l'état « pas de liste » avec la raison. La suggestion
  d'aujourd'hui ne change pas.
- La lecture se fait dans le périmètre du patient ou du praticien (D-26, D-27).

Dans la console, le praticien ouvre la fiche d'un patient et lit la section « Aliments
permis » : les aliments permis avec leurs marques, et les aliments retirés avec la raison,
repliés par défaut. Une date se choisit, aujourd'hui par défaut (Q3).

Le contrat de l'étape est dans `@remi/agent`. Son code est dans `@remi/services`. Le test de
l'arbre vérifie que le contrat a son implémentation.

## Acceptance criteria

- [ ] Pour un jeu de patients de test (allergie, intolérance, régime, éviction avec période), aucun aliment de la liste n'est refusé par le contrôle de compatibilité pour le même patient et le même jour. (verify: CI)
- [ ] Une éviction que le praticien a terminée ne retire plus l'aliment. Une éviction dont la date de fin est passée retire encore l'aliment, et la console la montre « période finie, à terminer par le praticien » (Q1). (verify: CI)
- [ ] Une éviction dont la date de début est après le jour demandé ne retire pas l'aliment ce jour-là. (verify: CI)
- [ ] Les aliments « à favoriser » et « à limiter » du protocole validé sont marqués dans la liste. Un aliment à limiter porte son niveau. (verify: CI)
- [ ] Un repère belge ne marque un aliment que si le protocole ne dit rien sur cet aliment. (verify: CI)
- [ ] Un aliment de saison pour le mois du jour demandé porte la marque « de saison ». (verify: CI)
- [ ] Un patient dont une intolérance n'a pas de table d'aliments reçoit l'état « pas de liste » avec la raison, et aucun aliment. (verify: CI)
- [ ] Un aliment non confirmé ou non cuisinable n'est jamais dans la liste. (verify: CI)
- [ ] Le contrat `generation/01-aliments-permis` existe, de nature `code`, et le test de l'arbre le relie à son implémentation. (verify: CI)
- [ ] Le praticien ouvre la fiche d'un patient dans la console et lit sa liste d'aliments permis, avec les marques, pour la date choisie. (verify: agent)
- [ ] Un praticien qui n'a pas accès au patient ne lit pas sa liste. (verify: CI)

## Out of scope

- Le choix d'un aliment parmi la liste (REM-198).
- Le cadre du jour, le canevas et l'assemblage (REM-69, REM-193, REM-194).
- Un changement du contrôle de compatibilité (Q1).
- Un changement des types des valeurs CIQUAL (REM-235).
- Une écriture dans le journal `remi_stage_records` depuis la console : la console appelle la
  fonction pure, comme le récapitulatif d'activation. Le flux `generation` qui écrit le journal
  vient avec REM-91.
- Une nouvelle table ou une migration (Q2).

## Open questions

- Q1 à Q3 : réponses de Jamie dans le chat, 2026-12-01 (les options par défaut). Elles sont dans le corps de la pull request.
- Les repères belges viennent du Conseil Supérieur de la Santé (recommandations alimentaires
  pour la population belge adulte, 2019). La liste des aliments visés est une constante du
  code avec sa source.
