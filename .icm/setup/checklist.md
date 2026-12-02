# Setup checklist of remi-ai

The blueprint wrote this list for the answers of this repo (1.0.0-rc36), from
`.icm/_system/setup/items.json`. It has only the items that apply to this repo.

- (S): a session does it. (J): the operator does it, in a service or with a secret value.
  (B): BAXTER does it, with its data or its tools.

`.icm/_system/scripts/setup.sh` checks each item that it can, and prints the fix of each gap
(`.icm/_system/features/setup.md`). A session ticks the box of an item (S) that has no check,
when it is done. A session does not tick a box of (J) or (B).

J, 2026-11-27: "i don't want to have to do this manually". A session ticks a box of (J) or
(B) when it checked the act, or on J's word. The note under the item says which.

## Render the blueprint

- [x] (S) Run `bin/update-repo.sh <repo>` of the blueprint on a clean tree at `origin/main`. The script does not commit. `render.update`
- [x] (S) Read `.icm/project.json`. The update adds each missing key and keeps each value. Write each empty value that this repo needs. `render.project-json`
- [x] (S) Write `.icm/environments.md`: one row for each environment (the address, the Vercel project, the database, what moves it). `render.environments`
- [x] (S) Write `.icm/project-rules.md`: the stack, the names, the code conventions. When the script `dev` is not the correct command, add `- dev server: <command with {port}>`. `render.project-rules`
- [x] (S) `CLAUDE.md` imports `.icm/_system/ROUTER.md` and routes the files of this repo. `render.claude-md`

## GitHub

- [ ] (J) A ruleset on `main` makes these checks necessary: `secrets`, `workflows`, `icm-check` and `code`. (`github-checks.md`) `gh.ruleset`
  J, 2026-11-27: none. No ruleset on `main`.
- [x] (S) No workflow calls `legible-consulting/.github`. `gh.legacy`
- [ ] (J) Code security: Dependabot alerts on, and Dependabot security updates on. (`dependabot-security.md`) `gh.dependabot`
      J, 2026-11-27: no. Dependabot stays off.
- [x] (J) The Actions secret `VERCEL_TOKEN` and the Actions variable `VERCEL_TEAM`. (`actions-promote.md`) `gh.vercel-token`
- [x] (J) The same token in the keyring of BAXTER, key `vercel_token`, account = the team (step 4). (`actions-promote.md`) `gh.keyring-token`
- [x] (J) Settings, Actions, General: "Allow GitHub Actions to create and approve pull requests" is on. (`actions-promote.md`) `gh.pr-permission`

## Vercel and UAT

- [x] (J or B) The Vercel project is linked to this repo. The custom environment `uat` follows `main`, with the domain `uat.<domain>` and its DNS record. (`vercel-uat.md`) `uat.project`
- [x] (J or B) "Auto-assign Custom Production Domains" is off. `promote.sh status` prints no `SETUP:` line. (`vercel-uat.md`) `uat.auto-assign`
  `app` and `admin`: off. `marketing`: on, because it follows `main` (D-37). `promote.sh status` prints its `SETUP:` line.
- [x] (J) Each variable of the app is on `uat`, with sandbox keys only. `uat.variables`
  J, 2026-11-27: the UAT variables use sandbox keys only.
- [x] (J) A merge to `main` opens or updates the release pull request. `uat.release-pr`
  The release pull request #152 changed after the merge of #251 (2026-11-27).

## Database

- [x] (S) `package.json` has `"vercel-build": "bash .icm/_system/scripts/db.sh build"`: the Vercel build migrates first. (`databases.md`) `db.vercel-build`
- [x] (J) The databases, Neon Auth of the preview branch, the integration setting off, and the two strings on each Vercel environment (`databases.md`, steps 1 to 4). (`databases.md`) `db.neon`
- [x] (J) The Actions secrets of the reset and the promotion (`databases.md`, step 5). (`databases.md`) `db.secrets`

## Request button

- [x] (S) The root layout has `<RequestButton />` after `{children}`. The form has the language of `.icm/project.json`. (`request-button.md`) `rb.layout`
- [x] (S) The route `app/api/baxter-request/route.ts` (or below `src/`) exports `POST` again. (`request-button.md`) `rb.route`
- [x] (S) Optional `user`. The Content-Security-Policy permits a POST to the same origin. TypeScript and ESLint accept `.icm/_system/request-button/`. On a local dev server the button shows, and an empty POST to the route gets 400. (`request-button.md`) `rb.config`
- [x] (J) Vercel `uat`: `BAXTER_REQUEST_ENV` = `uat` (not on production), and `BAXTER_REQUEST_LINEAR_API_KEY`. The label `requests.linear_label` exists in the team `REM`. (`request-button.md`) `rb.env`
  J, 2026-11-27: pushed both names to Vercel `app` and `admin`, `uat`. The label `source/client` exists in REM. The next UAT build reads them.

## Checktest

- [x] (S) The seed script `seed:test-roles` of the contract in `checktest-accounts.md`. (`checktest-accounts.md`) `ct.seed`
- [x] (B) The test passwords are in the data of BAXTER, never in this repo. Storyboards exist for this repo. (`checktest-accounts.md`) `ct.baxter`
  Session, 2026-12-02 (J's word: "make sure this works"): the storyboard `.icm/local/checktest/connexion.json` passes the parser of BAXTER. It signs in with no account. No password is in this repo.
- [x] (J) After the checktest signs up the admin account on UAT, run the seed one time. The UAT database address comes from the keyring of BAXTER for that one command. Never write it in a file. (`checktest-accounts.md`) `ct.seed-run`
  J, 2026-11-27: the seed gave `admin` to `test+remi-ai-admin@jamienisbet.com` on UAT (exit 0).

## Linear

- [x] (B) The org `remi-ai` is in the keyring of BAXTER. `li.org`
- [x] (S) `linear.writes` of `.icm/project.json` is `session`. `li.writes`
- [x] (S) `linear.states` of `.icm/project.json`: the state names of the team `REM`. An empty name: no state move at that event. `li.states`
  J, 2026-11-27: "Use the live names". The names are the states of REM on that date.

## Close

- [x] (S) CI is green on the setup pull request, and the Vercel preview builds. `close.ci`
  CI green and the four Vercel previews built on #252 at 6c55221 (2026-11-27).
- [ ] (J) Tick each box of the other files of `.icm/setup/` when its act is done. `close.acts`
