# @remi/practice — package rules (Layer 3 delta)

The global rules in [`/CONVENTIONS.md`](../../CONVENTIONS.md) still apply. This file holds only
what is specific to this package.

## What this package is

The practitioner's work, for two apps (REM-217): the home page, the patient list, the patient
file, a new patient, the consultation, the recipe library and the operator's own account. The
console (`apps/admin`) and the product app (`apps/web`, under `/fr/praticien`) render the same
pages from here. Copying a component between apps is forbidden, so the code lives once, here.

The rules of the patient file, its sections, its states and its navigation are in
[`apps/admin/AGENTS.md`](../../apps/admin/AGENTS.md) § Interface. They apply to this code as
they did when it lived in the console.

The team pages stay in the console only: Équipe, Modèles d'IA, Liste d'attente, the full
journal, Aliments, Parts des repas, Connaissances. So do the team actions: invite, revoke,
change a role, remove an account.

## The two module names that an app supplies

A page, an action or a route handler here needs the session, the seams and the paths of the app
that runs it. The package does not import an app. It imports two module names, and each app maps
them to its own files:

| Name                    | Side       | The app file             | Gives                                                  |
| ----------------------- | ---------- | ------------------------ | ------------------------------------------------------ |
| `@remi/practice/host`   | server     | `lib/practice/host.ts`   | the operator session, the seams, the audit trail       |
| `@remi/practice/routes` | isomorphic | `lib/practice/routes.ts` | the path prefix, the sign-in, the shell, the team flag |

`src/contract.ts` is the one definition of both. Each app file ends with a `satisfies` check
against it. The map is in two places of each app, and both must agree:

- `paths` in `tsconfig.json`, for the type checker;
- `turbopack.resolveAlias` in `next.config.ts`, for the build.

`src/host.ts` and `src/routes.ts` are placeholders: they let this package type-check alone. An
app that forgets the map fails at the first call of the host.

Why not a registration at start-up: Next.js gives every route its own copy of a package's
modules, so a registration at boot does not reach the route that runs
([`packages/services/AGENTS.md`](../services/AGENTS.md) § Seams). The module map has no such gap.

`routes` is read by client components too. It must not import a server module.

## Paths

The code writes the paths of the console (`/patients/<id>`, `/recipes`) and wraps each one in
`practiceHref()`: a link, a `redirect()`, a `router.push()` and a `revalidatePath()`. The console
adds nothing. The product app adds `/fr/praticien`. A path written without `practiceHref()` is a
link that works on one app only.

## Team controls

`teamControls` is true on the console only. It gates the list of every file, the admin open of a
file with a reason (story 3), and the retention hold. The product app has none of them: there,
an admin account sees its own files, like a practitioner (REM-217). Each action checks again:
`requireAdmin` of the product app always refuses, and the retention hold reads `teamControls`.

## Structure

```text
src/
  contract.ts    the types of the two module names
  host.ts        the placeholder of @remi/practice/host
  routes.ts      the placeholder of @remi/practice/routes
  invitation.ts  the path where the product app accepts a practitioner's invitation
  pages/         the page bodies. Each app's page.tsx re-exports one, and sets `dynamic` itself
  api/           the route handlers of the patient files (upload grant, opener)
  components/    patients/, recipes/, account/, shell/
  lib/           the server actions: patients/, recipes/, account/, auth/
  questionnaire/ the patient's questionnaire as a journey of steps (REM-156), for both sides
```

## The questionnaire

`src/questionnaire/` is the patient's questionnaire (story 4). The patient's page in `apps/web`
(`/fr/questionnaire`) and the practitioner's page here (`pages/patients/questionnaire.tsx`, REM-218)
render the same `QuestionnaireFlow`: the same steps, questions and progress bar. Each side gives
two things:

- its texts (`QuestionnaireText`): the patient's dictionary of `apps/web` speaks with « tu », and
  `practitioner-text.ts` speaks of the patient;
- its writes (`QuestionnaireSaves`): server actions. The patient's read the patient from the
  session. The practitioner's (`lib/patients/questionnaire-actions.ts`) take the file and check
  that the practitioner holds it.

The rules of each answer live once, in `writes.ts`. Both sides call it, so an answer reads the same
wherever it is typed. Only the patient gives the genetic consent and answers the practitioner's own
question: the practitioner's page leaves both out. The step header and the actions under a step are
`StepHeader` and `StepActions` of `@remi/ui`.

There is no build step: each app compiles the source (`transpilePackages`), like the other
packages of the repo, and each app's `globals.css` scans `src/` for Tailwind classes.

## Language

The pages render in French. Strings are written where they render, as in the console
(`apps/admin/AGENTS.md` § Language). The code is English.
