# Handoff rem-217

## Next action

Jamie teste la preview de l'application, coche Ready to merge, puis dit `release REM-217`.
Avant le test sur UAT : les cases de `.icm/setup/app-operator-session.md`.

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
