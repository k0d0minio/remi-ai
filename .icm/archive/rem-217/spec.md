# Spec: Espace praticien – Se connecter et travailler dans l'application

- ticket: REM-217
- requests: none
- touches: packages/practice/, apps/web/app/[locale]/praticien/, apps/web/app/[locale]/(app)/(practitioner)/, apps/web/lib/, apps/web/proxy.ts, apps/admin/app/(admin)/, apps/admin/components/, apps/admin/lib/, apps/admin/lib/operators/actions.ts, turbo.json, pnpm-workspace.yaml
- complexity: complex

## Problem

Un praticien ne peut pas se connecter à l'application (uat-app.remiai.be). Son espace et ses
outils sont seulement dans la console d'administration, réservée à l'équipe REMI. Une erreur
de sécurité ou de chargement dans la console pourrait montrer au praticien des données ou
des contrôles de l'équipe.

## Proposed change

- L'application reçoit l'espace praticien de la console, sous `/fr/praticien` : l'accueil,
  la liste de ses patients, le dossier d'un patient, la création d'un patient, la
  consultation, son compte et les recettes (Q1 : Jamie, 2026-11-30). Le même fonctionnement
  et les mêmes règles d'accès.
- Un praticien se connecte sur l'application avec son compte praticien existant, dans le même
  formulaire que le patient (Q2 : Jamie, 2026-11-30). L'application reconnaît un compte
  praticien par son e-mail et son mot de passe, et l'envoie sur ses patients. Un patient
  arrive sur son espace, comme aujourd'hui.
- Une adresse e-mail est celle d'un seul type de compte (Jamie, 2026-11-30) : un patient, ou un
  compte de la console. La console refuse d'inviter l'adresse d'un patient. Un dossier patient
  refuse l'adresse d'un compte de la console.
- La page de connexion parle aussi aux praticiens (Jamie, 2026-11-30), sur un ton neutre.
- Une invitation de rôle praticien, envoyée depuis Équipe dans la console, ouvre un lien sur
  l'application. Le praticien y choisit son mot de passe et arrive connecté sur ses patients.
  Une invitation admin reste sur la console. Le lien à copier reste là quand l'e-mail n'est
  pas configuré.
- Un compte admin qui se connecte sur l'application voit seulement ses propres patients, comme
  un praticien. Il n'a aucun contrôle d'équipe et aucune ouverture admin d'un dossier.
- La console ne change pas pour l'utilisateur : un praticien peut encore s'y connecter.
- Choix technique : le code de l'espace praticien quitte `apps/admin` et va dans un nouveau
  paquet partagé, `packages/practice` (`@remi/practice`). Les deux applications l'utilisent.
  Copier un composant d'une application à l'autre est interdit (`CONVENTIONS.md`). Chaque
  application donne au paquet sa session, ses adresses et son journal.
- Les pages de démonstration `(app)/(practitioner)` de l'application (données fictives) sont
  supprimées.

## Acceptance criteria

- [ ] Un praticien existant se connecte sur l'application et voit uniquement ses patients. (verify: agent)
- [ ] Il fait sur l'application tout ce qu'il fait aujourd'hui dans la console : créer un patient, ouvrir et modifier un dossier, faire une consultation, modifier son compte, voir et modifier les recettes. (verify: operator)
- [ ] Un praticien ne peut jamais ouvrir le dossier d'un patient d'un autre praticien sur l'application : le dossier se lit comme absent. (verify: agent)
- [ ] Un compte admin ne voit pas de contrôle d'équipe sur l'application. (verify: agent)
- [ ] Un nouveau praticien invité accepte l'invitation sur l'application et y arrive connecté. (verify: agent)
- [ ] Un patient voit toujours son espace patient, sans changement. (verify: agent)
- [ ] La console refuse d'inviter l'adresse e-mail d'un patient, et un dossier patient refuse l'adresse d'un compte de la console. (verify: CI)
- [ ] La page de connexion a une phrase pour les praticiens. (verify: agent)
- [ ] Aucune page de données fictives praticien n'est accessible sur l'application. (verify: agent)
- [ ] La console garde les mêmes écrans pour un admin et pour un praticien. (verify: operator)
- [ ] La CI est verte : typecheck, lint, tests et build des quatre applications. (verify: CI)

## Out of scope

- Retirer l'accès praticien à la console (un ticket séparé, décision de Jamie du 2026-11-30 : « No, copy only »).
- Les pages de l'équipe : Équipe, Modèles d'IA, Liste d'attente (prospects), le journal complet d'un admin, l'ouverture admin d'un dossier avec motif, la retenue de conservation (admin).
- Aliments, Parts des repas, Connaissances et le journal du praticien restent dans la console (Q1).
- Un nouveau design de l'espace praticien. Les écrans sont ceux de la console.
- Une nouvelle variable d'environnement : la console lit déjà `NEXT_PUBLIC_APP_URL` pour les liens vers l'application.

## Open questions

- none
