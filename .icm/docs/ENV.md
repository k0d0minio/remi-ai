# Environment variables & secrets

The single catalogue of every environment variable this repo reads, so the setup is never trapped
in one person's head.

> **Names and purposes only — never values.** Real values live in **Vercel → Project → Settings →
> Environment Variables** (runtime) and **GitHub → Settings → Secrets and variables → Actions**
> (CI). Secrets are never committed. Adding a variable is the three-edit rule in
> [`/CONVENTIONS.md`](../CONVENTIONS.md) § "Environment variables" — a row here is one of the three.

## How to read the columns

- **Where set** — `Vercel` (app runtime), `Actions` (CI secret), `both`, `local` (a developer's
  own shell), or `repo` (checked in, so every clone and every agent session already has it).
- **Public?** — a `NEXT_PUBLIC_*` variable is in the browser bundle. Treat everything else as secret.

## Getting the values onto a machine

`pnpm env:pull` fans out to every app's own `env:pull` script, each of which runs
`vercel env pull .env.local` in its app folder. That is the only sanctioned way values reach a
developer's machine: they come from Vercel, they land in a gitignored `.env.local` per app, and
nothing is typed out by hand or passed around. It needs the Vercel CLI, authenticated and linked to
that app's project.

---

## App configuration

| Variable                            | Purpose                                                               | Where set | Public? |
| ----------------------------------- | --------------------------------------------------------------------- | --------- | ------- |
| `NODE_ENV`                          | `development` \| `test` \| `production`                               | toolchain | no      |
| `APP_URL`                           | Absolute base URL of the app doing the reading                        | Vercel    | no      |
| `NEXT_PUBLIC_APP_URL`               | Where `apps/web` answers                                              | Vercel    | yes     |
| `NEXT_PUBLIC_MARKETING_URL`         | Where `apps/marketing` answers                                        | Vercel    | yes     |
| `NEXT_PUBLIC_ADMIN_URL`             | Where `apps/admin` answers                                            | Vercel    | yes     |
| `NEXT_PUBLIC_DOCS_URL`              | Where `apps/docs` answers                                             | Vercel    | yes     |
| `VERCEL_GIT_COMMIT_REF`             | The git branch of a Vercel build. Set by Vercel                       | Vercel    | no      |
| `NEXT_PUBLIC_VERCEL_TARGET_ENV`     | `VERCEL_TARGET_ENV`, copied into the bundle by each `next.config`     | toolchain | yes     |
| `NEXT_PUBLIC_VERCEL_GIT_COMMIT_REF` | `VERCEL_GIT_COMMIT_REF`, copied into the bundle by each `next.config` | toolchain | yes     |
| `UNDER_CONSTRUCTION`                | `1`: `apps/marketing` shows its under-construction page on every page | Vercel    | no      |

Value per target: production takes the production address of each app, uat the uat address
(`https://uat-app.remiai.be`, `https://uat-admin.remiai.be`, `https://uat.remiai.be`; docs has no
uat, so uat takes its production address). Preview does not read them: see "The four origin
variables". The addresses live in `.icm/environments.md`.

`UNDER_CONSTRUCTION` is `1` on the production target of the **marketing** project only, until the
site opens. uat and preview leave it unset, so they show the full site. To open the site, delete
the variable and redeploy production.

`NODE_ENV` is the one row nobody sets: Next.js, Turborepo and the test runner set it themselves, and
it is listed here because it is in the zod schema and in `turbo.json` like every other variable, and
because `packages/services/src/shared/links.ts` reads it literally to decide between the dev ports
and the live domain. Never set it by hand.

### The four origin variables

`packages/services/src/shared/links.ts` is the one file that knows where each app answers, and every
cross-app link, canonical URL, sitemap entry, operator invitation and patient share link is built
from it. On a Vercel preview it answers the branch alias of the target project for the same git
branch: `https://<project>-git-<branch>-remi21.vercel.app`, cut and hashed as Vercel does when the
label is longer than 63 characters. The `app` and `admin` previews share one preview database (the
Neon branch `preview` of `uat-remi-ai`), so a link from one reaches the same data in the other. A preview with no
`VERCEL_GIT_COMMIT_REF` takes the UAT origins (`docs` has no UAT and keeps its one address). A
preview never takes a production origin of `app`, `admin` or `marketing`, and it ignores the
`NEXT_PUBLIC_*_URL` variables. On `uat` and Production it answers in two ways: the
`NEXT_PUBLIC_*_URL` variable for that app if it is set, otherwise a built-in table of subdomains
under one root domain (dev ports when `NODE_ENV` is `development`).

`VERCEL_TARGET_ENV` tells a preview from `uat`: `VERCEL_ENV` reads `preview` on both. Each app's
`next.config` copies `VERCEL_TARGET_ENV` and `VERCEL_GIT_COMMIT_REF` into
`NEXT_PUBLIC_VERCEL_TARGET_ENV` and `NEXT_PUBLIC_VERCEL_GIT_COMMIT_REF` at build time, so a client
component builds the same link as the server. All four names are in `turbo.json`'s `globalEnv`: the
branch is part of the cache key, so a build of one branch is never served for another.

**In production the variables are the answer, and the table is not.** Its `rootDomain` is
`remiai.be` since 2026-11-17, so the table names the production addresses. Before that date it was
a placeholder on a personal account, and an operator invitation went out pointing at that
placeholder. A project missing a variable does not fail: on uat it silently advertises the
production address. Treat an unset variable in a production or uat project as a defect, not a
default.

Two things to know before setting them:

- **They are inlined at build time.** `NEXT_PUBLIC_*` is substituted into the bundle when the app
  compiles, so saving a value in Vercel changes nothing until that project is **redeployed**.
- **A project needs a variable for every app it links to, not just for itself.** The console builds
  patient share links into the product, so the admin project needs `NEXT_PUBLIC_APP_URL` as well as
  its own.

### Which project needs which

The minimum each Vercel project needs, from the `appHref` / `appOrigin` calls in its own source.
Setting all four in all four projects is also fine and is the safer habit — these are public URLs,
there is nothing to leak, and it survives someone adding a cross-app link later.

| Vercel project | Needs               | Why                                                |
| -------------- | ------------------- | -------------------------------------------------- |
| `web`          | `MARKETING`, `DOCS` | the product links out to both                      |
| `marketing`    | `MARKETING`, `APP`  | own `metadataBase` — canonicals, hreflang, sitemap |
| `admin`        | `ADMIN`, `APP`      | operator invitation links; patient share links     |
| `docs`         | `APP`, `MARKETING`  | the nav leaves for both                            |

Local development needs none of them: `NODE_ENV=development` makes the catalogue answer with the dev
ports, so every app runs from a clean checkout. Each app's `.env.example` lists the ones it uses.

The built-in table stays as the last resort and as the dev-port source. Retiring the placeholder
domain in it is a separate decision — REMI-037 (`remi.be` DNS) and decision D-6 in the audit.

## Storage

**Neon Postgres**, by owner decision on 27 August 2026 — it supersedes the repo's earlier
Supabase leaning (REMI-007/013 ticket texts predate it). The adapter is
`packages/services/src/db/adapters/neon.ts`, Drizzle over the serverless **WebSocket** driver
(`@neondatabase/serverless`'s `Pool` with `drizzle-orm/neon-serverless`), so the storage seam's
`transaction()` is a real `BEGIN` / `COMMIT` / `ROLLBACK`; checked-in migrations live in
`packages/services/src/db/migrations/`. `db:migrate` applies them and `db:verify` checks the
result. Where they run is `.icm/_system/features/database.md`, and D-36 in
`.icm/intake/README.md`.

**The pooled driver needs no variable of its own.** Pool size and idle timeout are constants in
the adapter, sized for one pool per Next.js route bundle rather than one per process. The socket
needs no wiring either: `@neondatabase/serverless` v1 pulls in no `ws` package and uses the
`WebSocket` Node 22 provides, so there is no `neonConfig` to set and nothing to carry per
environment. `DATABASE_URL` remains the whole of the storage configuration.

| Variable                | Purpose                                                                                                                                                          | Where set | Public? |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------- |
| `DATABASE_URL`          | Neon connection string (pooled) — the **admin**, **web** and **marketing** projects. Production: production's project. Preview and `uat`: the UAT project's base | Vercel    | no      |
| `DATABASE_URL_UNPOOLED` | Direct connection string of the same database. `db.sh build` gives it to `db:migrate` and `db:verify`. The app does not read it                                  | Vercel    | no      |
| `MIGRATE_AT_BUILD`      | `1` forces a migration on a Vercel target other than `uat` and `preview`. Nothing sets it. Never by hand                                                         | Vercel    | no      |
| `VERCEL_TARGET_ENV`     | The deployment's environment: `production`, `uat` or `preview`. Set by Vercel. The `uat` build migrates. `env()` reads it for the dish skeletons (REM-193)       | Vercel    | no      |

With `DATABASE_URL` unset nothing is registered and any screen that needs the database fails loudly
with "no database adapter registered" — a deploy without a database never quietly renders nothing.

**The other names of the Neon integration are unused on purpose.** The Neon integration of Vercel
sets more names on the projects than this table has, for example `PGHOST` and `POSTGRES_URL`. No
code reads them: the apps read `DATABASE_URL`, and `db.sh build` reads `DATABASE_URL_UNPOOLED`
(else `DATABASE_URL`). Thus `turbo.json` `globalEnv` does not name them, turbo does not pass them
to a task, and the build log warns that they are set on the project and absent from `turbo.json`.
That warning is expected (REM-118). When code starts to read one of them, add its name to this
table and to `globalEnv` in the same pull request.

**A connection failure at the migration gets a new attempt.** `db:migrate` and `db:verify` make 4
attempts at most when the connection to the database fails, with a wait of 2 s, 4 s and 8 s
(`packages/services/scripts/connection-retry.mjs`). No variable sets these values. A migration
that fails to apply stops the build at the first attempt.

**Who migrates.** Only three runs write the schema, and each one owns its database:

1. The admin `uat` build migrates the UAT base, at every merge to `main`.
2. The admin preview build migrates the shared preview database (the Neon branch `preview` of
   `uat-remi-ai`). `db-reset.yml` empties it and copies UAT into it, on the operator's word.
3. `promote.yml` migrates production, on `promote.sh run`, before the promotion.

Every other build only builds: production at the merge to `main`, and `apps/web`, whose build
project does not call `db.sh build` (the triage stub `web-build-does-not-call-vercel-build`).
`packages/services/scripts/migrate.mjs` refuses again on Vercel when the target is `production`
or unset. `migrate.mjs` prints the database host before it migrates, so a build log shows which
branch the migration reached.

Why the guard is not optional: drizzle decides what to apply by comparing each migration's journal
`when` against the newest `created_at` already recorded — never by hash. A migration applied out of
order raises that high-water mark, and every older migration still unapplied is then skipped
**silently, forever**. That is not hypothetical: on 2026-09-02 a preview applied a branch's
migration to the live database, and the next migration to merge — 70 seconds older by timestamp —
never ran. Nothing reported it.

## Auth

Operator auth for `apps/admin` is vendor-free: an scrypt password hash in the `operators` table
and an HMAC-signed session cookie, both in `packages/services/src/auth/`. Patients get accounts
through the auth seam below (D-26). The patient link's token stays until the patient space
replaces it.

The console now has more than one account. `OPERATOR_EMAIL` creates the **first** one and stops
working the moment it exists; every account after that arrives by invitation from an admin, through
a hashed single-use token in the `operator_invitations` table. There is no second environment
variable behind that — the invitation is data, not configuration.

| Variable         | Purpose                                                                                         | Where set | Public? |
| ---------------- | ----------------------------------------------------------------------------------------------- | --------- | ------- |
| `AUTH_SECRET`    | Signs the operator session cookie (**admin** and **app** projects). Rotating it signs every operator out of that app | Vercel    | no      |
| `OPERATOR_EMAIL` | The one email allowed to create the first operator account (**admin** project) — see `/sign-in` | Vercel    | no      |

Value per target: `AUTH_SECRET` is one value per target and per project, made with
`openssl rand -base64 32`; uat never reuses production's, and the app never reuses the admin's.
The app reads it since REM-217: a practitioner signs in there with the console account
(`.icm/setup/app-operator-session.md`). `OPERATOR_EMAIL` on uat may take its own test address.

### Patient auth (`apps/web`)

Patients sign in through the auth seam in `packages/services/src/auth/` (D-28). Its one adapter
is Neon Auth, managed Better Auth, at `packages/services/src/auth/adapters/neon-auth.ts`. The users
live in the `neon_auth` schema of the same Neon branch, so each preview branch has its own users.
`apps/web` registers the adapter at first use (`apps/web/lib/auth/provider.ts`) and mounts the
auth API at `/api/auth/[...path]`. `apps/admin` registers it too (`apps/admin/lib/auth/provider.ts`),
for one call only: `deleteUser`, when a patient with an account is deleted (REM-133). That call
deletes the row of `neon_auth."user"` through `DATABASE_URL` and needs no `NEON_AUTH_*` variable. Neon Auth's own settings (sign-in methods, the magic link, the
SMTP sender, the trusted origins) live in the Neon console, per project, not in a variable.

`require_email_verification` is `false` in `remi-ai` and in `uat-remi-ai` (Jamie, 2026-11-05).
The app has no page for the e-mail code. With the setting on, a new patient cannot sign in.

The magic link lands on the Neon Auth host first. That host redirects to `/[locale]/connexion/lien`
with the query parameter `neon_auth_session_verifier`. The landing route exchanges it for the
session cookies through the seam (`completeRedirectSignIn`): the mounted auth handler sends the
verifier to `get-session`, as the browser SDK does. The verifier alone is the proof, so the link
signs in from any browser.

| Variable                  | Purpose                                                                                                                          | Where set | Public? |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | --------- | ------- |
| `NEON_AUTH_BASE_URL`      | The Neon Auth server of the deployment's branch (**app** project). Set by the Neon integration, never by hand                    | Vercel    | no      |
| `NEON_AUTH_COOKIE_SECRET` | Signs the patient session-data cookie (**app** project). At least 32 characters. Rotating it makes every patient read the server | Vercel    | no      |

Value per target: `NEON_AUTH_BASE_URL` comes from the integration: production from `remi-ai`, uat
from the main branch of `uat-remi-ai`, preview from the branch `preview` of
`uat-remi-ai`. `NEON_AUTH_COOKIE_SECRET` is one value per target, made with
`openssl rand -base64 32`. uat never reuses production's. With either unset, `/api/auth` answers
503 and the log names the variable. `NEON_AUTH_COOKIE_SECRET` also signs the ticket of the second
meal suggestion (REM-103). With it unset, the patient gets no second suggestion.

## Email

| Variable         | Purpose                                                   | Where set | Public? |
| ---------------- | --------------------------------------------------------- | --------- | ------- |
| `EMAIL_FROM`     | Default from-address for outbound email                   | Vercel    | no      |
| `RESEND_API_KEY` | Resend API key — read by the Resend adapter on every send | Vercel    | no      |

Value per target: production takes the live key. uat and preview take a key of a separate Resend
account or sandbox, never the live key. `EMAIL_FROM` is `REMI <no-reply@mail.jamienisbet.com>` on
every target until remiai.be is verified in Resend. Unset: the console mailer logs and sends nothing.

Resend is the registered mail vendor: `packages/services/src/email/adapters/resend.ts` implements
the `Mailer` seam. Three apps register it: `apps/marketing` for the waiting-list notification,
`apps/admin` for operator invitations and the patient link sent to a patient, and `apps/web` (the
**app** project) for the notice of deletion of the inactivity sweep.

**Both variables are required on the marketing, admin and app projects**, and `EMAIL_FROM`
has to be an address on a domain verified in Resend — an unverified sender is refused at the API.
They are the same two variables in each place. On the app project, without them the inactivity
sweep answers 503 and sends and deletes nothing.

With `RESEND_API_KEY` unset, nothing is registered and `@remi/services/email` keeps its
`consoleMailer` fallback: it logs and sends nothing. That is deliberate — a preview deploy without
credentials is loud, not silently dropping mail — and every caller treats it as a delivery failure
rather than acknowledging a message that went nowhere. The contact form tells the sender to write
to the founders directly; the admin console falls back to a copyable invitation link and says on
screen that no email will go out, and refuses to claim it emailed a patient their link.

## Scheduled jobs

| Variable      | Purpose                                                                                                     | Where set | Public? |
| ------------- | ----------------------------------------------------------------------------------------------------------- | --------- | ------- |
| `CRON_SECRET` | Shared secret of the cron routes (**app** project). Vercel Cron sends it as `Authorization: Bearer <value>` | Vercel    | no      |

Value per target: one value per target, made with `openssl rand -base64 32`.
uat and preview never reuse production's. Unset: `/api/cron/inactive-accounts` answers 503 and does
nothing. Vercel Cron calls the route on the production deployment only, so preview and uat need the
value only for a call by hand.

## Files

| Variable                | Purpose                                                                                                    | Where set | Public? |
| ----------------------- | ---------------------------------------------------------------------------------------------------------- | --------- | ------- |
| `BLOB_READ_WRITE_TOKEN` | Read-write token of the private Vercel Blob store — read by the Blob adapter on every upload, read, delete | Vercel    | no      |

Value per target: production takes the token of the store `document-storage`; preview and uat take
the token of the store `uat-document-storage`, added by hand, since the store connection exposes
only `BLOB_STORE_ID` and `BLOB_WEBHOOK_PUBLIC_KEY`. Unset: no file store is registered.

Vercel Blob is the registered file vendor (decision D-18): `packages/services/src/files/adapters/vercel-blob.ts`
implements the `FileStore` seam. **The store must be created private and in an EU region** — both are
fixed at creation and cannot be changed afterwards; a public or non-EU store means a new store. Two
apps register it: `apps/admin` (uploads, removals, a patient's deletion) and `apps/web` (the patient
opening a file through a five-minute signed URL). **The same token is required on both projects**,
per environment — production and preview each point at their own store.

With the variable unset, nothing is registered and `@remi/services/files` keeps its unconfigured
fallback: uploads are refused, the console says so where it offers one, links still work, and a
file cannot be opened. Nothing is ever reported as stored when it was not.

## AI

| Variable             | Purpose                                                              | Where set | Public? |
| -------------------- | -------------------------------------------------------------------- | --------- | ------- |
| `AI_GATEWAY_API_KEY` | Vercel AI Gateway key. The AI adapter of `web` and `admin` reads it. | Vercel    | no      |

The AI Gateway is the registered AI vendor (decision D-16):
`packages/services/src/ai/adapters/gateway.ts` implements the `TextProvider` seam with the AI SDK.
Two apps register it, each from its `lib/ai.ts`: `apps/web` and `apps/admin`. **The key is required
on the two projects**, on each target where a generation must work. Make the key in the Vercel
dashboard of team `remi21` (AI Gateway, API keys). `ANTHROPIC_API_KEY` left this catalogue with
REM-89: no code reads it.

With the variable unset, no adapter registers. Each generation then returns the failure `error`,
and all other functions of the apps work as before. The unit tests need no key.

Each generation writes one JSON line in the server log (`"event":"ai.generation"`): role, model,
duration, token counts, outcome. The line never holds the prompt or the reply.

Model ids are **not** environment variables. Callers ask for one of three roles (`fast` /
`balanced` / `deep`). The code default of each role is in `packages/services/src/ai/index.ts`. An
admin can set another model for a role in the console, on the page « Modèles d'IA »
(`/ai-models`): the value is a row of the table `app_settings`, and it applies to the next call.
A save is refused unless the gateway lists the model, the model has the tag `structured-output`,
and its `no_training` is `all`. The list comes from `GET https://ai-gateway.vercel.sh/v1/models`,
which needs no key.

## Analytics

**No variable.** `@vercel/analytics` is mounted in `web`, `admin` and `marketing`, and it is
keyless — Vercel identifies the project from the deployment. There was a
`NEXT_PUBLIC_ANALYTICS_KEY` row here that nothing ever read; it is gone. Don't reintroduce one
unless a second analytics vendor arrives with a reader to go with it.

## Request button (BAXTER)

The request button of BAXTER is in `apps/web` and `apps/admin` (`.icm/setup/request-button.md`). Its code is in
`.icm/_system/request-button/`: the blueprint owns it, so it reads `process.env` directly and not
through `env()`. `turbo.json` passes each name through, because the root layout renders at build.

| Variable                        | Purpose                                                                                    | Where set | Public? |
| ------------------------------- | ------------------------------------------------------------------------------------------ | --------- | ------- |
| `BAXTER_REQUEST_ENV`            | `uat` on the UAT environment of the **app** and **admin** projects: the button shows. Unset on production | Vercel    | no      |
| `BAXTER_REQUEST_PRODUCTION`     | `on` with `BAXTER_REQUEST_ENV=production`: the button shows on production. Unset today     | Vercel    | no      |
| `BAXTER_REQUEST_LINEAR_API_KEY` | A Linear API key of the client workspace. It creates the request issue in the team `REM`   | Vercel    | no      |
| `BAXTER_REQUEST_LINEAR_TEAM`    | Optional. A team key in place of `requests.linear_team` of `.icm/project.json`             | Vercel    | no      |
| `BAXTER_REQUEST_LINEAR_PROJECT` | Optional. A Linear project in place of `requests.linear_project`, or `none`                | Vercel    | no      |
| `BAXTER_REQUEST_LINEAR_LABELS`  | Optional. Label names, with commas, in place of `requests.linear_label`                    | Vercel    | no      |

Value per target: `uat` only. A local dev server shows the button with no value.

## CI and the two scripts (GitHub Actions, `gh`)

| Variable                    | Purpose                                                                                                                                    | Where set | Public? |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | --------- | ------- |
| `GITHUB_TOKEN`              | Injected automatically by Actions. Do **not** add it                                                                                       | Actions   | no      |
| `GH_TOKEN`                  | What `gh` reads when no `gh auth login` exists. `.icm/scripts/new-run.sh` and `close-out.sh` call `gh`; a logged-in `gh` needs no variable | local     | no      |
| `TURBO_TOKEN`               | Turborepo remote cache token, shares the cache between CI and Vercel                                                                       | Actions   | no      |
| `TURBO_TEAM`                | Turborepo team slug (a repo **variable**, not a secret)                                                                                    | Actions   | no      |
| `SLACK_BOT_TOKEN`           | Bot token (`xoxb-…`, scope `chat:write`, the app invited to the channel) of the REMI Slack workspace. Nothing reads it today               | Actions   | no      |
| `SLACK_ANNOUNCE_CHANNEL_ID` | Channel id (`C…`) of the release post. Nothing reads it today. An Actions **variable**, not a secret                                       | Actions   | no      |
| `SLACK_ALERTS_CHANNEL_ID`   | Channel id (`C…`) kept for an alert post. Nothing reads it today                                                                           | Actions   | no      |
| `VERCEL_TOKEN_REMI21`       | Vercel API token for the **remi21** team. Nothing reads it today                                                                           | local     | no      |
| `VERCEL_TOKEN`              | Vercel token for the **remi21** team. `promote.yml` and `promote.sh` read it. No other workflow exists                                     | both      | no      |
| `VERCEL_TEAM`               | The Vercel team's slug, `remi21`. An Actions **variable**, not a secret                                                                    | both      | no      |
| `DATABASE_URL`              | Production's **direct** connection string. Read by the migration in `promote.yml` only                                                     | Actions   | no      |
| `UAT_DATABASE_URL`          | UAT's **direct** connection string. `db-reset.yml` copies UAT into the preview database                                                    | Actions   | no      |
| `PREVIEW_DATABASE_URL`      | The preview database's **direct** connection string. `db-reset.yml` empties and migrates it                                                | Actions   | no      |

The Slack app itself is described by [`slack-app-manifest.yaml`](slack-app-manifest.yaml) beside this
file: import it at api.slack.com/apps (Create New App → From a manifest), install it, and the Bot User
OAuth Token it shows is the `SLACK_BOT_TOKEN` row. The Slack rows live in **this repository's Actions
secrets and variables**. Since 2026-10-27 no workflow posts to Slack: `release.yaml` was removed.
No check is required on `main`, and the merge is Jamie's.

## Not wired yet

Nothing reads these today. Document the real value here the moment each is integrated:

- **Error tracking** — `SENTRY_DSN` (+ `NEXT_PUBLIC_SENTRY_DSN`). Until it exists, a production
  exception is invisible. This is the top unstarted ops item.
- **Payments** — nothing reads a Stripe key yet; billing arrives with the parked
  `beyond-december/practitioner-space` stub, and its variables land here then.
