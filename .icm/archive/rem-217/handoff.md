# Handoff rem-217

## Next action

Jamie teste la preview de l'application, coche Ready to merge, puis dit `release REM-217`.
Avant le test sur UAT : les cases de `.icm/setup/app-operator-session.md`.

## Decisions after the spec approval

- Jamie, 2026-11-30 : « patient emails belong to patients and console emails belong to console emails and practitioner emails belong go practitioners ». Le service refuse l'adresse de l'autre type de compte (invitation, dossier patient).
- Jamie, 2026-11-30 : « talk to practitioners aswell ». La page de connexion a une phrase pour les praticiens.
- Le corps de la pull request n'est pas réécrit (`--refresh-body` décocherait Spec approved). La spec du dossier du run a les deux décisions.

## Acceptance criteria

- CI vert à 6ea608e (verify: CI) : fait.
- Preview, sans connexion (verify: agent) : `/fr/praticien/patients` renvoie vers `/fr/connexion` ; une invitation invalide affiche « Ce lien ne fonctionne pas » sous « Espace praticien » ; l'ancienne page fictive `/fr/clients` répond 404 ; la console renvoie toujours vers `/sign-in`.
- Non vérifié par l'agent : tout ce qui demande une connexion (praticien, admin, patient, invitation acceptée). L'agent n'a pas de compte de test qu'il peut utiliser. À vérifier par Jamie sur la preview.

## How to test

Sur la preview de l'application, connecte-toi avec un compte praticien dans le formulaire de connexion habituel : tu arrives sur « Patients » et tu vois seulement tes patients.
Ouvre un dossier, fais une consultation, crée un patient et une recette : tout fonctionne comme dans la console.
Dans la console, invite un praticien depuis Équipe : le lien s'ouvre sur l'application, le praticien choisit son mot de passe et arrive sur ses patients.

## Blockers

- UAT de l'application : `AUTH_SECRET` (uat), `BLOB_READ_WRITE_TOKEN` (preview, uat), `RESEND_API_KEY` et `EMAIL_FROM` manquent sur le projet `app` (`.icm/setup/app-operator-session.md`). La preview a `AUTH_SECRET`.

## Do not touch

- none
