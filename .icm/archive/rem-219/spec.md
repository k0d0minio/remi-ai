# Spec: Espace praticien – Créer un patient étape par étape

- ticket: REM-219
- requests: none
- touches: packages/practice/src/pages/patients/new.tsx, packages/practice/src/components/patients/ (un nouveau composant de création par étapes), packages/practice/src/lib/patients/
- complexity: standard

## Problem

« Nouveau patient » est un long formulaire sur une seule page. Il est long à remplir entre deux consultations, surtout sur téléphone.

## Proposed change

« Nouveau patient » devient un parcours par étapes, avec une barre de progression et « Étape X sur N ». Par défaut (Q1) : Identité, Contact, Profil.

- « Continuer » valide les champs de l'étape. Une erreur s'affiche sous le champ, et l'étape ne change pas.
- « Retour » revient à l'étape précédente. Les réponses déjà saisies restent.
- La dernière étape porte « Créer le dossier ». Le dossier est créé à ce moment seulement, avec les règles d'aujourd'hui. Puis la page ouvre le nouveau dossier, comme aujourd'hui.
- Un refus du serveur (adresse e-mail déjà sur un dossier, adresse d'un compte de la console, champ requis absent) ramène à l'étape du champ en cause. Le message et le lien « Ouvrir ce dossier » restent ceux d'aujourd'hui. Les réponses restent.
- La même page sert la console et l'application, sous `/fr/praticien/patients/nouveau`.
- La barre est le composant `Progress` de `@remi/ui`, celui du questionnaire patient. Aucun composant n'est copié d'une application à l'autre.
- La modification d'un dossier existant garde le formulaire sur une page.

## Acceptance criteria

- [ ] « Nouveau patient » montre une étape à la fois, avec une barre de progression et « Étape X sur N ». (verify: agent)
- [ ] « Continuer » avec un champ requis vide ou invalide de l'étape affiche l'erreur sur ce champ et reste sur l'étape. (verify: agent)
- [ ] « Retour » revient à l'étape précédente, et les réponses saisies restent. (verify: agent)
- [ ] Aucun dossier n'est créé avant « Créer le dossier » à la dernière étape. (verify: agent)
- [ ] Une adresse e-mail déjà sur un de vos dossiers est refusée à la création, avec le lien « Ouvrir ce dossier ». (verify: agent)
- [ ] Une adresse e-mail d'un compte de la console est refusée à la création. (verify: agent)
- [ ] Après un refus, l'étape du champ en cause s'affiche, et les réponses saisies restent. (verify: agent)
- [ ] Sur un écran de 375 px de large, chaque étape tient sur un écran, sans défilement horizontal, dans la console et dans l'application. (verify: agent)
- [ ] La modification d'un dossier existant reste un formulaire sur une page. (verify: agent)
- [ ] Les textes ajoutés sont en français. (verify: agent)
- [ ] Le `ci` du dernier commit est vert. (verify: CI)

## Out of scope

- Le formulaire de modification d'un dossier existant.
- Les règles de création côté serveur : elles ne changent pas.
- Le questionnaire que le praticien remplit sur un dossier (REM-218).
- Un brouillon gardé entre deux visites : quitter la page perd les réponses, comme aujourd'hui.

## Open questions

- REM-218 construit en parallèle un parcours par étapes du questionnaire, dans le même paquet. Si les deux ont besoin du même en-tête d'étape (barre et « Étape X sur N »), il vit une seule fois dans `packages/practice`. Le deuxième à fusionner le réutilise.
