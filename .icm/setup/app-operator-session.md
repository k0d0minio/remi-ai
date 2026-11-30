# Setup: the operator session of the product app

- where: Vercel, project `app` (team `remi21`), Settings → Environment Variables
- why: a practitioner signs in on the product app with its console account (REM-217). The
  app signs that session with `AUTH_SECRET`. Without it, the practitioner's sign-in fails
  with an error and the patient sign-in does not change.

## Steps

1. Make one new value for each target: `openssl rand -base64 32`. Do not reuse the value of
   the `admin` project.
2. Add `AUTH_SECRET` to the `app` project: one value for Production, one for Preview, and
   one for the custom environment `uat`.
3. Redeploy UAT, or merge the next pull request.

## Done when

- [ ] `AUTH_SECRET` is set on the `app` project for Production, Preview and `uat`.
- [ ] A practitioner signs in on the preview of the app and sees its patients.
