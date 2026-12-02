# Spec: REMI prépare sept jours de recettes conformes au protocole validé et au contrôle

- ticket: REM-91
- requests: none
- touches: packages/services/src/server/remi/recipes/, packages/services/src/server/index.ts, packages/services/src/db/services/generated-recipes/, packages/agent/flows/generation/, packages/agent/REMI.md, apps/web/app/api/cron/recipe-plan/, apps/web/vercel.json, apps/web/app/[locale]/(patient)/recettes/, apps/web/components/patient-recipes/
- complexity: complex

## Problem

Le patient attend des recettes adaptées au protocole, sans devoir vérifier les contraintes. Aujourd'hui, REMI fait une recette seulement quand le patient la demande, pour le prochain repas (REM-198). Rien ne prépare la semaine. Morgane attribue les recettes à la main.

## Proposed change

Pour un patient dont le dossier est « Accompagnement actif », REMI garde sept jours de recettes d'avance : aujourd'hui et les six jours suivants, dans le fuseau Europe/Brussels.

1. **Le plan.** Pour chaque jour et chaque repas activé du protocole résolu (REM-212), REMI fait une recette avec le flux `generation` de REM-198 : liste permise du jour (REM-196), canevas, choix par le modèle, assemblage (REM-194), rédaction, contrôle (REM-195). Un repas désactivé ou jeûné ne reçoit rien. La collation reçoit une recette seulement quand elle est activée.
2. **Le canevas.** Le code choisit un canevas du repas et du niveau du patient (REM-199). Il évite un canevas déjà pris dans la semaine. Le titre d'une recette ne se répète pas sur la semaine ni sur les deux semaines d'avant : un titre en double compte comme un refus du contrôle.
3. **Les objectifs.** Chaque repas reçoit sa part des objectifs du jour (REM-197). L'objectif calorique est la valeur validée (REM-211), jamais l'estimation. Quand la journée est complète, le contrôle de la journée lit les protéines et l'énergie (Q3).
4. **La saison et les marques.** Un aliment hors saison en Belgique pour le mois n'est pas l'ingrédient principal. Les aliments « À favoriser » et « À limiter » portent leur marque dans le choix (Q4). Le journal compte chaque marque par semaine.
5. **Le rythme.** Une tâche planifiée remplit les trous des sept jours de chaque patient actif (Q2). Elle démarre aussi à l'activation. Une recette qui échoue est réessayée au passage suivant (Q1).
6. **La nouvelle version.** Quand une nouvelle version du protocole est validée, les recettes des jours après aujourd'hui sont supprimées et refaites. Aujourd'hui et les jours passés ne changent pas.

Le rôle de modèle est `fast`. Chaque appel est une ligne dans `ai_generations` et une ligne du journal (REM-212). Aucune recette de secours n'est faite. Le jour venu, un repas sans recette affiche « Désolé pour ce désagrément. Réessaie dans un petit moment. ».

## Acceptance criteria

- [ ] Après un passage de la tâche, un patient actif a une recette pour chaque repas activé des sept jours, ou une trace d'échec dans le journal pour ce repas. (verify: CI)
- [ ] Un patient dont le dossier n'est pas « Accompagnement actif » ne reçoit aucune recette. (verify: CI)
- [ ] Aucune recette enregistrée ne contient un ingrédient en éviction totale, un allergène déclaré ou une intolérance déclarée : seule une recette que le contrôle confirme est enregistrée. (verify: CI)
- [ ] Un repas désactivé et un repas jeûné ne reçoivent aucune recette. La collation reçoit une recette seulement quand elle est activée. (verify: CI)
- [ ] Chaque repas reçoit sa part des objectifs du jour, calculée depuis l'objectif calorique validé. (verify: CI)
- [ ] Sur une journée complète, le contrôle de la journée lit les protéines et l'énergie à 10 % près, et suit Q3 quand la journée ne tient pas. (verify: CI)
- [ ] Aucun titre de recette ne se répète dans la semaine, ni par rapport aux deux semaines précédentes, pour le même patient. (verify: CI)
- [ ] Un aliment hors saison en Belgique pour le mois n'est jamais l'ingrédient principal. (verify: CI)
- [ ] Aucune recette ne dépasse le niveau en cuisine du patient. (verify: CI)
- [ ] Le journal donne, par patient et par semaine, le nombre d'aliments « À favoriser » et « À limiter » utilisés. (verify: CI)
- [ ] Une nouvelle version validée du protocole refait les jours après aujourd'hui au plus tard au passage suivant de la tâche. Les recettes d'aujourd'hui et des jours passés ne changent pas. (verify: CI)
- [ ] Chaque recette enregistrée nomme le canevas dont elle est partie. (verify: CI)
- [ ] Chaque appel au modèle est une ligne dans `ai_generations` et une ligne du journal. (verify: CI)
- [ ] La route de la tâche refuse un appel sans le secret de la tâche planifiée. (verify: CI)
- [ ] Sur l'environnement de test, un patient fictif actif a sept jours de recettes après un appel de la tâche. (verify: operator)

## Out of scope

- L'écran du jour (REM-92). La justification (REM-93). Les photos. Les variantes et les favoris.
- La répartition des macronutriments dans la génération (REM-110) : elle attend REM-109.
- Une recette de secours sans modèle.
- Le changement de rôle de modèle : tout reste sur `fast` pendant la période de test.
- La nouvelle application immédiate d'une allergie ou d'une intolérance déclarée après coup (REM-80).

## Open questions

- Q1 à Q5 sont dans le corps de la pull request. Chaque défaut est écrit ci-dessus.
- La tâche planifiée utilise la variable `CRON_SECRET` que Vercel envoie déjà à la route `inactive-accounts`. Aucune variable nouvelle.
- Une tâche chaque heure demande un plan Vercel Pro pour le projet `app`. Si le plan ne le permet pas, la tâche tourne une fois par jour et la validation lance le remplissage directement.
