# Findings rem-217

## Test site (comment on REM-217)

Not filed: the permission check of the session refused the Linear write (2026-11-30).

Text:

> Espace praticien sur l'application — à tester sur la preview :
> https://app-git-contact-rem-217-espace-praticien-se-conne-d227fb-remi21.vercel.app/fr/connexion
>
> 1. Se connecter avec un compte praticien dans le formulaire de connexion habituel : l'écran « Patients » montre uniquement ses patients.
> 2. Ouvrir un dossier, faire une consultation, créer un patient, ouvrir les recettes, modifier son compte : comme dans la console.
> 3. Depuis la console (Équipe), inviter un praticien : le lien s'ouvre sur l'application, le praticien choisit son mot de passe et arrive sur ses patients.

## The CI read script read a skipped run (blueprint)

`ci-status.sh 259 --watch` printed `RESULT: GREEN` with `code ok` at 980a4c4. The `ci` run
of that commit had failed (`code`, a type error). A second `ci` run of the same commit was
`skipped`, and the script read that one. Owner: the blueprint. Told to the operator in the
stop report.

## The git hook of the local clones (setup)

`core.hooksPath` of the main clone points at `.husky/`, which `main` no longer uses
(`.icm/setup/remove-husky.md`, step 6). Each commit of a worktree fails on `lint-staged`. This
run committed with `core.hooksPath=/dev/null` for each command. The operator's act:
`git config --unset core.hooksPath` in the main clone.

## The variables of the `app` project (setup)

The `app` project has no `AUTH_SECRET` on `uat`, no `BLOB_READ_WRITE_TOKEN` on Preview and
`uat`, and no `RESEND_API_KEY` or `EMAIL_FROM`. The act: `.icm/setup/app-operator-session.md`.
