# Spec: Moteur nutritionnel commun – Protocole validé complet, hiérarchie des priorités et contrôle avant affichage

- ticket: REM-212
- requests: none
- touches: packages/agent/src/contract.ts, packages/agent/REMI.md, packages/agent/flows/meal/, packages/agent/flows/protocole/, packages/services/src/server/agent/runner.ts, packages/services/src/server/remi/protocol/, packages/services/src/server/meals/suggest.ts, packages/services/src/db/schema.ts, packages/services/src/db/migrations/, packages/services/src/ai/index.ts, apps/admin/app/(admin)/diagnostic/, .icm/docs/RETENTION.md, .icm/docs/design/moteur-nutritionnel.md, .icm/docs/research/flux-alimentaire-patient.md
- complexity: complex

## Problem

REMI doit prendre en compte l'intégralité du protocole validé par le praticien, et pas seulement
les évictions, les recommandations et les objectifs. Aujourd'hui, chaque lecteur lit le protocole
à sa façon : la suggestion construit son propre contexte, et quatre tickets (REM-56, REM-63,
REM-80, REM-110) proposent chacun une fonction de lecture différente. Personne ne peut voir,
après coup, quels paramètres une suggestion a reçus ni quelles règles ont joué. Les
contradictions du protocole ne sont pas détectées avant l'activation.

## Proposed change

Un seul moteur, commun à la suggestion et aux recettes, organisé comme le cerveau de REMI :
chaque étape est un dossier avec un contrat. Le design complet est
`.icm/docs/design/moteur-nutritionnel.md`. La recherche est
`.icm/docs/research/flux-alimentaire-patient.md`.

Ce run construit la vague 0 du design :

1. **Le protocole résolu.** Une seule fonction donne, pour un patient et une date, le protocole
   validé complet en cinq niveaux (sécurité, cadre, paramètres, optimisation, préférences) et
   les éléments transversaux. Elle lit la dernière version validée, et en direct les allergies,
   les intolérances et le régime du patient (D-30). L'énergie est l'objectif calorique validé,
   jamais l'estimation. Une valeur non validée, ou une répartition sans décision du praticien,
   est absente. Elle reprend le lecteur des directives (REM-56) et celui des objectifs (REM-63).
2. **Les contradictions.** Une fonction lit la copie de travail ou la version validée et rend la
   liste des contradictions du §6 du design, chacune bloquante ou signalée. Une contradiction
   bloquante apparaît dans le récapitulatif d'activation (REM-72). REMI ne change aucune valeur.
3. **Le contrat d'étape étendu.** Le contrat d'une étape dit aussi sa nature (code, modèle,
   personne), ses contrôles, son validateur et sa conduite en cas d'échec. Un contrat
   d'aujourd'hui reste valide.
4. **Le journal des exécutions.** Chaque exécution d'un flux et de chaque étape écrit une ligne :
   versions, empreinte des entrées, résultat de chaque contrôle, tentative, coût. Aucun prompt,
   aucune réponse brute et aucun texte libre du patient.
5. **La suggestion lit le protocole résolu.** Le flux `meal` reçoit le protocole résolu en
   entier. Son contrôle après génération devient une étape avec contrat. Le comportement
   nutritionnel de la suggestion (ce qu'elle fait de chaque paramètre) reste celui de REM-213.
6. **La vue de diagnostic.** Dans la console, pour l'opérateur seulement : une exécution, le
   protocole résolu reçu, chaque étape, chaque contrôle et sa raison.

## Acceptance criteria

- [ ] La fonction du protocole résolu rend les cinq niveaux et les éléments transversaux pour un patient dont la version est validée. Les tests couvrent chaque niveau. (verify: CI)
- [ ] Une allergie, une intolérance ou un régime modifié par le patient apparaît dans le protocole résolu suivant, sans nouvelle validation. Tout autre changement n'apparaît qu'après la validation de la version. (verify: CI)
- [ ] L'énergie du protocole résolu est l'objectif calorique validé. Sans objectif validé, le champ est vide et la contradiction « objectif calorique absent » est bloquante pour la génération. (verify: CI)
- [ ] Une ligne de répartition `required` ou `practitioner` sans décision est absente du protocole résolu. (verify: CI)
- [ ] Un terme présent à la fois dans « à favoriser » et dans « à limiter » est résolu en faveur de la limitation. Une éviction l'emporte sur les deux. Un terme non résolu est marqué inconnu. (verify: CI)
- [ ] Un test change chaque paramètre d'un protocole validé et montre que le texte envoyé à l'étape de suggestion change. Il ne suffit pas que la valeur soit enregistrée. (verify: CI)
- [ ] Les huit contradictions du §6 du design sont détectées. Les tests couvrent chacune. Une contradiction bloquante apparaît dans le récapitulatif d'activation. (verify: CI)
- [ ] Le récapitulatif d'activation d'un patient dont un aliment à favoriser est aussi en éviction affiche le blocage, sur la preview UAT. (verify: operator)
- [ ] Un contrat sans section Kind est lu comme une étape modèle. Le test de l'arbre refuse un flux où une étape modèle n'est pas suivie d'une étape code. (verify: CI)
- [ ] Chaque suggestion écrit une ligne de flux et une ligne par étape, avec la version du protocole, la version du prompt, le modèle et le résultat de chaque contrôle. Aucune ligne ne contient le texte du patient. (verify: CI)
- [ ] Une étape rejouée avec la même clé et la même empreinte réutilise la sortie enregistrée et n'appelle pas le modèle. (verify: CI)
- [ ] La migration crée les tables du journal. Elle passe sur la base Postgres jetable de la CI. (verify: CI)
- [ ] La suggestion d'un repas sur la preview UAT écrit son exécution, et la vue de diagnostic de la console l'affiche avec le protocole reçu et chaque contrôle. (verify: operator)
- [ ] Un utilisateur qui n'est pas opérateur ne peut pas ouvrir la vue de diagnostic. (verify: CI)
- [ ] La suggestion d'un repas sur la preview UAT garde son écran et ses deux boutons d'aujourd'hui. (verify: operator)

## Out of scope

- Le comportement nutritionnel de la suggestion pour chaque paramètre : REM-213.
- La saisie normalisée (extraction, liaison, « J'ai compris ») : un nouveau ticket (N1 du design).
- La génération des recettes et toutes ses étapes : REM-193 à REM-198, REM-91.
- Le choix de l'amélioration dans la liste permise : REM-200.
- Un changement de la porte de compatibilité (REM-57).
- L'écran de l'objectif calorique : REM-211.
- Tout changement dans Linear : la restructuration des tickets du §11 du design attend l'accord de Jamie.

## Open questions

- Les questions qui changent la construction sont dans `questions.md` et dans la pull request.
- La restructuration des tickets (§11 du design) est une proposition pour Jamie. Elle ne change pas ce run.
- La qualification MDR et les points RGPD du rapport (§6) sont des questions pour Jamie hors de ce run.
