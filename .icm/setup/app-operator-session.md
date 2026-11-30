# Setup: the practitioner's space of the product app

- where: Vercel, project `app` (team `remi21`), Settings → Environment Variables
- why: a practitioner signs in and works on the product app with its console account
  (REM-217). The app then signs an operator session, stores the files of a patient and sends
  the e-mails of a practitioner act, as the console does. On 2026-11-30 the `app` project had
  `AUTH_SECRET` for Production and Preview only, `BLOB_READ_WRITE_TOKEN` for Production only,
  and no `RESEND_API_KEY` or `EMAIL_FROM`.

## Steps

1. `AUTH_SECRET` on the custom environment `uat`: make a new value with
   `openssl rand -base64 32`. Do not reuse the value of the `admin` project.
2. `BLOB_READ_WRITE_TOKEN` on Preview and `uat`: the token of the store
   `uat-document-storage`, the same value as the `admin` project (`.icm/docs/ENV.md` § Files).
3. `RESEND_API_KEY` and `EMAIL_FROM` on Production, Preview and `uat`: the values of the
   `admin` project for each target (`.icm/docs/ENV.md` § Email).
4. Redeploy UAT, or merge the next pull request.

Without step 1, the practitioner's sign-in on UAT fails. Without step 2, the app refuses an
upload and says so. Without step 3, the app shows the copyable link in place of an e-mail.

## Done when

- [ ] `AUTH_SECRET` is set on the `app` project for Production, Preview and `uat`.
- [ ] `BLOB_READ_WRITE_TOKEN` is set on the `app` project for Production, Preview and `uat`.
- [ ] `RESEND_API_KEY` and `EMAIL_FROM` are set on the `app` project for each target.
- [ ] A practitioner signs in on UAT of the app and sees its patients.
