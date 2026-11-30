# Spec: Espace praticien – Remplir le questionnaire du patient avec la barre de progression

- ticket: REM-218
- requests: none
- touches: apps/web/app/[locale]/questionnaire/, apps/web/lib/questionnaire/, apps/web/lib/content/, apps/web/app/[locale]/praticien/(espace)/patients/[id]/, apps/admin/app/(admin)/patients/[id]/, packages/practice/src/questionnaire/, packages/practice/src/pages/patients/, packages/practice/src/components/patients/profile-summary.tsx, packages/practice/src/lib/patients/, packages/ui/src/components/
- complexity: complex

## Problem

Dans le dossier d'un patient, le praticien remplit le questionnaire dans des sections groupées. Le patient remplit le même questionnaire étape par étape, avec une barre de progression (REM-156). Le praticien n'a pas cette aide.

## Proposed change

Dans le dossier d'un patient, « Modifier » ouvre le questionnaire par étapes : la même barre de progression, le même « Étape X sur N », les mêmes étapes et les mêmes questions que le patient. Chaque réponse est enregistrée dès qu'elle change, comme chez le patient. Le praticien va directement à une étape et revient au dossier à tout moment.

Le code du parcours existe une seule fois. Il quitte `apps/web` pour `@remi/practice` (dossier `src/questionnaire/`), sans import du host : chaque app lui donne ses actions d'enregistrement et ses textes. La partie visuelle sans métier (en-tête d'étape, barre, boutons « Retour » et « Continuer ») va dans `@remi/ui`. Les actions du praticien vérifient l'accès au dossier, comme aujourd'hui. Les champs du formulaire groupé qui ne sont pas des questions du patient restent dans ce formulaire.

Le parcours s'ouvre sur une page à part du dossier (`/patients/<id>/questionnaire`), avec un lien de retour au dossier (Q2). Après la dernière étape, le praticien voit le même écran de fin que le patient : les réponses obligatoires qui manquent, et un bouton vers le dossier (Q3). REM-219 (« Nouveau patient » par étapes) peut réutiliser l'en-tête d'étape de `@remi/ui`.

## Acceptance criteria

- [ ] Dans le dossier d'un patient, le praticien remplit le questionnaire étape par étape, avec la même barre de progression que le patient, dans les deux apps (console et `/fr/praticien`). (verify: agent)
- [ ] Les étapes et les questions sont les mêmes que celles du patient, sauf les étapes que le patient seul remplit, comme le consentement génétique (Q1). (verify: agent)
- [ ] Une réponse enregistrée par le praticien apparaît chez le patient au prochain chargement, et inversement. (verify: operator)
- [ ] Le praticien va directement à une étape. Il quitte le parcours à tout moment, et ses réponses restent enregistrées. (verify: agent)
- [ ] Le questionnaire du patient garde le même aspect et le même comportement qu'avant. (verify: agent)
- [ ] Aucun composant n'est copié entre les apps. (verify: CI)

## Out of scope

- « Nouveau patient » par étapes : REM-219.
- Une mise à jour en direct quand l'autre personne remplit le questionnaire en même temps.
- Un changement des questions, des étapes ou des règles des réponses obligatoires.

## Decisions

Jamie, 2026-11-30, dans le chat :
- Q1 : non, le praticien voit seulement les étapes qu'il peut remplir aujourd'hui.
- Q2 : une page à part, avec un lien de retour au dossier.
- Q3 : le même écran de fin que le patient, avec un bouton vers le dossier.
- Le parcours vit dans `@remi/practice` (`src/questionnaire/`). Chaque app donne ses actions d'enregistrement et ses textes : oui.
- L'en-tête d'étape va dans `@remi/ui`, pour REM-219 aussi : oui.
- « Modifier » ouvre le parcours. Les champs qui ne sont pas des questions du patient restent dans le formulaire groupé : oui.

## Open questions

- none
